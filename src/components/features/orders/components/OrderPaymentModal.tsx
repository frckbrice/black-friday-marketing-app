'use client';

import { Badge } from '@/components/ui/badge';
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
// Remove unused payment hooks - we'll use the existing NOKASH system
import { useAuth } from '@/lib/contexts/AuthContext';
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
import React, { useEffect, useState } from 'react';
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
  const { t } = useTranslation();
  const { user } = useAuth();
  const router = useRouter();
  const createOrderMutation = useCreateOrder();

  const [selectedPaymentMethod, setSelectedPaymentMethod] =
    useState<PaymentMethod>('MTN_MOMO');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<
    'idle' | 'processing' | 'success' | 'failed'
  >('idle');
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [transactionId, setTransactionId] = useState<string | null>(null);
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);

  // Payment processing state
  const [paymentTransactionId, setPaymentTransactionId] = useState<
    string | null
  >(null);

  // Initialize phone number from user profile if available
  useEffect(() => {
    if (user?.phoneNumber) {
      setPhoneNumber(user.phoneNumber);
    }
  }, [user]);

  // Monitor payment status changes - will be handled by NOKASH webhook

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
        setTransactionId(paymentData.transactionId);

        // Show success message and close modal
        toast.success(t('payment.initiated'));
        setPaymentStatus('success');

        // Close modal after a short delay
        setTimeout(() => {
          onClose();
          router.push('/orders');
        }, 2000);
      } else {
        throw new Error(paymentData.error || 'Payment initiation failed');
      }
    } catch (error) {
      console.error('Payment failed:', error);
      setPaymentStatus('failed');
      setPaymentError(
        error instanceof Error ? error.message : 'Payment failed'
      );
      toast.error(t('payment.failed'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClose = () => {
    if (paymentStatus === 'processing') {
      toast.warning(t('payment.processingWarning'));
      return;
    }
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
      <DialogContent className='max-w-2xl max-h-[90vh] overflow-y-auto'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2'>
            <CreditCard className='w-5 h-5' />
            {t('payment.orderPayment')}
          </DialogTitle>
        </DialogHeader>

        <div className='space-y-6'>
          {/* Order Summary */}
          <Card>
            <CardHeader>
              <CardTitle className='flex items-center gap-2'>
                <Package className='w-5 h-5' />
                {t('payment.orderSummary')}
              </CardTitle>
            </CardHeader>
            <CardContent className='space-y-4'>
              {/* Shop Info */}
              <div className='flex items-center gap-2'>
                <Badge variant='outline'>{orderData.shopName}</Badge>
              </div>

              {/* Items */}
              <div className='space-y-2'>
                {orderData.items.map((item, index) => (
                  <div
                    key={index}
                    className='flex items-center gap-3 p-2 bg-gray-50 rounded-lg'
                  >
                    <img
                      src={item.productImage}
                      alt={item.productName}
                      className='w-12 h-12 object-cover rounded'
                    />
                    <div className='flex-1'>
                      <p className='font-medium text-sm'>{item.productName}</p>
                      <p className='text-gray-500 text-xs'>
                        {t('payment.quantity')}: {item.quantity}
                        {item.size && ` • ${t('payment.size')}: ${item.size}`}
                      </p>
                    </div>
                    <p className='font-semibold text-sm'>
                      {(item.price * item.quantity).toLocaleString()} XAF
                    </p>
                  </div>
                ))}
              </div>

              <hr className='border-gray-200' />

              {/* Delivery Info */}
              <div className='space-y-2'>
                <div className='flex items-center gap-2'>
                  <Truck className='w-4 h-4 text-gray-500' />
                  <span className='text-sm font-medium'>
                    {orderData.deliveryMethod.name}
                  </span>
                  <span className='text-sm text-gray-500'>
                    {orderData.deliveryMethod.price === 0
                      ? t('payment.free')
                      : `${orderData.deliveryMethod.price.toLocaleString()} XAF`}
                  </span>
                </div>

                {orderData.deliveryAddress && (
                  <div className='flex items-start gap-2'>
                    <MapPin className='w-4 h-4 text-gray-500 mt-0.5' />
                    <div className='text-sm'>
                      <p className='font-medium'>
                        {orderData.deliveryAddress.fullName}
                      </p>
                      <p className='text-gray-500'>
                        {orderData.deliveryAddress.street},{' '}
                        {orderData.deliveryAddress.city}
                      </p>
                      <p className='text-gray-500'>
                        {orderData.deliveryAddress.state}{' '}
                        {orderData.deliveryAddress.postalCode}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <hr className='border-gray-200' />

              {/* Price Breakdown */}
              <div className='space-y-2'>
                <div className='flex justify-between text-sm'>
                  <span>{t('payment.subtotal')}</span>
                  <span>{orderData.subtotal.toLocaleString()} XAF</span>
                </div>
                <div className='flex justify-between text-sm'>
                  <span>{t('payment.delivery')}</span>
                  <span>
                    {orderData.deliveryFee === 0
                      ? t('payment.free')
                      : `${orderData.deliveryFee.toLocaleString()} XAF`}
                  </span>
                </div>
                <div className='flex justify-between text-sm'>
                  <span>{t('payment.tax')}</span>
                  <span>{orderData.tax.toLocaleString()} XAF</span>
                </div>
                <hr className='border-gray-200' />
                <div className='flex justify-between font-semibold'>
                  <span>{t('payment.total')}</span>
                  <span>{orderData.total.toLocaleString()} XAF</span>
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
                <div key={method.id} className='flex items-center space-x-3'>
                  <input
                    type='radio'
                    id={method.id}
                    name='paymentMethod'
                    value={method.id}
                    checked={selectedPaymentMethod === method.id}
                    onChange={e =>
                      setSelectedPaymentMethod(e.target.value as PaymentMethod)
                    }
                    className='w-4 h-4 text-orange-600'
                  />
                  <Label
                    htmlFor={method.id}
                    className='flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50 flex-1'
                  >
                    {method.icon}
                    <div className='flex-1'>
                      <p className='font-medium'>{method.name}</p>
                      <p className='text-sm text-gray-500'>
                        {method.description}
                      </p>
                    </div>
                  </Label>
                </div>
              ))}
            </div>
          </div>

          {/* Phone Number Input */}
          <div className='space-y-2'>
            <Label htmlFor='phone'>{t('payment.phoneNumber')}</Label>
            <Input
              id='phone'
              type='tel'
              value={phoneNumber}
              onChange={e => setPhoneNumber(e.target.value)}
              placeholder={t('payment.phonePlaceholder')}
              className='w-full'
            />
          </div>

          {/* Payment Status */}
          {paymentStatus === 'processing' && (
            <div className='flex items-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg'>
              <Loader2 className='w-4 h-4 animate-spin text-blue-600' />
              <span className='text-blue-800'>{t('payment.processing')}</span>
            </div>
          )}

          {paymentStatus === 'failed' && paymentError && (
            <div className='flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg'>
              <AlertCircle className='w-4 h-4 text-red-600' />
              <span className='text-red-800'>{paymentError}</span>
            </div>
          )}

          {/* Payment Status Messages */}
          {paymentStatus === 'success' && (
            <div className='text-center space-y-4'>
              <div className='p-4 bg-green-50 border border-green-200 rounded-lg'>
                <h3 className='font-semibold text-green-900 mb-2'>
                  {t('payment.initiated')}
                </h3>
                <p className='text-sm text-green-700'>
                  {t('payment.checkPhone')}
                </p>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className='flex gap-3'>
            <Button
              variant='outline'
              onClick={handleClose}
              disabled={isProcessing}
              className='flex-1'
            >
              {t('common.cancel')}
            </Button>
            <Button
              onClick={handlePayment}
              disabled={isProcessing || !phoneNumber.trim()}
              className='flex-1 bg-orange-600 hover:bg-orange-700'
            >
              {isProcessing ? (
                <div className='flex items-center gap-2'>
                  <Loader2 className='w-4 h-4 animate-spin' />
                  {t('payment.processing')}
                </div>
              ) : (
                t('payment.payNow')
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default OrderPaymentModal;
