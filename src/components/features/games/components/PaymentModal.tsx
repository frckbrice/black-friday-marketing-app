'use client';

import { TicketQRDisplay } from '@/components/features/tickets/components/ticket-qr-display';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAuth } from '@/lib/contexts/AuthContext';
import { db } from '@/lib/firebase/config';
import { useGamification } from '@/lib/hooks/useGamification';
import { realtimeService } from '@/lib/services/realtimeService';
import { securePaymentService } from '@/lib/services/securePaymentService';
import { formatCurrency } from '@/lib/utils/currency';
import { generateAllTicketNumbers } from '@/lib/utils/ticket-utils';
import { LotteryGame, Product, Ticket } from '@/types';
import { useQueryClient } from '@tanstack/react-query';
import {
  addDoc,
  collection,
  doc,
  increment,
  updateDoc,
} from 'firebase/firestore';
import {
  AlertCircle,
  CheckCircle,
  Download,
  Loader2,
  Mail,
  Phone,
  Printer,
  RefreshCw,
  Shield,
  Smartphone,
  X,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { logger } from '../../../../lib/utils/logger';
import { useSendTicketEmail, useSendTicketSMS } from '../api/mutations';

interface PaymentModalProps {
  game?: LotteryGame;
  product?: Product;
  isLotteryPlay?: boolean; // true when playing product lottery, false when buying product
  isOpen: boolean;
  onClose: () => void;
}

type PaymentMethod = 'ORANGE_MONEY' | 'MTN_MOMO';
type PaymentStep = 'method' | 'phone' | 'processing' | 'success' | 'failed';

export const PaymentModal = React.memo<PaymentModalProps>(
  function PaymentModal({
    game,
    product,
    isLotteryPlay = false,
    isOpen,
    onClose,
  }) {
    const router = useRouter();
    const { user } = useAuth();
    const { t } = useTranslation();
    const queryClient = useQueryClient();
    const { awardGamePlayPoints, awardPurchasePoints } = useGamification();

    // API mutations
    const sendTicketSMSMutation = useSendTicketSMS();
    const sendTicketEmailMutation = useSendTicketEmail();

    // Determine what type of item we're processing
    const isGame = !!game;
    const isProduct = !!product;
    const itemTitle = game?.title || product?.name || '';
    // Use lottery price if it's a lottery play, otherwise use regular price
    const itemPrice =
      game?.ticketPrice ||
      (isLotteryPlay && product?.lotteryPrice
        ? product.lotteryPrice
        : product?.price) ||
      0;
    const itemCurrency = game?.currency || product?.currency || 'XAF';

    // Circuit breaker state for preventing infinite loops
    const [consecutiveFailures, setConsecutiveFailures] = useState(0);
    const [lastFailureTime, setLastFailureTime] = useState<number>(0);
    const [circuitBreakerOpen, setCircuitBreakerOpen] = useState(false);
    const MAX_CONSECUTIVE_FAILURES = 5;
    const CIRCUIT_BREAKER_TIMEOUT = 60000; // 1 minute

    // State management
    const [step, setStep] = useState<PaymentStep>('method');
    const [selectedMethod, setSelectedMethod] =
      useState<PaymentMethod>('ORANGE_MONEY');
    const [phoneNumber, setPhoneNumber] = useState<string>('');
    const [processing, setProcessing] = useState(false);
    const [ticket, setTicket] = useState<Ticket | null>(null);
    const [convertedPrice, setConvertedPrice] = useState<number>(itemPrice);
    const [userCurrency, setUserCurrency] = useState<string>('XAF');
    const [currentTransactionId, setCurrentTransactionId] = useState<
      string | null
    >(null);
    const [paymentStatus, setPaymentStatus] = useState<string>('');
    const [retryCount, setRetryCount] = useState(0);

    // Handle payment status changes
    const handlePaymentStatusChange = useCallback(
      async (status: string) => {
        const methodInfo =
          securePaymentService.getPaymentMethodInfo(selectedMethod);

        switch (status) {
          case 'SUCCESS': {
            const newTicket =
              isGame || isLotteryPlay
                ? isGame
                  ? generateTicket(game!)
                  : generateLotteryTicket(product!)
                : generateProductReceipt(product!);

            // Show success immediately for better UX
            setTicket(newTicket);
            setStep('success');
            setProcessing(false);

            toast.success(
              t('payment.notifications.successful', { method: methodInfo.name })
            );

            // Run all database operations in parallel for better performance
            const gameId = isGame ? game!.id : product!.id;

            Promise.all([
              // 1. Save ticket to Firestore
              (async () => {
                try {
                  const ticketData = {
                    ...newTicket,
                    userId: user?.id || 'anonymous',
                    gameId,
                    status: 'valid',
                    createdAt: Date.now(),
                    updatedAt: Date.now(),
                  };
                  await addDoc(collection(db, 'tickets'), ticketData);
                } catch (error) {
                  logger.database('❌ Ticket save failed:', error);
                  throw error;
                }
              })(),

              // 2. Update game participant count (only for games)
              isGame && game?.id
                ? (async () => {
                    try {
                      const gameRef = doc(db, 'games', game.id);
                      await updateDoc(gameRef, {
                        currentParticipants: increment(1),
                        updatedAt: Date.now(),
                      });
                    } catch (error) {
                      logger.database('❌ Participants update failed:', error);
                      throw error;
                    }
                  })()
                : Promise.resolve(),

              // 3. Update realtime counter (non-blocking)
              isGame && game?.id
                ? realtimeService
                    .incrementGameParticipants(game.id)
                    .then(() => {
                      if (process.env.NODE_ENV === 'development') {
                        logger.log('✅ Realtime counter updated');
                      }
                    })
                    .catch(error => {
                      // Non-critical, just log
                      logger.warn('⚠️ Realtime update skipped:', error);
                    })
                : Promise.resolve(),
            ])
              .then(() => {
                // 4. Invalidate queries only after all updates succeed
                if (isGame && game?.id) {
                  // Use setQueryData for instant update without refetch
                  queryClient.setQueryData(['games'], (oldData: any) => {
                    if (!oldData) return oldData;

                    // Update the specific game in cache
                    if (Array.isArray(oldData)) {
                      return oldData.map((g: any) =>
                        g.id === game.id
                          ? {
                              ...g,
                              currentParticipants:
                                (g.currentParticipants || 0) + 1,
                            }
                          : g
                      );
                    }

                    if (oldData.pages) {
                      return {
                        ...oldData,
                        pages: oldData.pages.map((page: any) => ({
                          ...page,
                          data: page.data?.map((g: any) =>
                            g.id === game.id
                              ? {
                                  ...g,
                                  currentParticipants:
                                    (g.currentParticipants || 0) + 1,
                                }
                              : g
                          ),
                        })),
                      };
                    }

                    return oldData;
                  });

                  // Invalidate realtime counter to force refetch
                  queryClient.invalidateQueries({
                    queryKey: ['realtime', 'game-counters', game.id],
                    exact: true,
                  });
                }
              })
              .catch(error => {
                // Only show error toast if critical operations fail
                logger.error('❌ Database operations failed:', error);
                toast.error(
                  'Some data may not have synced. Please refresh if counts look incorrect.'
                );
              });

            // Send notifications in background (non-blocking)
            Promise.all([
              sendTicketEmail(newTicket),
              sendTicketSMS(newTicket, phoneNumber),
            ]).catch(() => {
              toast.info(t('payment.notifications.emailDelayed'));
            });

            // Award gamification points (non-blocking)
            if (user?.id && newTicket?.id) {
              Promise.all([
                isGame || isLotteryPlay
                  ? awardGamePlayPoints(game?.id || product?.id || '', false)
                  : Promise.resolve(),
                awardPurchasePoints(newTicket.id, convertedPrice),
              ]).catch(error => {
                logger.warn('⚠️ Gamification points failed:', error);
              });
            }

            // Log payment success notification (service will be implemented later)
            // logger.log('Payment success notification needed:', {
            //   userId: user?.id || '',
            //   type: 'payment_success',
            //   transactionId: currentTransactionId || '',
            //   gameId: game?.id || '',
            //   amount: convertedPrice,
            //   currency: userCurrency,
            // });
            break;
          }

          case 'FAILED':
          case 'CANCELLED':
          case 'EXPIRED': {
            setStep('failed');
            setProcessing(false);

            const errorMessage =
              status === 'EXPIRED'
                ? t('payment.errors.paymentExpired')
                : status === 'CANCELLED'
                  ? t('payment.errors.paymentCancelled')
                  : t('payment.errors.paymentDeclined');

            toast.error(errorMessage);

            // Log failure notification data (notification service removed)
            // logger.log('Payment failure notification data:', {
            //   userId: user?.id || '',
            //   type:
            //     status === 'EXPIRED'
            //       ? 'payment_timeout'
            //       : status === 'CANCELLED'
            //         ? 'payment_cancelled'
            //         : 'payment_failed',
            //   transactionId: currentTransactionId || '',
            //   gameId: game?.id || '',
            //   amount: convertedPrice,
            //   currency: userCurrency,
            // });
            break;
          }

          case 'PROCESSING':
          case 'PENDING':
            setPaymentStatus(t('payment.status.processing'));
            break;
        }
      },
      [
        selectedMethod,
        game,
        product,
        isGame,
        isLotteryPlay,
        convertedPrice,
        userCurrency,
        phoneNumber,
        user,
        currentTransactionId,
        queryClient,
        t,
        awardGamePlayPoints,
        awardPurchasePoints,
      ]
    );

    // Polling state and controls
    const [pollingInterval, setPollingInterval] =
      useState<NodeJS.Timeout | null>(null);
    const [isPolling, setIsPolling] = useState(false);
    const [pollingAttempts, setPollingAttempts] = useState(0);
    const MAX_POLLING_ATTEMPTS = 20; // 5 minutes at 15-second intervals

    // Circuit breaker pattern to prevent infinite loops
    const isCircuitBreakerOpen = useCallback(() => {
      if (!circuitBreakerOpen) return false;

      // Reset circuit breaker after timeout
      if (Date.now() - lastFailureTime > CIRCUIT_BREAKER_TIMEOUT) {
        setCircuitBreakerOpen(false);
        setConsecutiveFailures(0);
        return false;
      }
      return true;
    }, [circuitBreakerOpen, lastFailureTime]);

    const recordFailure = useCallback(() => {
      const newFailures = consecutiveFailures + 1;
      setConsecutiveFailures(newFailures);
      setLastFailureTime(Date.now());

      if (newFailures >= MAX_CONSECUTIVE_FAILURES) {
        setCircuitBreakerOpen(true);
        toast.error(
          t('payment.errors.tooManyFailures') ||
            'Too many failed attempts. Please wait 1 minute before trying again.'
        );
      }
    }, [consecutiveFailures, t]);

    const recordSuccess = useCallback(() => {
      setConsecutiveFailures(0);
      setCircuitBreakerOpen(false);
    }, []);

    // Stop polling
    const stopPolling = useCallback(() => {
      setPollingInterval(prev => {
        if (prev) {
          clearInterval(prev);
        }
        return null;
      });
      setIsPolling(false);
      setPollingAttempts(0);
    }, []);

    // Start automatic polling for payment status
    const startPolling = useCallback(() => {
      if (!currentTransactionId || isPolling) return;

      setIsPolling(true);
      let attempts = 0;
      const maxAttempts = 10; // 5 minutes at 30-second intervals

      const interval = setInterval(async () => {
        attempts++;

        // Stop polling after max attempts
        if (attempts > maxAttempts) {
          stopPolling();
          setPaymentStatus(
            t('payment.status.pollingTimeout') ||
              'Status check timed out. Please check manually.'
          );
          return;
        }
        try {
          const statusResult =
            await securePaymentService.checkTransactionStatus(
              currentTransactionId
            );
          if (statusResult?.status && statusResult.status !== 'PENDING') {
            setPaymentStatus(statusResult.status);
            setStep(statusResult.status === 'SUCCESS' ? 'success' : 'failed');
            setProcessing(false);
            // Stop polling by clearing interval directly
            setIsPolling(false);
            setPollingInterval(prev => {
              if (prev) clearInterval(prev);
              return null;
            });
          }
        } catch (error) {
          logger.error('Polling error:', error);
          // Continue polling on error
        }
      }, 30000); // Poll every 30 seconds to reduce load

      setPollingInterval(interval);
    }, [currentTransactionId, isPolling]);

    // Cleanup on modal close or unmount
    useEffect(() => {
      if (!isOpen) {
        stopPolling();
        // Reset state when modal closes
        setStep('method');
        setProcessing(false);
        setCurrentTransactionId(null);
        setTicket(null);
        setConsecutiveFailures(0);
        setCircuitBreakerOpen(false);
        setPollingAttempts(0);
      }
    }, [isOpen, stopPolling]);

    // Cleanup on component unmount
    useEffect(() => {
      return () => {
        stopPolling();
      };
    }, [stopPolling]);

    // Payment Status Checking Strategy:
    // 1. IMMEDIATE: Listen for payment gateway callbacks (real-time)
    // 2. DELAYED: Start automatic polling 15 seconds after payment initiation
    // 3. MANUAL: User can manually check status anytime via "Check Status" button
    // 4. AUTOMATIC: Poll every 15 seconds until success/failure or 5 minutes timeout
    useEffect(() => {
      if (currentTransactionId && !isPolling) {
        // Start polling 15 seconds after payment initiation to allow for immediate callback
        const delayedStart = setTimeout(() => {
          startPolling();
        }, 15000);

        return () => clearTimeout(delayedStart);
      }
    }, [currentTransactionId, isPolling, startPolling]);

    // Real-time payment callback listener - Always active when we have a transaction ID
    useEffect(() => {
      if (!currentTransactionId) {
        return;
      }

      const unsubscribe = realtimeService.subscribeToPaymentStatus(
        currentTransactionId,
        data => {
          if (data.status && data.status !== 'PENDING') {
            // Handle the real-time status change
            handlePaymentStatusChange(data.status);
            // Stop polling since we got the final status
            stopPolling();

            // Show success toast for confirmed payments
            if (data.confirmed && data.status === 'SUCCESS') {
              toast.success(
                t('payment.notifications.confirmed') ||
                  'Payment confirmed via callback!'
              );
            }
          }
        }
      );

      return unsubscribe;
    }, [currentTransactionId, handlePaymentStatusChange, stopPolling, t]);

    // Payment timeout handler to prevent infinite processing state
    useEffect(() => {
      if (processing && currentTransactionId) {
        // Set up a timeout to remind user to check status after 2 minutes
        const reminderTimeout = setTimeout(() => {
          if (processing) {
            toast.info(
              t('payment.notifications.longProcessing') ||
                'Payment is taking longer than usual. We are checking status automatically.'
            );
            setPaymentStatus(
              t('payment.status.takingLong') ||
                'Payment taking longer than usual - checking status automatically'
            );
          }
        }, 120000); // 2 minutes

        // Set up a timeout to stop polling and suggest manual check after 5 minutes
        const stopPollingTimeout = setTimeout(() => {
          if (processing && step === 'processing') {
            stopPolling();
            setPaymentStatus(
              t('payment.status.pleaseCheck') ||
                'Automatic checking stopped. Please use the "Check Status" button to verify your payment'
            );
            toast.warning(
              t('payment.notifications.pleaseCheck') ||
                'Automatic checking stopped. Please check your payment status manually by clicking "Check Status"'
            );
          }
        }, 300000); // 5 minutes

        return () => {
          clearTimeout(reminderTimeout);
          clearTimeout(stopPollingTimeout);
        };
      }
    }, [processing, currentTransactionId, step, t, stopPolling]);

    // Convert price to XAF
    const convertPrice = useCallback(async () => {
      try {
        if (process.env.NODE_ENV === 'development') {
          {
            /*
            // TEMPORARY: Fixed amount for testing - REVERT AFTER TESTING
          setConvertedPrice(50);
          */
          }
          // Use actual game price even in development
          setConvertedPrice(itemPrice);
          setUserCurrency(itemCurrency);
          return;
        }

        // Production: Use real currency conversion
        if (itemCurrency === 'XAF') {
          setConvertedPrice(itemPrice);
          setUserCurrency('XAF');
          return;
        }

        // Use real currency conversion service
        try {
          const response = await fetch('/api/currency/convert', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              amount: itemPrice,
              fromCurrency: itemCurrency,
              toCurrency: 'XAF', // Default to XAF for Cameroon
            }),
          });

          if (response.ok) {
            const result = await response.json();
            setConvertedPrice(result.convertedAmount);
            setUserCurrency('XAF');
          } else {
            // Fallback: use base price if currency service unavailable
            setConvertedPrice(itemPrice);
            setUserCurrency(itemCurrency);
          }
        } catch (error) {
          logger.error('Currency conversion failed:', error);
          // Fallback: use base price if currency service unavailable
          setConvertedPrice(itemPrice);
          setUserCurrency(itemCurrency || 'XAF');
        }
      } catch (error) {
        logger.error('Currency conversion failed:', error);
        setConvertedPrice(itemPrice);
        setUserCurrency(itemCurrency || 'XAF');
      }
    }, [itemPrice, itemCurrency]);

    // Initialize modal
    useEffect(() => {
      if (isOpen) {
        convertPrice();
        setStep('method');
        setPhoneNumber('');
        setProcessing(false);
        setTicket(null);
        setCurrentTransactionId(null);
        setPaymentStatus('');
        setRetryCount(0);
      }
    }, [isOpen, convertPrice]);

    // Listen for real-time payment status updates
    useEffect(() => {
      if (!currentTransactionId) return;

      const handleStatusUpdate = (event: CustomEvent) => {
        const { transactionId, status } = event.detail;
        if (transactionId === currentTransactionId) {
          // logger.log('Payment status update:', status);
          setPaymentStatus(status);
          handlePaymentStatusChange(status);
        }
      };

      if (typeof window !== 'undefined') {
        window.addEventListener(
          'paymentStatusUpdate',
          handleStatusUpdate as EventListener
        );
        return () => {
          window.removeEventListener(
            'paymentStatusUpdate',
            handleStatusUpdate as EventListener
          );
        };
      }
    }, [currentTransactionId]);

    // Generate ticket with proper unique ID
    const generateTicket = (gameData: LotteryGame): Ticket => {
      // Generate proper unique ID without creating Firebase collection ID
      const uniqueId = `TKT_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
      const ticketNumbers = generateAllTicketNumbers(uniqueId);

      return {
        id: uniqueId,
        gameId: gameData.id,
        gameTitle: gameData.title,
        ticketNumber: ticketNumbers.ticketNumber,
        alternativeNumbers: ticketNumbers.alternativeNumbers,
        price: convertedPrice,
        currency: userCurrency,
        purchaseDate: Date.now(),
        qrCode: '', // Will be generated securely by TicketQRDisplay component
        status: 'valid',
      };
    };

    // Generate lottery ticket for product lottery
    const generateLotteryTicket = (productData: Product): Ticket => {
      const uniqueId = `TKT_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
      const ticketNumbers = generateAllTicketNumbers(uniqueId);
      return {
        id: uniqueId,
        gameId: productData.id,
        gameTitle: `${productData.name} - Lottery Ticket`,
        ticketNumber: ticketNumbers.ticketNumber,
        alternativeNumbers: ticketNumbers.alternativeNumbers,
        price: convertedPrice,
        currency: userCurrency,
        purchaseDate: Date.now(),
        qrCode: '', // Will be generated securely by TicketQRDisplay component
        status: 'valid',
      };
    };

    // Generate product receipt
    const generateProductReceipt = (productData: Product): Ticket => {
      const uniqueId = `ORD_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
      return {
        id: uniqueId,
        gameId: productData.id,
        gameTitle: `${productData.name} - Order`,
        ticketNumber: uniqueId,
        price: convertedPrice,
        currency: userCurrency,
        purchaseDate: Date.now(),
        qrCode: '', // Will be generated securely by TicketQRDisplay component
        status: 'valid',
      };
    };

    // Validate phone number
    const validatePhoneNumber = (
      phone: string,
      method: PaymentMethod
    ): boolean => {
      return securePaymentService.validatePhoneNumber(phone, method);
    };

    // Handle phone number submission
    const handlePhoneSubmit = () => {
      if (!phoneNumber.trim()) {
        toast.error(t('payment.errors.enterPhone'));
        return;
      }

      if (!validatePhoneNumber(phoneNumber, selectedMethod)) {
        const methodInfo =
          securePaymentService.getPaymentMethodInfo(selectedMethod);
        toast.error(
          t('payment.errors.invalidPhone', { method: methodInfo.name })
        );
        return;
      }

      setStep('processing');
      handlePayment();
    };

    // Main payment handler - Optimized NOKASH flow
    const handlePayment = async () => {
      if (!user) {
        toast.error(t('payment.errors.loginRequired'));
        return;
      }

      setProcessing(true);
      setPaymentStatus(t('payment.status.initiating'));

      try {
        const methodInfo =
          securePaymentService.getPaymentMethodInfo(selectedMethod);

        // Validate required data
        if (!user?.id) {
          throw new Error(t('auth.pleaseLogin'));
        }
        if (!phoneNumber) {
          throw new Error(t('payment.errors.phoneNumberRequired'));
        }
        if (!convertedPrice || convertedPrice <= 0) {
          throw new Error(t('payment.errors.invalidAmount'));
        }

        // 1. Initiate payment with NOKASH
        const paymentData: any = {
          paymentType: isGame ? 'GAME' : 'PRODUCT',
          paymentMethod: selectedMethod,
          phoneNumber,
          amount: convertedPrice,
          currency: userCurrency || 'XAF',
          userId: user.id,
        };

        // Only add gameId or productId if they exist (avoid sending undefined)
        if (isGame && game?.id) {
          paymentData.gameId = game.id;
        }
        if (isProduct && product?.id) {
          paymentData.productId = product.id;
        }

        // logger.log('Payment request payload:', {
        //   ...paymentData,
        //   phoneNumber: paymentData.phoneNumber
        //     ? paymentData.phoneNumber.substring(0, 6) + '***'
        //     : undefined,
        // }); // Debug log with masked phone

        // Enhanced debugging
        // logger.log('Payment context:', {
        //   isGame,
        //   isProduct,
        //   gameId: game?.id,
        //   productId: product?.id,
        //   isLotteryPlay,
        //   hasValidProduct: !!product && !!product.id,
        //   hasValidGame: !!game && !!game.id,
        // });
        const paymentResult =
          await securePaymentService.initiatePayment(paymentData);

        if (!paymentResult.success || !paymentResult.transactionId) {
          throw new Error(
            paymentResult.message || t('payment.errors.paymentFailed')
          );
        }

        // 2. Set transaction ID for real-time updates
        setCurrentTransactionId(paymentResult.transactionId);
        setPaymentStatus(t('payment.status.waiting'));

        toast.info(
          t('payment.notifications.initiated', { method: methodInfo.name })
        );

        // 3. Payment initiated successfully - user can manually check status
        // logger.log(
        //   'Payment initiated successfully. Transaction ID:',
        //   paymentResult.transactionId
        // );
        // logger.log('Use manual status check button to check payment status.');
      } catch (error) {
        logger.error('Payment failed:', error);
        setProcessing(false);
        setStep('failed');

        let errorMessage = t('payment.errors.paymentFailed');
        if (error instanceof Error) {
          if (error.message.includes('Internal server error')) {
            errorMessage = t('payment.errors.serverError');
          } else if (
            error.message.includes('NetworkError') ||
            error.message.includes('fetch failed')
          ) {
            errorMessage = t('payment.errors.networkError');
          } else if (error.message.includes('timeout')) {
            errorMessage = t('payment.errors.timeout');
          } else {
            errorMessage = error.message;
          }
        }

        toast.error(errorMessage);
      }
    };

    // Retry payment
    const handleRetry = () => {
      if (retryCount >= 3) {
        toast.error(t('payment.errors.maxRetriesReached'));
        return;
      }

      setRetryCount(prev => prev + 1);
      setStep('processing');
      setProcessing(true);
      handlePayment();
    };

    // Manual status check with enhanced error handling and circuit breaker
    const handleManualCheck = async () => {
      if (!currentTransactionId) {
        toast.error(
          t('payment.errors.noTransactionId') || 'No transaction ID available'
        );
        return;
      }

      // Check circuit breaker
      if (isCircuitBreakerOpen()) {
        toast.error(
          t('payment.errors.circuitBreakerOpen') ||
            'Too many failed attempts. Please wait before trying again.'
        );
        return;
      }

      try {
        setPaymentStatus(t('payment.status.checking'));

        // Add a timeout wrapper to prevent hanging (increased to 30 seconds)
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Check timeout')), 30000);
        });

        const statusPromise =
          securePaymentService.checkTransactionStatus(currentTransactionId);

        const statusResult = (await Promise.race([
          statusPromise,
          timeoutPromise,
        ])) as any;

        if (statusResult?.status) {
          recordSuccess();
          handlePaymentStatusChange(statusResult.status);

          // Don't show success toast for pending status
          if (statusResult.status !== 'PENDING') {
            toast.success(
              t('payment.notifications.statusUpdated') ||
                'Status updated successfully'
            );
          } else {
            setPaymentStatus(t('payment.status.stillProcessing'));
            toast.info(
              t('payment.notifications.stillProcessing') ||
                'Payment is still being processed. Please try again in a few moments.'
            );
          }
        } else {
          setPaymentStatus(t('payment.status.stillProcessing'));
          toast.info(
            t('payment.notifications.stillProcessing') ||
              'Payment is still being processed. Please try again in a few moments.'
          );
        }
      } catch (error: any) {
        logger.error('Manual status check failed:', error);
        recordFailure();

        setPaymentStatus(
          t('payment.errors.statusCheckFailed') || 'Status check failed'
        );

        // More specific error handling based on error codes
        let errorMessage =
          t('payment.errors.statusCheckFailed') ||
          'Unable to check payment status. Please try again.';

        if (error?.code) {
          switch (error.code) {
            case 'DATABASE_OFFLINE':
              errorMessage =
                t('payment.errors.databaseOffline') ||
                'Service temporarily unavailable. Please try again in 30 seconds.';
              break;
            case 'PAYMENT_NOT_FOUND':
              errorMessage =
                t('payment.errors.paymentNotFound') ||
                'Payment record not found. Please try initiating payment again.';
              // Suggest going back to payment method selection
              setTimeout(() => {
                setStep('phone');
                setProcessing(false);
                setCurrentTransactionId(null);
              }, 20000);
              break;
            case 'TIMEOUT_ERROR':
              errorMessage =
                t('payment.errors.checkTimeout') ||
                'Request timed out. Please check your connection and try again.';
              break;
            case 'AUTH_ERROR':
              errorMessage =
                t('payment.errors.authError') ||
                'Authentication error. Please refresh the page and try again.';
              break;
          }
        } else if (error instanceof Error) {
          if (error.message === 'Check timeout') {
            errorMessage =
              t('payment.errors.checkTimeout') ||
              'Status check timed out. Please try again.';
          } else if (
            error.message.includes('unavailable') ||
            error.message.includes('offline')
          ) {
            errorMessage =
              t('payment.errors.databaseOffline') ||
              'Service temporarily unavailable. Please try again in 30 seconds.';
          } else if (error.message.includes('timeout')) {
            errorMessage =
              t('payment.errors.checkTimeout') ||
              'Request timed out. Please check your connection and try again.';
          } else if (error.message.includes('auth')) {
            errorMessage =
              t('payment.errors.authError') ||
              'Authentication error. Please refresh the page and try again.';
          }
        }

        toast.error(errorMessage);
      }
    };

    // Send SMS notification using mutation
    const sendTicketSMS = async (ticketData: Ticket, phone: string) => {
      sendTicketSMSMutation.mutate({ ticketData, phone });
    };

    // Send email notification using mutation
    const sendTicketEmail = async (ticketData: Ticket) => {
      if (user?.email) {
        sendTicketEmailMutation.mutate({ ticketData, userEmail: user.email });
      }
    };

    // Utility functions
    const printTicket = () => {
      if (!ticket) return;

      const printWindow = window.open('', '_blank');
      if (printWindow?.document) {
        const htmlContent = `
        <html>
          <head>
            <title>Game Ticket - ${ticket.ticketNumber}</title>
            <style>
              body { 
                font-family: Arial, sansaf-serif; 
                max-width: 400px; 
                margin: 20px auto; 
                padding: 20px;
                border: 2px dashed #FF5722;
                background: #fafafa;
              }
              .header { text-align: center; margin-bottom: 20px; }
              .ticket-info { margin: 10px 0; }
              .qr-code { text-align: center; margin: 20px 0; }
              .footer { text-align: center; font-size: 12px; margin-top: 20px; }
            </style>
          </head>
          <body>
            <div class="header">
              <h2>🎫 BLACKFRIDAY TICKET</h2>
              <h3>${ticket.gameTitle}</h3>
            </div>
            <div class="ticket-info">
              <p><strong>Ticket Number:</strong> ${ticket.ticketNumber}</p>
              <p><strong>Price:</strong> {formatCurrency(ticket.price, ticket.currency)}</p>
              <p><strong>Purchase Date:</strong> ${new Date(ticket.purchaseDate).toLocaleString()}</p>
              <p><strong>Player:</strong> ${user?.firstName} ${user?.lastName}</p>
            </div>
            <div class="qr-note">
              <p><strong>QR Code:</strong> Use mobile app to view secure QR code</p>
              <p>{t('payment.scanToVerify')}</p>
            </div>
            <div class="footer">
              <p>Keep this ticket safe. Good luck!</p>
              <p>${isGame && game?.drawDate ? `Draw Date: ${new Date(game.drawDate).toLocaleDateString()}` : `Purchase Date: ${new Date().toLocaleDateString()}`}</p>
            </div>
          </body>
        </html>
      `;

        printWindow.document.documentElement.innerHTML = htmlContent;
        printWindow.print();
      }
    };

    const downloadTicket = () => {
      if (!ticket) return;

      const ticketData = {
        ...ticket,
        playerName: `${user?.firstName} ${user?.lastName}`,
        drawDate:
          isGame && game?.drawDate
            ? new Date(game.drawDate).toISOString()
            : new Date().toISOString(),
      };

      const dataStr = JSON.stringify(ticketData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);

      const link = document.createElement('a');
      link.href = url;
      link.download = `ticket-${ticket.ticketNumber}.json`;
      link.click();

      URL.revokeObjectURL(url);
    };

    const handleClose = () => {
      // Clean up polling
      stopPolling();

      setStep('method');
      setPhoneNumber('');
      setTicket(null);
      setCurrentTransactionId(null);
      onClose();
    };

    const handlePlayAgain = () => {
      handleClose();
      router.push('/games');
    };

    const getModalTitle = () => {
      switch (step) {
        case 'method':
          return t('payment.chooseMethod');
        case 'phone':
          return t('payment.enterPhone');
        case 'processing':
          return t('payment.processing');
        case 'success':
          return t('payment.success');
        case 'failed':
          return t('payment.failed');
        default:
          return t('payment.title');
      }
    };

    const getModalSubtitle = () => {
      switch (step) {
        case 'method':
          return t('payment.selectMethodSubtitle');
        case 'phone':
          return t('payment.enterPhoneSubtitle');
        case 'processing':
          return paymentStatus || t('payment.processingSubtitle');
        case 'success':
          return t('payment.successSubtitle');
        case 'failed':
          return t('payment.failedSubtitle');
        default:
          return '';
      }
    };

    return (
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className='sm:max-w-md w-[95vw] sm:w-[calc(100vw-2rem)] max-h-[95dvh] sm:max-h-[90dvh] p-0 overflow-hidden'>
          <DialogHeader className='px-3 py-3 sm:px-4 sm:py-4 md:px-6 md:py-5 border-b relative flex-shrink-0'>
            <DialogTitle className='text-center text-base sm:text-lg pr-8'>
              {getModalTitle()}
            </DialogTitle>
            <DialogDescription className='text-center text-xs sm:text-sm'>
              {getModalSubtitle()}
            </DialogDescription>
            {/* Close button - Enhanced visibility on mobile */}
            {step === 'success' && (
              <button
                onClick={handleClose}
                className='absolute right-2 top-2 sm:right-3 sm:top-3 p-2 sm:p-1.5 rounded-full bg-white/10 hover:bg-white/20 dark:bg-gray-800/50 dark:hover:bg-gray-700/50 transition-colors backdrop-blur-sm border border-gray-200/20 dark:border-gray-700/20 shadow-lg active:scale-95 touch-manipulation z-10'
                aria-label='Close'
              >
                <X className='w-5 h-5 sm:w-5 sm:h-5 text-gray-700 dark:text-gray-300' />
              </button>
            )}
          </DialogHeader>

          <div className='flex flex-col max-h-[calc(95dvh-4rem)] sm:max-h-[calc(90dvh-5rem)]'>
            <div className='flex-1 overflow-y-auto overscroll-contain px-3 py-3 sm:px-4 sm:py-4 md:p-6 space-y-4 sm:space-y-6 -webkit-overflow-scrolling-touch'>
              {step === 'method' && (
                <>
                  {/* Item Info */}
                  <div className='bg-muted rounded-lg p-4'>
                    <h3 className='font-semibold mb-2'>{itemTitle}</h3>
                    <div className='space-y-2'>
                      <div className='flex justify-between text-sm'>
                        <span className='text-muted-foreground'>
                          {isGame
                            ? t('payment.ticketPrice')
                            : t('marketplace.price')}
                          :
                        </span>
                        <span className='font-semibold'>
                          {formatCurrency(convertedPrice, userCurrency)}
                        </span>
                      </div>
                      {isGame && game && (
                        <div className='flex justify-between text-sm'>
                          <span className='text-muted-foreground'>
                            {t('payment.participants')}:
                          </span>
                          <span>
                            {game.currentParticipants}/{game.maxParticipants}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Mobile Money Options */}
                  <div className='space-y-3'>
                    <h4 className='font-medium'>{t('payment.chooseMethod')}</h4>

                    <button
                      onClick={() => setSelectedMethod('ORANGE_MONEY')}
                      className={`w-full p-4 rounded-lg border-2 transition-all text-left ${
                        selectedMethod === 'ORANGE_MONEY'
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-500/10'
                          : 'border-border hover:border-orange-300'
                      }`}
                    >
                      <div className='flex items-center space-x-3'>
                        <div className='w-12 h-12 bg-orange-500 rounded-lg flex items-center justify-center'>
                          <Smartphone className='w-6 h-6 text-white' />
                        </div>
                        <div>
                          <div className='font-semibold'>
                            {t('payment.methods.orangeMoney')}
                          </div>
                          <div className='text-sm text-muted-foreground'>
                            {t('payment.methods.orangeDescription')}
                          </div>
                        </div>
                      </div>
                    </button>

                    <button
                      onClick={() => setSelectedMethod('MTN_MOMO')}
                      className={`w-full p-4 rounded-lg border-2 transition-all text-left ${
                        selectedMethod === 'MTN_MOMO'
                          ? 'border-yellow-500 bg-yellow-50 dark:bg-yellow-500/10'
                          : 'border-border hover:border-yellow-300'
                      }`}
                    >
                      <div className='flex items-center space-x-3'>
                        <div className='w-12 h-12 bg-yellow-500 rounded-lg flex items-center justify-center'>
                          <Phone className='w-6 h-6 text-white' />
                        </div>
                        <div>
                          <div className='font-semibold'>
                            {t('payment.methods.mtnMomo')}
                          </div>
                          <div className='text-sm text-muted-foreground'>
                            {t('payment.methods.mtnDescription')}
                          </div>
                        </div>
                      </div>
                    </button>
                  </div>

                  {/* Security Notice */}
                  <div className='bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 rounded-lg p-3'>
                    <div className='flex items-start space-x-2'>
                      <Shield className='w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5' />
                      <div className='text-sm'>
                        <div className='font-medium text-blue-900 dark:text-blue-100'>
                          {t('payment.security.title')}
                        </div>
                        <div className='text-blue-700 dark:text-blue-200 text-xs'>
                          {t('payment.security.description')}
                        </div>
                      </div>
                    </div>
                  </div>

                  <Button
                    onClick={() => setStep('phone')}
                    className='w-full'
                    size='lg'
                  >
                    {t('payment.continue')} -{' '}
                    {formatCurrency(convertedPrice, userCurrency)}
                  </Button>
                </>
              )}

              {step === 'phone' && (
                <>
                  <div className='space-y-4'>
                    <div className='text-center'>
                      <div
                        className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center ${
                          selectedMethod === 'ORANGE_MONEY'
                            ? 'bg-orange-500'
                            : 'bg-yellow-500'
                        }`}
                      >
                        {selectedMethod === 'ORANGE_MONEY' ? (
                          <Smartphone className='w-8 h-8 text-white' />
                        ) : (
                          <Phone className='w-8 h-8 text-white' />
                        )}
                      </div>
                      <h4 className='font-semibold mb-2'>
                        {
                          securePaymentService.getPaymentMethodInfo(
                            selectedMethod
                          ).name
                        }
                      </h4>
                    </div>

                    <div className='space-y-2'>
                      <label
                        htmlFor='phoneNumber'
                        className='text-sm font-medium'
                      >
                        {t('payment.phoneNumber')}
                      </label>
                      <input
                        id='phoneNumber'
                        type='tel'
                        value={phoneNumber}
                        onChange={e => setPhoneNumber(e.target.value)}
                        placeholder={
                          securePaymentService.getPaymentMethodInfo(
                            selectedMethod
                          ).placeholder
                        }
                        className='w-full px-3 py-2 border border-input bg-background rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring'
                        maxLength={12}
                      />
                      <p className='text-xs text-muted-foreground'>
                        {t('payment.enterPhonePrompt', {
                          method:
                            securePaymentService.getPaymentMethodInfo(
                              selectedMethod
                            ).name,
                        })}
                      </p>
                    </div>
                  </div>

                  <div className='flex space-x-3'>
                    <Button
                      variant='outline'
                      onClick={() => setStep('method')}
                      className='flex-1'
                    >
                      {t('common.back')}
                    </Button>
                    <Button
                      onClick={handlePhoneSubmit}
                      disabled={!phoneNumber.trim()}
                      className='flex-1'
                    >
                      {t('payment.payNow')}
                    </Button>
                  </div>
                </>
              )}

              {step === 'processing' && (
                <div className='text-center py-8'>
                  <div className='w-16 h-16 mx-auto mb-4 bg-primary rounded-full flex items-center justify-center'>
                    <Loader2 className='w-8 h-8 text-primary-foreground animate-spin' />
                  </div>
                  <h3 className='text-lg font-semibold mb-2'>
                    {t('payment.processing')}
                  </h3>
                  <p className='text-muted-foreground text-sm mb-4'>
                    {t('payment.checkPhone')} We&apos;re listening for payment
                    callbacks and will start checking status automatically in 15
                    seconds.
                  </p>

                  {/* Status indicator */}
                  <div className='flex items-center justify-center space-x-2 text-sm mb-4'>
                    <div
                      className={`w-2 h-2 rounded-full ${isPolling ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`}
                    ></div>
                    <span className='text-gray-600 dark:text-gray-400'>
                      {isPolling
                        ? 'Auto-checking every 15 seconds...'
                        : 'Listening for callbacks'}
                    </span>
                  </div>

                  {paymentStatus && (
                    <div className='bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 rounded-lg p-3 mb-4'>
                      <div className='flex items-center justify-center space-x-2'>
                        <AlertCircle className='w-4 h-4 text-blue-600 dark:text-blue-400' />
                        <span className='text-sm text-blue-700 dark:text-blue-200'>
                          {paymentStatus}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className='flex space-x-3 mt-6'>
                    <Button
                      variant='outline'
                      onClick={handleManualCheck}
                      disabled={!currentTransactionId}
                      className='flex-1'
                    >
                      <RefreshCw className='w-4 h-4 mr-2' />
                      {t('payment.checkStatus')}
                    </Button>
                    <Button
                      variant='outline'
                      onClick={() => {
                        if (currentTransactionId) {
                          stopPolling();
                        }
                        setProcessing(false);
                        setStep('phone');
                      }}
                      className='flex-1'
                    >
                      {t('common.cancel')}
                    </Button>
                  </div>
                </div>
              )}

              {step === 'failed' && (
                <div className='text-center py-8'>
                  <div className='w-16 h-16 mx-auto mb-4 bg-red-500 rounded-full flex items-center justify-center'>
                    <AlertCircle className='w-8 h-8 text-white' />
                  </div>
                  <h3 className='text-lg font-semibold mb-2'>
                    {t('payment.failed')}
                  </h3>
                  <p className='text-muted-foreground text-sm mb-6'>
                    {t('payment.failedSubtitle')}
                  </p>

                  <div className='flex space-x-3'>
                    <Button
                      variant='outline'
                      onClick={() => setStep('phone')}
                      className='flex-1'
                    >
                      {t('common.back')}
                    </Button>
                    <Button
                      onClick={handleRetry}
                      disabled={retryCount >= 3}
                      className='flex-1'
                    >
                      <RefreshCw className='w-4 h-4 mr-2' />
                      {t('payment.retry')} ({3 - retryCount})
                    </Button>
                  </div>
                </div>
              )}

              {step === 'success' && ticket && (
                <>
                  <div className='text-center mb-3 sm:mb-6'>
                    <div className='w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-3 sm:mb-4 bg-green-500 rounded-full flex items-center justify-center'>
                      <CheckCircle className='w-6 h-6 sm:w-8 sm:h-8 text-white' />
                    </div>
                    <h3 className='text-base sm:text-lg font-semibold mb-1 sm:mb-2'>
                      {t('payment.success')}
                    </h3>
                    <p className='text-muted-foreground text-xs sm:text-sm'>
                      {t('payment.successSubtitle')}
                    </p>
                  </div>

                  {/* Ticket Display - Fully Mobile Optimized */}
                  <div className='bg-gradient-to-r from-orange-500 to-red-500 rounded-lg sm:rounded-xl p-4 sm:p-6 text-white shadow-xl'>
                    <div className='text-center mb-4 sm:mb-4'>
                      <h4 className='text-lg sm:text-xl font-bold'>
                        🎫 {t('payment.ticket.yourTicket')}
                      </h4>
                      <div className='text-sm sm:text-base opacity-90 mt-1.5 font-medium'>
                        {ticket.gameTitle}
                      </div>
                    </div>

                    <div className='bg-white/20 backdrop-blur-sm rounded-lg p-4 sm:p-4 mb-4 sm:mb-4'>
                      <div className='grid grid-cols-2 gap-3 sm:gap-4 text-sm sm:text-sm'>
                        <div>
                          <div className='opacity-75 mb-1.5 text-xs sm:text-sm'>
                            {t('payment.ticket.ticketNumber')}
                          </div>
                          <div className='font-mono font-bold text-xs sm:text-sm break-all leading-tight'>
                            {ticket.ticketNumber}
                          </div>
                        </div>
                        <div>
                          <div className='opacity-75 mb-1.5 text-xs sm:text-sm'>
                            {t('payment.ticket.pricePaid')}
                          </div>
                          <div className='font-bold text-sm sm:text-base'>
                            {formatCurrency(ticket.price, ticket.currency)}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className='text-center bg-white/10 backdrop-blur-sm rounded-lg py-2 sm:py-3 px-2 sm:px-3'>
                      <div className='scale-[0.65] sm:scale-75 md:scale-90 transform origin-center -my-3 sm:-my-2'>
                        <TicketQRDisplay
                          ticket={{
                            id: ticket.id || '',
                            gameId: ticket.gameId || '',
                            userId: user?.id || '',
                            vendorId: ticket.gameId || '',
                            ticketNumber: ticket.ticketNumber,
                            alternativeNumbers: ticket.alternativeNumbers,
                            purchaseDate: ticket.purchaseDate,
                            price: ticket.price,
                            currency: ticket.currency,
                            status: 'valid' as const,
                            isWinner: false,
                            expiresAt: undefined,
                            createdAt: Date.now(),
                            updatedAt: Date.now(),
                          }}
                          showActions={false}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons - Mobile Responsive */}
                  <div className='space-y-3 sm:space-y-4'>
                    <div className='grid grid-cols-3 gap-1.5 sm:gap-2'>
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={printTicket}
                        className='flex flex-col items-center gap-0.5 sm:gap-1 h-auto py-2 sm:py-3 px-1 sm:px-3'
                      >
                        <Printer className='w-3.5 h-3.5 sm:w-4 sm:h-4' />
                        <span className='text-[10px] sm:text-xs'>
                          {t('payment.ticket.print')}
                        </span>
                      </Button>

                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() =>
                          toast.success(t('payment.ticket.emailSent'))
                        }
                        className='flex flex-col items-center gap-0.5 sm:gap-1 h-auto py-2 sm:py-3 px-1 sm:px-3'
                      >
                        <Mail className='w-3.5 h-3.5 sm:w-4 sm:h-4' />
                        <span className='text-[10px] sm:text-xs'>
                          {t('payment.ticket.email')}
                        </span>
                      </Button>

                      <Button
                        variant='outline'
                        size='sm'
                        onClick={downloadTicket}
                        className='flex flex-col items-center gap-0.5 sm:gap-1 h-auto py-2 sm:py-3 px-1 sm:px-3'
                      >
                        <Download className='w-3.5 h-3.5 sm:w-4 sm:h-4' />
                        <span className='text-[10px] sm:text-xs'>
                          {t('payment.ticket.save')}
                        </span>
                      </Button>
                    </div>

                    <div className='grid grid-cols-2 gap-2 sm:gap-3'>
                      <Button
                        onClick={handlePlayAgain}
                        className='bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-xs sm:text-sm py-2 sm:py-2.5'
                      >
                        {t('payment.ticket.playAgain')}
                      </Button>

                      <Button
                        variant='outline'
                        onClick={() => {
                          handleClose();
                          router.push('/profile');
                        }}
                        className='text-xs sm:text-sm py-2 sm:py-2.5'
                      >
                        {t('payment.ticket.viewProfile')}
                      </Button>
                    </div>

                    {/* Close Button - Large and prominent */}
                    <Button
                      onClick={handleClose}
                      variant='ghost'
                      className='w-full text-xs sm:text-sm py-2 sm:py-2.5 border border-gray-200 dark:border-gray-700'
                    >
                      <X className='w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5 sm:mr-2' />
                      {t('common.close')}
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }
);
