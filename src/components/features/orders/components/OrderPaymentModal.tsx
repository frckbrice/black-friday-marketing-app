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
import { securePaymentService } from '@/lib/services/securePaymentService';
import { sanitizeErrorMessage } from '@/lib/utils/error-sanitizer';
import { PaymentMethod } from '@/types';
import {
  AlertCircle,
  CreditCard,
  Loader2,
  MapPin,
  Package,
  Smartphone,
  Truck,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useCreateOrder } from '../api/mutations';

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
    total: number;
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
  const MAX_CONSECUTIVE_FAILURES = 5;
  const CIRCUIT_BREAKER_TIMEOUT = 60000; // 1 minute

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

      // Initiate payment using existing NOKASH system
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
          amount: order.total,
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
        setPaymentStatus('success');

        // Keep modal open to show payment instructions
        // User can manually close or wait for callback

        // Start polling for payment status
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

  // Start automatic polling for payment status (matches game payment flow)
  const startPollingPaymentStatus = useCallback(
    (transactionId: string, orderId: string) => {
      if (!transactionId || isPolling || isCircuitBreakerOpen()) return;

      setIsPolling(true);
      let attempts = 0;
      const maxAttempts = 10; // 5 minutes at 30-second intervals

      const interval = setInterval(async () => {
        attempts++;

        // Stop polling after max attempts
        if (attempts > maxAttempts) {
          stopPolling();
          toast.warning(
            t('payment.processingWarning') ||
              'Status check timed out. Please check your order status manually.',
            {
              description: 'Please check your order status in My Orders',
              duration: 7000,
            }
          );
          return;
        }

        try {
          // Use API endpoint for reliability
          const statusResponse =
            await securePaymentService.checkTransactionStatus(transactionId);

          if (statusResponse && statusResponse.status !== 'PENDING') {
            recordSuccess(); // Reset circuit breaker on success

            if (statusResponse.status === 'SUCCESS') {
              stopPolling();
              setPaymentStatus('success');
              setIsProcessing(false);
              toast.success(t('payment.success'), {
                description: t('payment.checkPhone'),
                duration: 5000,
              });

              // Redirect to order success page
              setTimeout(() => {
                onClose();
                router.push(`/${locale}/orders/success?orderId=${orderId}`);
              }, 2000);
            } else if (
              statusResponse.status === 'FAILED' ||
              statusResponse.status === 'CANCELED' ||
              statusResponse.status === 'EXPIRED'
            ) {
              stopPolling();
              setPaymentStatus('failed');
              setIsProcessing(false);
              setPaymentError(t('payment.failed'));
              toast.error(t('payment.failed'), {
                description: t('payment.retry'),
              });
            }
          }
        } catch (error) {
          console.error('Polling error:', error);
          recordFailure(); // Track failure for circuit breaker
          // Continue polling on error unless circuit breaker opens
        }
      }, 30000); // Poll every 30 seconds (same as game payment)

      setPollingInterval(interval);
    },
    [
      isPolling,
      isCircuitBreakerOpen,
      stopPolling,
      recordSuccess,
      recordFailure,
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

  // Cleanup on modal close or unmount (matches game payment flow)
  useEffect(() => {
    if (!isOpen) {
      stopPolling();
      // Reset state when modal closes
      setPaymentStatus('idle');
      setIsProcessing(false);
      setPaymentTransactionId(null);
      setConsecutiveFailures(0);
      setCircuitBreakerOpen(false);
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

  // Note: We don't use real-time Firebase listener
  // Instead, we rely on:
  // 1. NOKASH callback to /api/payment/callback/nokash (primary, instant)
  // 2. Polling NOKASH Status API (backup, every 30s)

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

        <div className='flex flex-col overflow-hidden' style={{ maxHeight: 'calc(90vh - 4rem)' }}>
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
                            {orderData.deliveryAddress.street}, {orderData.deliveryAddress.city}
                            <br />
                            {orderData.deliveryAddress.state} {orderData.deliveryAddress.postalCode}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <hr className='border-gray-200 dark:border-gray-700' />

                  {/* Price Breakdown */}
                  <div className='space-y-2.5'>
                    <div className='flex justify-between items-center text-sm'>
                      <span className='text-gray-600 dark:text-gray-400'>{t('payment.subtotal')}</span>
                      <span className='font-medium'>{orderData.subtotal.toLocaleString()} XAF</span>
                    </div>
                    <div className='flex justify-between items-center text-sm'>
                      <span className='text-gray-600 dark:text-gray-400'>{t('payment.delivery')}</span>
                      <span className='font-medium'>
                        {orderData.deliveryFee === 0
                          ? t('payment.free')
                          : `${orderData.deliveryFee.toLocaleString()} XAF`}
                      </span>
                    </div>
                    <div className='flex justify-between items-center text-sm'>
                      <span className='text-gray-600 dark:text-gray-400'>{t('payment.tax')}</span>
                      <span className='font-medium'>{orderData.tax.toLocaleString()} XAF</span>
                    </div>
                    <hr className='border-gray-200 dark:border-gray-700 my-2' />
                    <div className='flex justify-between items-center font-bold text-base sm:text-lg bg-orange-50 dark:bg-orange-900/20 p-3 rounded-lg'>
                      <span className='text-gray-900 dark:text-white'>{t('payment.total')}</span>
                      <span className='text-orange-600 dark:text-orange-400 text-lg sm:text-xl'>{orderData.total.toLocaleString()} XAF</span>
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
                      className={`flex items-center gap-3 p-4 border-2 rounded-xl cursor-pointer transition-all ${selectedPaymentMethod === method.id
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
                        <p className='font-semibold text-sm sm:text-base'>{method.name}</p>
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
                    className={`w-full text-base py-6 px-4 transition-all ${!phoneNumber.trim()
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
