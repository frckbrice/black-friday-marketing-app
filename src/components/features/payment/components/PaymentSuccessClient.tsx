'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/contexts/AuthContext';
import { toast } from 'sonner';
import { AlertCircle, ArrowRight, CheckCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { paymentLogger } from '@/lib/utils/logger';

export interface PaymentSuccessClientProps {
  searchParams?: {
    status?: string;
    orderId?: string;
    order_id?: string;
    transactionId?: string;
    transaction_id?: string;
    amount?: string;
    phone?: string;
  };
}

export default function PaymentSuccessClient({
  searchParams: initialSearchParams,
}: PaymentSuccessClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const [status, setStatus] = useState<
    'checking' | 'success' | 'failed' | 'pending'
  >('checking');
  const [orderData, setOrderData] = useState<any>(null);

  useEffect(() => {
    // Get parameters from NOKASH redirect (prioritize URL searchParams over initial props)
    const status = searchParams.get('status') || initialSearchParams?.status;
    const orderId =
      searchParams.get('orderId') ||
      searchParams.get('order_id') ||
      initialSearchParams?.orderId ||
      initialSearchParams?.order_id;
    const transactionId =
      searchParams.get('transactionId') ||
      searchParams.get('transaction_id') ||
      initialSearchParams?.transactionId ||
      initialSearchParams?.transaction_id;
    const amount = searchParams.get('amount') || initialSearchParams?.amount;
    const phone = searchParams.get('phone') || initialSearchParams?.phone;

    paymentLogger.log('Payment success page - URL params:', {
      status,
      orderId,
      transactionId,
      amount,
      phone: phone ? phone.substring(0, 6) + '***' : null,
    });

    // Determine payment status
    if (status === 'success' || status === 'SUCCESS') {
      setStatus('success');
      toast.success('Payment successful! Your order has been confirmed.');
    } else if (status === 'failed' || status === 'FAILED') {
      setStatus('failed');
      toast.error('Payment failed. Please try again.');
    } else if (status === 'cancelled' || status === 'CANCELLED') {
      setStatus('failed');
      toast.warning('Payment was cancelled.');
    } else {
      setStatus('pending');
    }

    // Load order data from session if available
    const pendingOrderId = sessionStorage.getItem('pendingOrderId');
    const pendingOrderData = sessionStorage.getItem('pendingOrderData');

    if (pendingOrderId) {
      let orderInfo = {
        id: pendingOrderId,
        orderNumber: `ORD-${pendingOrderId.slice(-6).toUpperCase()}`,
        status:
          status === 'success' || status === 'SUCCESS'
            ? 'CONFIRMED'
            : 'PENDING',
        paymentStatus:
          status === 'success' || status === 'SUCCESS' ? 'PAID' : 'PENDING',
        transactionId,
        amount: amount ? parseFloat(amount) : null,
      };

      // Merge with stored order data if available
      if (pendingOrderData) {
        try {
          const storedData = JSON.parse(pendingOrderData);
          orderInfo = {
            ...orderInfo,
            ...storedData,
            status:
              status === 'success' || status === 'SUCCESS'
                ? 'CONFIRMED'
                : 'PENDING',
            paymentStatus:
              status === 'success' || status === 'SUCCESS' ? 'PAID' : 'PENDING',
            transactionId,
            amount: amount ? parseFloat(amount) : storedData.total,
          };
        } catch (error) {
          paymentLogger.error('Error parsing stored order data:', error);
        }
      }

      setOrderData(orderInfo);

      // Clear the pending order data from session
      sessionStorage.removeItem('pendingOrderId');
      sessionStorage.removeItem('pendingOrderData');
    }
  }, [searchParams, initialSearchParams]);

  const handleContinueShopping = () => {
    router.push('/shops');
  };

  const handleViewOrders = () => {
    router.push('/profile/orders');
  };

  const handleRetryPayment = () => {
    router.push('/checkout');
  };

  const handleViewOrderDetails = () => {
    if (orderData?.id) {
      router.push(`/orders/track/${orderData.id}`);
    }
  };

  if (status === 'checking') {
    return (
      <div className='min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center'>
        <div className='text-center'>
          <Loader2 className='w-8 h-8 animate-spin mx-auto mb-4 text-orange-600' />
          <p className='text-gray-600 dark:text-gray-300'>
            Processing payment...
          </p>
        </div>
      </div>
    );
  }

  if (status === 'failed') {
    return (
      <div className='min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center'>
        <div className='max-w-md mx-auto text-center p-6'>
          <AlertCircle className='w-16 h-16 text-red-500 mx-auto mb-4' />
          <h1 className='text-2xl font-bold text-gray-900 dark:text-white mb-2'>
            Payment Failed
          </h1>
          <p className='text-gray-600 dark:text-gray-300 mb-6'>
            Your payment could not be processed. Please try again or contact
            support.
          </p>
          <div className='space-y-3'>
            <Button
              onClick={handleRetryPayment}
              className='w-full bg-orange-600 hover:bg-orange-700'
            >
              Try Again
            </Button>
            <Button
              variant='outline'
              onClick={handleContinueShopping}
              className='w-full'
            >
              Continue Shopping
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-gray-50 dark:bg-gray-900'>
      {status === 'success' && (
        <div className='bg-green-50 border-b border-green-200 dark:bg-green-900/20 dark:border-green-800'>
          <div className='max-w-4xl mx-auto px-4 py-6'>
            <div className='flex items-center gap-3'>
              <CheckCircle className='w-6 h-6 text-green-600' />
              <div>
                <h2 className='text-lg font-semibold text-green-800 dark:text-green-400'>
                  Payment Successful!
                </h2>
                <p className='text-green-700 dark:text-green-300'>
                  Your order has been confirmed and payment processed.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className='max-w-4xl mx-auto px-4 py-8'>
        <div className='bg-white dark:bg-gray-800 rounded-lg shadow-sm border dark:border-gray-700 p-6'>
          <div className='text-center mb-6'>
            <div className='w-16 h-16 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center mx-auto mb-4'>
              <CheckCircle className='w-8 h-8 text-green-600' />
            </div>
            <h1 className='text-2xl font-bold text-gray-900 dark:text-white mb-2'>
              {status === 'success' ? 'Order Confirmed!' : 'Payment Pending'}
            </h1>
            <p className='text-gray-600 dark:text-gray-300'>
              {status === 'success'
                ? 'Your payment has been processed successfully and your order is confirmed.'
                : "Your payment is being processed. You will receive a confirmation once it's complete."}
            </p>
          </div>

          {orderData && (
            <div className='bg-gray-50 dark:bg-gray-700 rounded-lg p-4 mb-6'>
              <h3 className='font-semibold text-gray-900 dark:text-white mb-3'>
                Order Details
              </h3>
              <div className='grid grid-cols-1 md:grid-cols-2 gap-4 text-sm'>
                <div>
                  <span className='text-gray-500 dark:text-gray-400'>
                    Order Number:
                  </span>
                  <span className='ml-2 font-medium text-gray-900 dark:text-white'>
                    {orderData.orderNumber}
                  </span>
                </div>
                <div>
                  <span className='text-gray-500 dark:text-gray-400'>
                    Status:
                  </span>
                  <span
                    className={`ml-2 font-medium ${
                      orderData.status === 'CONFIRMED'
                        ? 'text-green-600'
                        : 'text-yellow-600'
                    }`}
                  >
                    {orderData.status}
                  </span>
                </div>
                {orderData.transactionId && (
                  <div>
                    <span className='text-gray-500 dark:text-gray-400'>
                      Transaction ID:
                    </span>
                    <span className='ml-2 font-medium font-mono text-xs text-gray-900 dark:text-white'>
                      {orderData.transactionId}
                    </span>
                  </div>
                )}
                {orderData.amount && (
                  <div>
                    <span className='text-gray-500 dark:text-gray-400'>
                      Amount:
                    </span>
                    <span className='ml-2 font-medium text-gray-900 dark:text-white'>
                      {orderData.amount.toLocaleString()} XAF
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className='flex flex-col sm:flex-row gap-3 justify-center'>
            {status === 'success' && (
              <>
                <Button
                  onClick={handleViewOrders}
                  className='bg-orange-600 hover:bg-orange-700'
                >
                  View My Orders
                </Button>
                <Button
                  onClick={handleViewOrderDetails}
                  variant='outline'
                  className='flex items-center gap-2'
                >
                  Track Order
                  <ArrowRight className='w-4 h-4' />
                </Button>
              </>
            )}
            <Button variant='outline' onClick={handleContinueShopping}>
              Continue Shopping
            </Button>
          </div>

          {status === 'pending' && (
            <div className='mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg dark:bg-yellow-900/20 dark:border-yellow-800'>
              <div className='flex items-center gap-2 text-yellow-800 dark:text-yellow-400'>
                <Loader2 className='w-4 h-4 animate-spin' />
                <span className='text-sm font-medium'>
                  Payment is being processed. You will receive a confirmation
                  email once completed.
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
