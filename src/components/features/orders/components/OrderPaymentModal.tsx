'use client';

import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
// Use the same payment service as games/products for consistency
import { useAuth } from '@/lib/contexts/AuthContext';
import { realtimeService } from '@/lib/services/realtimeService';
import { securePaymentService } from '@/lib/services/securePaymentService';
import { sanitizeErrorMessage } from '@/lib/utils/error-sanitizer';
import { PaymentMethod } from '@/types';
import {
  AlertCircle,
  CreditCard,
  Gift,
  Loader2,
  MapPin,
  Package,
  Smartphone,
  Ticket,
  Truck,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useCreateOrder } from '../api/mutations';
import { logger } from '@/lib/utils/logger';

interface OrderPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderData: {
    items: Array<{
      productId: string;
      productName: string;
      productImage: string;
      quantity: number;
      price: number;
      size?: string;
    }>;
    shopId: string;
    shopName: string;
    deliveryMethod: {
      id: string;
      name: string;
      price: number;
      currency: string;
    };
    deliveryAddress?: {
      fullName: string;
      phone: string;
      street: string;
      city: string;
      state: string;
      postalCode: string;
      country: string;
    };
    subtotal: number;
    deliveryFee: number;
    tax: number;
    discount?: number;
    total: number;
    selectedCoupon?: {
      id: string;
      couponCode: string;
      discountAmount: number;
    };
  };
}

const OrderPaymentModal: React.FC<OrderPaymentModalProps> = ({
  isOpen,
  onClose,
  orderData,
}) => {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const router = useRouter();
  const createOrderMutation = useCreateOrder();
  const locale = i18n.language || 'en';

  const [selectedPaymentMethod, setSelectedPaymentMethod] =
    useState<PaymentMethod>('MTN_MOMO');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<
    'idle' | 'processing' | 'success' | 'failed'
  >('idle');
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [pollingInterval, setPollingInterval] = useState<NodeJS.Timeout | null>(
    null
  );
  const [isPolling, setIsPolling] = useState(false);

  // Payment processing state
  const [paymentTransactionId, setPaymentTransactionId] = useState<
    string | null
  >(null);

  // Circuit breaker state for preventing infinite loops
  const [consecutiveFailures, setConsecutiveFailures] = useState(0);
  const [lastFailureTime, setLastFailureTime] = useState<number>(0);
  const [circuitBreakerOpen, setCircuitBreakerOpen] = useState(false);
  const [pollingAttempts, setPollingAttempts] = useState(0);
  const MAX_CONSECUTIVE_FAILURES = 3; // Trip circuit after 3 failures
  const CIRCUIT_BREAKER_TIMEOUT = 60000; // 1 minute cooldown
  const INITIAL_POLLING_INTERVAL = 10000; // Start with 10 seconds
  const MAX_POLLING_INTERVAL = 60000; // Max 60 seconds between checks
  const MAX_POLLING_ATTEMPTS = 6; // Max 6 attempts (with exponential backoff ~10min total)

  // Initialize phone number from user profile if available
  useEffect(() => {
    if (user?.phoneNumber) {
      setPhoneNumber(user.phoneNumber);
    }
  }, [user]);

  // Auto-focus phone input when modal opens
  useEffect(() => {
    if (isOpen && !phoneNumber.trim()) {
      // Small delay to ensure DOM is ready
      setTimeout(() => {
        const phoneInput = document.getElementById('phone');
        if (phoneInput) {
          phoneInput.focus();
        }
      }, 100);
    }
  }, [isOpen, phoneNumber]);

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

  const handlePayment = async () => {
    if (!user?.id) {
      toast.error(t('payment.loginRequired'));
      return;
    }

    if (!phoneNumber.trim()) {
      toast.error(t('payment.phoneRequired'));
      return;
    }

    setIsProcessing(true);
    setPaymentStatus('processing');
    setPaymentError(null);

    try {
      // First create the order
      const order = await createOrderMutation.mutateAsync({
        userId: user.id,
        shopId: orderData.shopId,
        shopName: orderData.shopName,
        items: orderData.items,
        deliveryMethodId: orderData.deliveryMethod.id,
        deliveryAddressId: orderData.deliveryAddress
          ? 'temp-address'
          : undefined,
        paymentMethod: selectedPaymentMethod,
        customerPhone: phoneNumber,
        customerEmail: user.email,
      });

      // Apply coupon if selected
      let finalAmount = order.total;
      if (
        orderData.selectedCoupon &&
        orderData.discount &&
        orderData.discount > 0
      ) {
        try {
          const { getAuth } = await import('firebase/auth');
          const auth = getAuth();
          const firebaseUser = auth.currentUser;
          if (!firebaseUser) throw new Error('User not authenticated');

          const token = await firebaseUser.getIdToken();
          const couponResponse = await fetch('/api/gamification/coupons/use', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              couponId: orderData.selectedCoupon.id,
              orderId: order.id,
              purchaseAmount: order.total,
            }),
          });

          if (couponResponse.ok) {
            const couponResult = await couponResponse.json();
            if (couponResult.success) {
              finalAmount =
                couponResult.finalAmount || order.total - orderData.discount;
              toast.success(t('payment.couponApplied') || 'Coupon applied!', {
                description: `${orderData.discount.toLocaleString()} XAF discount applied`,
              });
            }
          }
        } catch (couponError) {
          // Log but don't fail payment if coupon application fails
          console.error('Error applying coupon:', couponError);
          toast.warning(
            t('payment.couponError') ||
              'Coupon could not be applied, continuing with full payment'
          );
        }
      }

      // Initiate payment using existing NOKASH system with discounted amount
      const paymentResponse = await fetch('/api/payment/initiate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          orderId: order.id,
          paymentType: 'ORDER',
          paymentMethod: selectedPaymentMethod,
          phoneNumber: phoneNumber,
          amount: finalAmount,
          currency: 'XAF',
          userId: user.id,
        }),
      });

      if (!paymentResponse.ok) {
        const errorData = await paymentResponse.json();
        throw new Error(errorData.error || 'Payment initiation failed');
      }

      const paymentData = await paymentResponse.json();

      if (paymentData.success) {
        setPaymentTransactionId(paymentData.transactionId);

        // Show success message with phone check instruction
        toast.success(t('payment.initiated'), {
          description: t('payment.checkPhone'),
          duration: 5000,
        });

        // Start polling for payment status with order ID
        startPollingPaymentStatus(paymentData.transactionId, order.id);
      } else {
        throw new Error(paymentData.error || 'Payment initiation failed');
      }
    } catch (error) {
      setPaymentStatus('failed');
      const userFriendlyMessage = sanitizeErrorMessage(error);
      setPaymentError(userFriendlyMessage);
      toast.error(userFriendlyMessage);
      setIsProcessing(false);
    }
  };

  // Stop polling
  const stopPolling = useCallback(() => {
    setPollingInterval(prev => {
      if (prev) {
        clearInterval(prev);
      }
      return null;
    });
    setIsPolling(false);
  }, []);

  // Start automatic polling for payment status with exponential backoff
  const startPollingPaymentStatus = useCallback(
    (transactionId: string, orderId: string) => {
      if (!transactionId || !orderId || isPolling || isCircuitBreakerOpen()) {
        logger.warn('Cannot start polling', {
          transactionId,
          orderId,
          isPolling,
          circuitBreakerOpen,
        });
        return;
      }

      logger.info('Starting payment polling', { transactionId, orderId });
      setIsPolling(true);
      setPollingAttempts(0);

      // Recursive polling function with exponential backoff
      const poll = async (attemptNumber: number) => {
        // Stop if max attempts reached
        if (attemptNumber > MAX_POLLING_ATTEMPTS) {
          logger.warn('Polling max attempts reached');
          stopPolling();
          setIsProcessing(false);
          toast.warning(
            t('payment.processingWarning') ||
              'Status check timed out. Please check your order status manually.',
            {
              description: 'Check My Orders for status',
              duration: 7000,
            }
          );
          return;
        }

        // Check circuit breaker before attempting
        if (isCircuitBreakerOpen()) {
          logger.warn('Circuit breaker open, stopping polling');
          stopPolling();
          setIsProcessing(false);
          toast.error(
            t('payment.tooManyFailures') || 'Connection issues detected',
            {
              description:
                t('payment.checkOrdersLater') ||
                'Please check My Orders page in a few minutes',
              duration: 8000,
            }
          );
          return;
        }

        setPollingAttempts(attemptNumber);
        logger.info(`Polling attempt ${attemptNumber}/${MAX_POLLING_ATTEMPTS}`);

        try {
          // Check payment status with timeout
          const statusResponse = await Promise.race([
            securePaymentService.checkTransactionStatus(transactionId),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error('Status check timeout')), 8000)
            ),
          ]);

          if (statusResponse && statusResponse.status !== 'PENDING') {
            logger.info('Payment status changed', {
              status: statusResponse.status,
            });
            recordSuccess(); // Reset circuit breaker

            if (statusResponse.status === 'SUCCESS') {
              stopPolling();
              setPaymentStatus('success');
              setIsProcessing(false);
              toast.success(t('payment.success'), {
                description: 'Order confirmed successfully',
                duration: 5000,
              });

              // Redirect to orders page
              setTimeout(() => {
                onClose();
                router.push(`/${locale}/profile?tab=orders`);
              }, 2000);
            } else if (
              ['FAILED', 'CANCELED', 'CANCELLED', 'EXPIRED'].includes(
                statusResponse.status
              )
            ) {
              logger.warn('Payment failed', { status: statusResponse.status });
              stopPolling();
              setPaymentStatus('failed');
              setIsProcessing(false);
              setPaymentError(t('payment.failed'));
              toast.error(t('payment.failed'), {
                description: t('payment.retry'),
              });
            }
          } else {
            logger.info('Payment still pending, scheduling next check');
            // Calculate exponential backoff: 10s, 15s, 22s, 33s, 50s, 60s
            const nextInterval = Math.min(
              INITIAL_POLLING_INTERVAL * Math.pow(1.5, attemptNumber - 1),
              MAX_POLLING_INTERVAL
            );

            // Schedule next poll
            const timeoutId = setTimeout(
              () => poll(attemptNumber + 1),
              nextInterval
            );
            setPollingInterval(timeoutId as unknown as NodeJS.Timeout);
          }
        } catch (error) {
          logger.error('Polling error:', error);
          recordFailure(); // Track failure

          // Stop if too many consecutive failures
          if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES - 1) {
            logger.error('Too many failures, stopping');
            stopPolling();
            setIsProcessing(false);

            // Sanitized, internationalized error message
            toast.error(
              t('payment.verificationFailed') ||
                'Unable to verify payment status',
              {
                description:
                  t('payment.checkOrdersPage') ||
                  'Please check My Orders page for your order status',
                duration: 8000,
              }
            );
            return;
          }

          // Continue with exponential backoff on error
          const nextInterval = Math.min(
            INITIAL_POLLING_INTERVAL * Math.pow(1.5, attemptNumber - 1),
            MAX_POLLING_INTERVAL
          );

          const timeoutId = setTimeout(
            () => poll(attemptNumber + 1),
            nextInterval
          );
          setPollingInterval(timeoutId as unknown as NodeJS.Timeout);
        }
      };

      // Start first poll immediately
      poll(1);
    },
    [
      isPolling,
      isCircuitBreakerOpen,
      stopPolling,
      recordSuccess,
      recordFailure,
      consecutiveFailures,
      t,
      locale,
      router,
      onClose,
    ]
  );

  // Cleanup polling interval on unmount
  useEffect(() => {
    return () => {
      if (pollingInterval) {
        clearInterval(pollingInterval);
      }
    };
  }, [pollingInterval]);

  // Cleanup on modal close or unmount
  useEffect(() => {
    if (!isOpen) {
      stopPolling();
      // Reset state when modal closes
      setPaymentStatus('idle');
      setIsProcessing(false);
      setPaymentTransactionId(null);
      setConsecutiveFailures(0);
      setCircuitBreakerOpen(false);
      setPollingAttempts(0);
    }
  }, [isOpen, stopPolling]);

  // Start delayed polling 15 seconds after payment initiation (matches game payment flow)
  // This allows time for NOKASH callback to arrive first
  useEffect(() => {
    if (paymentTransactionId && !isPolling) {
      const delayedStart = setTimeout(() => {
        // We need to get orderId from somewhere - for now use a placeholder
        // The real orderId should be passed through or stored in state
        startPollingPaymentStatus(paymentTransactionId, 'order-id-placeholder');
      }, 15000); // 15 second delay before starting to poll

      return () => clearTimeout(delayedStart);
    }
  }, [paymentTransactionId, isPolling, startPollingPaymentStatus]);

  // Real-time Firebase listener for instant payment status updates (PRIMARY)
  // This listens to NOKASH callback updates via Firebase Realtime Database
  useEffect(() => {
    if (!paymentTransactionId) {
      return;
    }

    const unsubscribe = realtimeService.subscribeToPaymentStatus(
      paymentTransactionId,
      data => {
        if (data.status && data.status !== 'PENDING') {
          // Handle the real-time status change
          if (data.status === 'SUCCESS') {
            setPaymentStatus('success');
            setIsProcessing(false);
            stopPolling();

            toast.success(
              t('orders.payment.success') ||
                'Payment confirmed! Processing your order...'
            );
          } else if (
            data.status === 'FAILED' ||
            data.status === 'CANCELLED' ||
            data.status === 'EXPIRED'
          ) {
            setPaymentStatus('failed');
            setPaymentError(
              data.status === 'CANCELLED'
                ? t('orders.payment.cancelled') || 'Payment was cancelled'
                : data.status === 'EXPIRED'
                  ? t('orders.payment.expired') || 'Payment expired'
                  : t('orders.payment.failed') || 'Payment failed'
            );
            setIsProcessing(false);
            stopPolling();
          }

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
  }, [paymentTransactionId, stopPolling, t]);

  // Payment Status Strategy:
  // 1. PRIMARY: Real-time Firebase listener (instant, via NOKASH callback)
  // 2. BACKUP: Polling NOKASH Status API (every 30s, if real-time fails)

  const handleClose = () => {
    stopPolling();
    setPaymentStatus('idle');
    setPaymentError(null);
    onClose();
  };

  const paymentMethods = [
    {
      id: 'MTN_MOMO' as PaymentMethod,
      name: t('payment.mtnMomo'),
      icon: <Smartphone className='w-5 h-5' />,
      description: t('payment.mtnMomoDesc'),
    },
    {
      id: 'ORANGE_MONEY' as PaymentMethod,
      name: t('payment.orangeMoney'),
      icon: <Smartphone className='w-5 h-5' />,
      description: t('payment.orangeMoneyDesc'),
    },
  ];

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className='sm:max-w-2xl w-[calc(100%-1rem)] sm:w-[95vw] md:w-[90vw] max-h-[90vh] p-0 overflow-hidden'>
        <DialogHeader className='px-4 py-3 sm:px-6 sm:py-4 border-b flex-shrink-0 bg-white dark:bg-gray-900'>
          <DialogTitle className='flex items-center gap-2 text-base sm:text-lg font-semibold'>
            <CreditCard className='w-5 h-5' />
            {t('payment.orderPayment')}
          </DialogTitle>
        </DialogHeader>

        <div
          className='flex flex-col overflow-hidden'
          style={{ maxHeight: 'calc(90vh - 4rem)' }}
        >
          <div className='flex-1 overflow-y-auto overscroll-contain'>
            <div className='px-4 py-4 sm:px-6 sm:py-6 space-y-4 sm:space-y-6'>
              {/* Order Summary */}
              <Card>
                <CardHeader className='p-4 sm:p-6'>
                  <CardTitle className='flex items-center gap-2 text-base sm:text-lg'>
                    <Package className='w-5 h-5' />
                    {t('payment.orderSummary')}
                  </CardTitle>
                </CardHeader>
                <CardContent className='space-y-4 p-4 sm:p-6 pt-0'>
                  {/* Shop Info */}
                  <div className='bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3 border border-gray-200 dark:border-gray-700'>
                    <p className='text-xs text-gray-500 dark:text-gray-400 mb-1'>
                      Shop
                    </p>
                    <p className='font-bold text-base sm:text-lg text-gray-900 dark:text-white'>
                      {orderData.shopName}
                    </p>
                  </div>

                  {/* Items */}
                  <div className='space-y-2'>
                    {orderData.items.map((item, index) => (
                      <div
                        key={index}
                        className='flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg'
                      >
                        <img
                          src={item.productImage}
                          alt={item.productName}
                          className='w-12 h-12 sm:w-14 sm:h-14 object-cover rounded flex-shrink-0'
                        />
                        <div className='flex-1 min-w-0 overflow-hidden'>
                          <p className='font-medium text-sm sm:text-base line-clamp-1'>
                            {item.productName}
                          </p>
                          <p className='text-gray-500 dark:text-gray-400 text-xs sm:text-sm'>
                            Qty: {item.quantity}
                            {item.size && ` • Size: ${item.size}`}
                          </p>
                        </div>
                        <div className='text-right flex-shrink-0'>
                          <p className='font-semibold text-sm sm:text-base whitespace-nowrap'>
                            {(item.price * item.quantity).toLocaleString()}
                          </p>
                          <p className='text-xs text-gray-500'>XAF</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <hr className='border-gray-200' />

                  {/* Coupon Applied */}
                  {orderData.selectedCoupon &&
                    orderData.discount &&
                    orderData.discount > 0 && (
                      <div className='bg-green-50 dark:bg-green-900/10 p-3 rounded-lg border border-green-200 dark:border-green-800'>
                        <div className='flex items-center gap-2'>
                          <Gift className='w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0' />
                          <div className='flex-1 flex items-center justify-between gap-2'>
                            <div>
                              <span className='text-sm font-semibold text-green-900 dark:text-green-100'>
                                {orderData.selectedCoupon.couponCode}
                              </span>
                              <p className='text-xs text-green-700 dark:text-green-300 mt-0.5'>
                                {t('payment.discountApplied') ||
                                  'Discount applied'}
                              </p>
                            </div>
                            <span className='text-sm font-semibold text-green-600 dark:text-green-400'>
                              -{orderData.discount.toLocaleString()} XAF
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                  {/* Delivery Info */}
                  <div className='bg-blue-50 dark:bg-blue-900/10 p-3 rounded-lg space-y-2'>
                    <div className='flex items-center gap-2'>
                      <Truck className='w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0' />
                      <div className='flex-1 flex items-center justify-between gap-2'>
                        <span className='text-sm font-medium text-gray-900 dark:text-white'>
                          {orderData.deliveryMethod.name}
                        </span>
                        <span className='text-sm font-semibold text-blue-600 dark:text-blue-400'>
                          {orderData.deliveryMethod.price === 0
                            ? t('payment.free')
                            : `${orderData.deliveryMethod.price.toLocaleString()} XAF`}
                        </span>
                      </div>
                    </div>

                    {orderData.deliveryAddress && (
                      <div className='flex items-start gap-2 pl-6'>
                        <MapPin className='w-4 h-4 text-gray-500 dark:text-gray-400 mt-0.5 flex-shrink-0' />
                        <div className='text-sm flex-1'>
                          <p className='font-medium text-gray-900 dark:text-white'>
                            {orderData.deliveryAddress.fullName}
                          </p>
                          <p className='text-gray-600 dark:text-gray-400 text-xs mt-1'>
                            {orderData.deliveryAddress.street},{' '}
                            {orderData.deliveryAddress.city}
                            <br />
                            {orderData.deliveryAddress.state}{' '}
                            {orderData.deliveryAddress.postalCode}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <hr className='border-gray-200 dark:border-gray-700' />

                  {/* Price Breakdown */}
                  <div className='space-y-2.5'>
                    <div className='flex justify-between items-center text-sm'>
                      <span className='text-gray-600 dark:text-gray-400'>
                        {t('payment.subtotal')}
                      </span>
                      <span className='font-medium'>
                        {orderData.subtotal.toLocaleString()} XAF
                      </span>
                    </div>
                    {orderData.discount && orderData.discount > 0 && (
                      <div className='flex justify-between items-center text-sm'>
                        <span className='text-green-600 dark:text-green-400 font-medium flex items-center gap-1'>
                          <Ticket className='w-3 h-3' />
                          {t('payment.discount') || 'Discount'}
                        </span>
                        <span className='font-semibold text-green-600 dark:text-green-400'>
                          -{orderData.discount.toLocaleString()} XAF
                        </span>
                      </div>
                    )}
                    <div className='flex justify-between items-center text-sm'>
                      <span className='text-gray-600 dark:text-gray-400'>
                        {t('payment.delivery')}
                      </span>
                      <span className='font-medium'>
                        {orderData.deliveryFee === 0
                          ? t('payment.free')
                          : `${orderData.deliveryFee.toLocaleString()} XAF`}
                      </span>
                    </div>
                    <div className='flex justify-between items-center text-sm'>
                      <span className='text-gray-600 dark:text-gray-400'>
                        {t('payment.tax')}
                      </span>
                      <span className='font-medium'>
                        {orderData.tax.toLocaleString()} XAF
                      </span>
                    </div>
                    <hr className='border-gray-200 dark:border-gray-700 my-2' />
                    <div className='flex justify-between items-center font-bold text-base sm:text-lg bg-orange-50 dark:bg-orange-900/20 p-3 rounded-lg'>
                      <span className='text-gray-900 dark:text-white'>
                        {t('payment.total')}
                      </span>
                      <span className='text-orange-600 dark:text-orange-400 text-lg sm:text-xl'>
                        {orderData.total.toLocaleString()} XAF
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Payment Method Selection */}
              <div className='space-y-4'>
                <Label className='text-base font-semibold'>
                  {t('payment.selectMethod')}
                </Label>
                <div className='space-y-3'>
                  {paymentMethods.map(method => (
                    <label
                      key={method.id}
                      className={`flex items-center gap-3 p-4 border-2 rounded-xl cursor-pointer transition-all ${
                        selectedPaymentMethod === method.id
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/20'
                          : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                      }`}
                    >
                      <input
                        type='radio'
                        id={method.id}
                        name='paymentMethod'
                        value={method.id}
                        checked={selectedPaymentMethod === method.id}
                        onChange={e =>
                          setSelectedPaymentMethod(
                            e.target.value as PaymentMethod
                          )
                        }
                        className='w-5 h-5 text-orange-600 flex-shrink-0'
                      />
                      <div className='flex-shrink-0'>{method.icon}</div>
                      <div className='flex-1 min-w-0'>
                        <p className='font-semibold text-sm sm:text-base'>
                          {method.name}
                        </p>
                        <p className='text-xs text-gray-600 dark:text-gray-400 mt-0.5'>
                          {method.description}
                        </p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Phone Number Input */}
              <div className='space-y-3'>
                <Label
                  htmlFor='phone'
                  className='text-base font-semibold flex items-center gap-2'
                >
                  {t('payment.phoneNumber')}
                  <span className='text-red-500'>*</span>
                </Label>
                <div className='relative'>
                  <Input
                    id='phone'
                    type='tel'
                    value={phoneNumber}
                    onChange={e => setPhoneNumber(e.target.value)}
                    placeholder={t('payment.phonePlaceholder')}
                    className={`w-full text-base py-6 px-4 transition-all ${
                      !phoneNumber.trim()
                        ? 'border-2 border-amber-500 dark:border-amber-500 focus:border-orange-500 focus:ring-orange-500 animate-pulse'
                        : 'border-2 border-green-500 dark:border-green-600'
                    }`}
                    required
                    autoComplete='tel'
                  />
                </div>
                {!phoneNumber.trim() ? (
                  <p className='text-sm text-amber-600 dark:text-amber-500 flex items-center gap-2 animate-pulse font-medium'>
                    <AlertCircle className='w-4 h-4' />
                    <span>{t('payment.phoneRequired')}</span>
                  </p>
                ) : (
                  <p className='text-sm text-green-600 dark:text-green-500 flex items-center gap-2 font-medium'>
                    <span>✓</span>
                    <span>Phone number entered</span>
                  </p>
                )}
              </div>

              {/* Payment Status */}
              {paymentStatus === 'processing' && (
                <div className='flex items-center gap-2 sm:gap-3 p-3 sm:p-4 bg-blue-50 dark:bg-blue-950/20 border-2 border-blue-200 dark:border-blue-800 rounded-xl animate-pulse'>
                  <Loader2 className='w-4 h-4 sm:w-5 sm:h-5 animate-spin text-blue-600 flex-shrink-0' />
                  <div className='flex-1 min-w-0'>
                    <p className='font-semibold text-blue-900 dark:text-blue-100 text-xs sm:text-sm'>
                      {t('payment.processing')}
                    </p>
                    <p className='text-[10px] sm:text-xs text-blue-700 dark:text-blue-300'>
                      {t('payment.checkPhone')}
                    </p>
                  </div>
                </div>
              )}

              {paymentStatus === 'failed' && paymentError && (
                <div className='flex items-center gap-2 sm:gap-3 p-3 sm:p-4 bg-red-50 dark:bg-red-950/20 border-2 border-red-200 dark:border-red-800 rounded-xl'>
                  <AlertCircle className='w-4 h-4 sm:w-5 sm:h-5 text-red-600 flex-shrink-0' />
                  <div className='flex-1 min-w-0'>
                    <p className='font-semibold text-red-900 dark:text-red-100 text-xs sm:text-sm'>
                      Payment Failed
                    </p>
                    <p className='text-[10px] sm:text-xs text-red-700 dark:text-red-300'>
                      {paymentError}
                    </p>
                  </div>
                </div>
              )}

              {/* Payment Success - Waiting for Confirmation */}
              {paymentStatus === 'success' && isProcessing && (
                <div className='text-center space-y-4 p-5 bg-gradient-to-br from-green-50 to-blue-50 dark:from-green-950/20 dark:to-blue-950/20 border-2 border-green-200 dark:border-green-800 rounded-xl'>
                  <div className='flex justify-center'>
                    <div className='relative'>
                      <Loader2 className='w-12 h-12 animate-spin text-green-600' />
                      <Smartphone className='w-6 h-6 absolute top-3 left-3 text-green-700 animate-pulse' />
                    </div>
                  </div>
                  <div>
                    <h3 className='font-bold text-green-900 dark:text-green-100 mb-2 text-lg'>
                      {t('payment.initiated')}
                    </h3>
                    <p className='text-sm text-green-700 dark:text-green-300 mb-3'>
                      {t('payment.checkPhone')}
                    </p>
                    <div className='bg-white/50 dark:bg-gray-900/50 rounded-lg p-3 text-xs text-gray-700 dark:text-gray-300'>
                      <p className='font-medium mb-2'>📱 Next Steps:</p>
                      <ol className='list-decimal list-inside space-y-1 text-left'>
                        <li>Check your phone for payment prompt</li>
                        <li>Enter your mobile money PIN</li>
                        <li>Confirm the payment</li>
                        <li>Wait for confirmation (auto-updates)</li>
                      </ol>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Sticky Action Buttons */}
          <div className='sticky bottom-0 left-0 right-0 p-4 bg-white dark:bg-gray-900 border-t flex gap-3 flex-shrink-0 shadow-lg mb-3'>
            <Button
              variant='outline'
              onClick={handleClose}
              disabled={isProcessing && paymentStatus !== 'success'}
              className='flex-1 text-sm font-medium py-3 min-h-[48px]'
            >
              {paymentStatus === 'success' && !isProcessing
                ? t('common.close')
                : t('common.cancel')}
            </Button>
            <Button
              onClick={handlePayment}
              disabled={
                isProcessing ||
                !phoneNumber.trim() ||
                paymentStatus === 'success'
              }
              className={`flex-1 text-sm font-semibold py-3 min-h-[48px] ${
                paymentStatus === 'success'
                  ? 'bg-green-600 hover:bg-green-700'
                  : 'bg-orange-600 hover:bg-orange-700'
              } disabled:opacity-50 disabled:cursor-not-allowed ${!phoneNumber.trim() && !isProcessing ? 'animate-pulse' : ''}`}
              title={!phoneNumber.trim() ? t('payment.phoneRequired') : ''}
            >
              {paymentStatus === 'success' && isProcessing ? (
                <div className='flex items-center gap-2 justify-center'>
                  <Loader2 className='w-4 h-4 animate-spin' />
                  <span>Waiting...</span>
                </div>
              ) : paymentStatus === 'processing' ? (
                <div className='flex items-center gap-2 justify-center'>
                  <Loader2 className='w-4 h-4 animate-spin' />
                  <span>{t('payment.processing')}</span>
                </div>
              ) : paymentStatus === 'success' ? (
                <div className='flex items-center gap-2 justify-center'>
                  <span>✓</span>
                  <span>Payment Initiated</span>
                </div>
              ) : (
                <div className='flex items-center gap-2 justify-center'>
                  {!phoneNumber.trim() && (
                    <AlertCircle className='w-4 h-4 animate-pulse' />
                  )}
                  <span className={!phoneNumber.trim() ? 'font-bold' : ''}>
                    {!phoneNumber.trim()
                      ? t('payment.phoneRequired')
                      : t('payment.payNow')}
                  </span>
                </div>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default OrderPaymentModal;
