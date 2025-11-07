'use client';

import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAuth } from '@/lib/contexts/AuthContext';
import { securePaymentService } from '@/lib/services/securePaymentService';
import { realtimeService } from '@/lib/services/realtimeService';
import { formatCurrency } from '@/lib/utils/currency';
import { Product } from '@/types';
import {
  AlertCircle,
  CheckCircle,
  Loader2,
  Phone,
  RefreshCw,
  Shield,
  Smartphone,
} from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { logger } from '@/lib/utils/logger';

interface MarketplacePaymentModalProps {
  product: Product;
  isOpen: boolean;
  onClose: () => void;
  onPaymentSuccess?: () => void;
  quantity?: number;
}

export const MarketplacePaymentModal: React.FC<
  MarketplacePaymentModalProps
> = ({ product, isOpen, onClose, onPaymentSuccess, quantity = 1 }) => {
  const { t } = useTranslation();
  const { user } = useAuth();

  // Payment state
  const [step, setStep] = useState<
    'details' | 'payment' | 'processing' | 'success' | 'error'
  >('details');
  const [selectedMethod, setSelectedMethod] = useState<
    'MTN_MOMO' | 'ORANGE_MONEY'
  >('MTN_MOMO');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [processing, setProcessing] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState('');
  const [currentTransactionId, setCurrentTransactionId] = useState<
    string | null
  >(null);
  const [error, setError] = useState<string | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  const [pollingInterval, setPollingInterval] = useState<NodeJS.Timeout | null>(
    null
  );

  // Calculate totals
  const unitPrice = product.price;
  const totalAmount = unitPrice * quantity;
  const userCurrency = 'XAF'; // Default currency for Cameroon

  // Payment status change handler
  const handlePaymentStatusChange = useCallback(
    (status: string) => {
      switch (status) {
        case 'SUCCESS':
          setStep('success');
          setProcessing(false);
          setPaymentStatus(t('payment.status.completed'));
          toast.success(t('payment.success.completed'));
          if (onPaymentSuccess) {
            onPaymentSuccess();
          }
          break;
        case 'FAILED':
          setStep('error');
          setProcessing(false);
          setError(t('payment.error.failed'));
          setPaymentStatus(t('payment.status.failed'));
          toast.error(t('payment.error.failed'));
          break;
        case 'CANCELLED':
          setStep('error');
          setProcessing(false);
          setError(t('payment.error.cancelled'));
          setPaymentStatus(t('payment.status.cancelled'));
          toast.error(t('payment.error.cancelled'));
          break;
        case 'EXPIRED':
          setStep('error');
          setProcessing(false);
          setError(t('payment.error.expired'));
          setPaymentStatus(t('payment.status.expired'));
          toast.error(t('payment.error.expired'));
          break;
        default:
          setPaymentStatus(t('payment.status.processing'));
      }
    },
    [t, onPaymentSuccess]
  );

  // Start continuous polling
  const startPolling = useCallback(() => {
    if (!currentTransactionId || isPolling) return;

    setIsPolling(true);
    const interval = setInterval(async () => {
      try {
        const statusResult =
          await securePaymentService.checkTransactionStatus(
            currentTransactionId
          );
        if (statusResult?.status && statusResult.status !== 'PENDING') {
          handlePaymentStatusChange(statusResult.status);
          stopPolling();
        } else if (statusResult?.status === 'PENDING') {
          setPaymentStatus(t('payment.status.processing'));
        }
      } catch (error) {
        logger.error('Polling error:', error);
        // Continue polling on error
      }
    }, 10000); // Poll every 10 seconds

    setPollingInterval(interval);
  }, [currentTransactionId, isPolling, handlePaymentStatusChange, t]);

  // Stop polling
  const stopPolling = useCallback(() => {
    if (pollingInterval) {
      clearInterval(pollingInterval);
      setPollingInterval(null);
    }
    setIsPolling(false);
  }, [pollingInterval]);

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setStep('details');
      setError(null);
      setProcessing(false);
      setPaymentStatus('');
      setCurrentTransactionId(null);
      stopPolling();
    } else {
      stopPolling();
    }
  }, [isOpen, stopPolling]);

  // Cleanup on component unmount
  useEffect(() => {
    return () => {
      stopPolling();
    };
  }, [stopPolling]);

  // Start polling when payment processing begins
  useEffect(() => {
    if (processing && currentTransactionId && !isPolling) {
      startPolling();
    }
  }, [processing, currentTransactionId, isPolling, startPolling]);

  // Real-time payment status listener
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

  // Payment submission handler
  const handlePayment = useCallback(
    async (method: 'MTN_MOMO' | 'ORANGE_MONEY', phone: string) => {
      if (!user?.id || !product) {
        toast.error(t('payment.error.authentication'));
        return;
      }

      setProcessing(true);
      setStep('processing');
      setPaymentStatus(t('payment.status.initializing'));
      setError(null);

      try {
        const paymentData = {
          productId: product.id,
          amount: totalAmount,
          currency: userCurrency,
          paymentMethod: method,
          phoneNumber: phone,
          userId: user.id,
          paymentType: 'PRODUCT' as const,
          quantity,
        };

        // logger.log('Initiating marketplace payment:', paymentData);
        const response =
          await securePaymentService.initiatePayment(paymentData);

        if (response.success && response.transactionId) {
          setCurrentTransactionId(response.transactionId);
          setPaymentStatus(t('payment.status.initiated'));

          // Note: Polling will start automatically via useEffect when currentTransactionId is set
        } else {
          throw new Error(response.message || 'Payment initiation failed');
        }
      } catch (error: unknown) {
        logger.error('Marketplace payment error:', error);
        setProcessing(false);
        setStep('error');
        const errorMessage =
          error instanceof Error ? error.message : t('payment.error.general');
        setError(errorMessage);
        toast.error(errorMessage);
      }
    },
    [product, totalAmount, userCurrency, user, quantity, t]
  );

  // Manual check payment status (for user-triggered checks)
  const checkStatus = useCallback(async () => {
    if (!currentTransactionId || !user?.id) {
      return;
    }

    try {
      setPaymentStatus(t('payment.status.checking'));

      const response =
        await securePaymentService.checkTransactionStatus(currentTransactionId);

      if (response?.status) {
        handlePaymentStatusChange(response.status);
        if (response.status !== 'PENDING') {
          stopPolling();
        }
      } else {
        setError(t('payment.error.statusCheck'));
        setPaymentStatus(t('payment.status.checkFailed'));
      }
    } catch (error: unknown) {
      logger.error('Manual status check error:', error);
      const errorMessage =
        error instanceof Error ? error.message : t('payment.error.statusCheck');
      setError(errorMessage);
      setPaymentStatus(t('payment.status.checkFailed'));
    }
  }, [
    currentTransactionId,
    user?.id,
    t,
    handlePaymentStatusChange,
    stopPolling,
  ]);

  // Payment timeout handler with improved messaging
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
  }, [processing, currentTransactionId, step, stopPolling, t]);

  // Handle modal close
  const handleClose = useCallback(() => {
    if (processing && step === 'processing') {
      toast.warning(
        t('payment.warning.closeWhileProcessing') ||
          'Payment is still processing. Closing will stop status checking.'
      );
      // Allow closing but stop polling
      stopPolling();
    }
    onClose();
  }, [processing, step, onClose, stopPolling, t]);

  const renderStepContent = () => {
    switch (step) {
      case 'details':
        return (
          <div className='space-y-6'>
            {/* Product Info */}
            <div className='bg-gray-50 dark:bg-gray-700 rounded-lg p-4'>
              <div className='flex items-center space-x-4'>
                {product.images?.[0] && (
                  <img
                    src={product.images[0]}
                    alt={product.name}
                    className='w-16 h-16 object-cover rounded-lg'
                  />
                )}
                <div className='flex-1'>
                  <h3 className='font-semibold text-gray-900 dark:text-white'>
                    {product.name}
                  </h3>
                  <p className='text-sm text-gray-600 dark:text-gray-400'>
                    Quantity: {quantity}
                  </p>
                  <p className='text-lg font-bold text-purple-600'>
                    {formatCurrency(totalAmount, userCurrency)}
                  </p>
                </div>
              </div>
            </div>

            {/* Payment Method */}
            <div>
              <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3'>
                {t('payment.method.title')}
              </label>
              <div className='grid grid-cols-1 gap-3'>
                {['MTN_MOMO', 'ORANGE_MONEY'].map(method => (
                  <button
                    key={method}
                    type='button'
                    onClick={() => setSelectedMethod(method as any)}
                    className={`flex items-center space-x-3 p-4 border rounded-lg transition-all ${
                      selectedMethod === method
                        ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20'
                        : 'border-gray-200 dark:border-gray-600 hover:border-gray-300'
                    }`}
                  >
                    <Smartphone className='w-5 h-5 text-gray-400' />
                    <span className='font-medium'>
                      {method === 'MTN_MOMO'
                        ? 'MTN Mobile Money'
                        : 'Orange Money'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Phone Number */}
            <div>
              <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                {t('payment.phone.title')}
              </label>
              <div className='relative'>
                <Phone className='absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400' />
                <input
                  type='tel'
                  value={phoneNumber}
                  onChange={e => setPhoneNumber(e.target.value)}
                  placeholder='6XXXXXXXX'
                  className='w-full pl-10 pr-3 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent dark:bg-gray-700 dark:text-white'
                />
              </div>
              <p className='text-xs text-gray-500 dark:text-gray-400 mt-1'>
                {t('payment.phone.format')}
              </p>
            </div>

            {/* Payment Button */}
            <Button
              onClick={() => handlePayment(selectedMethod, phoneNumber)}
              disabled={!phoneNumber.trim() || phoneNumber.length < 9}
              className='w-full'
              size='lg'
            >
              <Shield className='w-4 h-4 mr-2' />
              {t('payment.button.pay')}{' '}
              {formatCurrency(totalAmount, userCurrency)}
            </Button>
          </div>
        );

      case 'processing':
        return (
          <div className='text-center space-y-4'>
            <Loader2 className='w-12 h-12 animate-spin mx-auto text-purple-600' />
            <div>
              <h3 className='text-lg font-semibold text-gray-900 dark:text-white mb-2'>
                {t('payment.processing.title')}
              </h3>
              <p className='text-gray-600 dark:text-gray-400 mb-4'>
                {paymentStatus}
              </p>
              <p className='text-sm text-gray-500 dark:text-gray-400'>
                {t('payment.processing.phonePrompt')}
              </p>

              {currentTransactionId && (
                <div className='mt-4 space-y-3'>
                  <div className='flex items-center justify-center space-x-2 text-sm text-gray-600 dark:text-gray-400'>
                    {isPolling && (
                      <>
                        <div className='w-2 h-2 bg-green-500 rounded-full animate-pulse'></div>
                        <span>Auto-checking status every 10 seconds</span>
                      </>
                    )}
                  </div>

                  <Button
                    variant='outline'
                    onClick={checkStatus}
                    disabled={isPolling && processing}
                    className='w-full'
                  >
                    <RefreshCw
                      className={`w-4 h-4 mr-2 ${isPolling ? 'animate-spin' : ''}`}
                    />
                    {t('payment.button.checkStatus')}
                  </Button>

                  <p className='text-xs text-gray-500 dark:text-gray-400 text-center'>
                    Transaction ID: {currentTransactionId}
                  </p>
                </div>
              )}
            </div>
          </div>
        );

      case 'success':
        return (
          <div className='text-center space-y-4'>
            <CheckCircle className='w-16 h-16 mx-auto text-green-500' />
            <div>
              <h3 className='text-xl font-bold text-gray-900 dark:text-white'>
                {t('payment.success.title')}
              </h3>
              <p className='text-gray-600 dark:text-gray-400 mt-2'>
                {t('payment.success.message')}
              </p>
              <p className='text-sm text-gray-500 dark:text-gray-400 mt-4'>
                Product: {product.name} (x{quantity})
              </p>
            </div>
            <Button onClick={handleClose} className='w-full' size='lg'>
              {t('common.close')}
            </Button>
          </div>
        );

      case 'error':
        return (
          <div className='text-center space-y-4'>
            <AlertCircle className='w-16 h-16 mx-auto text-red-500' />
            <div>
              <h3 className='text-xl font-bold text-gray-900 dark:text-white'>
                {t('payment.error.title')}
              </h3>
              <p className='text-red-600 dark:text-red-400 mt-2'>
                {error || t('payment.error.general')}
              </p>
            </div>
            <div className='space-y-2'>
              <Button
                variant='outline'
                onClick={() => {
                  setStep('details');
                  setError(null);
                }}
                className='w-full'
              >
                {t('payment.button.tryAgain')}
              </Button>
              <Button variant='ghost' onClick={handleClose} className='w-full'>
                {t('common.close')}
              </Button>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>
            {step === 'details' && t('payment.title.purchase')}
            {step === 'processing' && t('payment.title.processing')}
            {step === 'success' && t('payment.title.success')}
            {step === 'error' && t('payment.title.error')}
          </DialogTitle>
          <DialogDescription>
            {step === 'details' && t('payment.description.purchase')}
            {step === 'processing' && t('payment.description.processing')}
            {step === 'success' && t('payment.description.success')}
            {step === 'error' && t('payment.description.error')}
          </DialogDescription>
        </DialogHeader>

        <div className='py-4'>{renderStepContent()}</div>
      </DialogContent>
    </Dialog>
  );
};
