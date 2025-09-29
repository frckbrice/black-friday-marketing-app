'use client';

import { Button } from '@/components/ui/Button';
import { useAuth } from '@/lib/contexts/AuthContext';
import { AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useOrder } from '../api/queries';
import OrderConfirmationPage from './OrderConfirmationPage';

export interface OrderSuccessClientProps {
  searchParams?: {
    status?: string;
    orderId?: string;
    transactionId?: string;
  };
}

export default function OrderSuccessClient({
  searchParams: initialSearchParams,
}: OrderSuccessClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const [paymentStatus, setPaymentStatus] = useState<
    'checking' | 'success' | 'failed' | 'pending'
  >('checking');
  const [orderId, setOrderId] = useState<string | null>(null);

  // Fetch order data using the API
  const {
    data: orderData,
    isLoading: orderLoading,
    error: orderError,
  } = useOrder(orderId || '');

  useEffect(() => {
    // Clear checkout data after successful order
    sessionStorage.removeItem('checkoutItems');
    // Clear cart
    localStorage.removeItem('cart');

    // Check payment status from URL parameters
    const status = searchParams.get('status') || initialSearchParams?.status;
    const urlOrderId =
      searchParams.get('orderId') || initialSearchParams?.orderId;
    const transactionId =
      searchParams.get('transactionId') || initialSearchParams?.transactionId;

    if (status === 'success') {
      setPaymentStatus('success');
      toast.success('Payment successful! Your order has been confirmed.');
    } else if (status === 'failed') {
      setPaymentStatus('failed');
      toast.error('Payment failed. Please try again.');
    } else if (status === 'cancelled') {
      setPaymentStatus('failed');
      toast.warning('Payment was cancelled.');
    } else {
      // If no status in URL, assume pending
      setPaymentStatus('pending');
    }

    // Set order ID for API fetch
    if (urlOrderId) {
      setOrderId(urlOrderId);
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

  if (paymentStatus === 'checking' || (orderId && orderLoading)) {
    return (
      <div className='min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center'>
        <div className='text-center'>
          <Loader2 className='w-8 h-8 animate-spin mx-auto mb-4 text-orange-600' />
          <p className='text-gray-600 dark:text-gray-300'>
            {paymentStatus === 'checking'
              ? 'Checking payment status...'
              : 'Loading order details...'}
          </p>
        </div>
      </div>
    );
  }

  if (paymentStatus === 'failed' || orderError) {
    return (
      <div className='min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center'>
        <div className='max-w-md mx-auto text-center p-6'>
          <AlertCircle className='w-16 h-16 text-red-500 mx-auto mb-4' />
          <h1 className='text-2xl font-bold text-gray-900 dark:text-white mb-2'>
            {paymentStatus === 'failed' ? 'Payment Failed' : 'Order Not Found'}
          </h1>
          <p className='text-gray-600 dark:text-gray-300 mb-6'>
            {paymentStatus === 'failed'
              ? 'Your payment could not be processed. Please try again or contact support.'
              : 'We could not find the order details. Please check your order ID or contact support.'}
          </p>
          <div className='space-y-3'>
            {paymentStatus === 'failed' && (
              <Button
                onClick={handleRetryPayment}
                className='w-full bg-orange-600 hover:bg-orange-700'
              >
                Try Again
              </Button>
            )}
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
      {paymentStatus === 'success' && (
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

      <OrderConfirmationPage order={orderData || undefined} />

      {paymentStatus === 'success' && (
        <div className='max-w-4xl mx-auto px-4 py-6'>
          <div className='flex gap-4 justify-center'>
            <Button
              onClick={handleViewOrders}
              className='bg-orange-600 hover:bg-orange-700'
            >
              View My Orders
            </Button>
            <Button variant='outline' onClick={handleContinueShopping}>
              Continue Shopping
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
