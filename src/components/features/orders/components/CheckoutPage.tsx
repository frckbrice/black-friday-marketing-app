import { Button } from '@/components/ui/Button';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { calculateTax, COMMERCE_CONFIG } from '@/lib/constants/index';
import { useAuth } from '@/lib/contexts/AuthContext';
import {
  ArrowLeft,
  Check,
  CreditCard,
  MapPin,
  Plus,
  Truck
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAddresses, useDeliveryMethods } from '../api/queries';
import { CheckoutPageProps } from '../api/types';
import AddressForm from './AddressForm';
import OrderPaymentModal from './OrderPaymentModal';

const CheckoutPage = React.memo<CheckoutPageProps>(
  ({ items, shopId, shopName, onBack }) => {
    const { t } = useTranslation();
    const router = useRouter();
    const { user } = useAuth();

    const [selectedAddress, setSelectedAddress] = useState<string>('');
    const [selectedDeliveryMethod, setSelectedDeliveryMethod] =
      useState<string>('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [showAddressForm, setShowAddressForm] = useState(false);
    const [showPaymentModal, setShowPaymentModal] = useState(false);

    const { data: addresses = [] } = useAddresses(user?.id || '');
    const { data: deliveryMethods = [] } = useDeliveryMethods(shopId);

    const selectedDeliveryMethodData = deliveryMethods.find(
      dm => dm.id === selectedDeliveryMethod
    );
    const selectedAddressData = addresses.find(
      addr => addr.id === selectedAddress
    );

    const subtotal = items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
    const deliveryFee = selectedDeliveryMethodData?.price || 0;
    const tax = calculateTax(subtotal);
    const total = subtotal + deliveryFee + tax;

    // Auto-select default address and first delivery method
    React.useEffect(() => {
      if (addresses.length > 0 && !selectedAddress) {
        const defaultAddress =
          addresses.find(addr => addr.isDefault) || addresses[0];
        setSelectedAddress(defaultAddress.id);
      }
    }, [addresses, selectedAddress]);

    React.useEffect(() => {
      if (deliveryMethods.length > 0 && !selectedDeliveryMethod) {
        setSelectedDeliveryMethod(deliveryMethods[0].id);
      }
    }, [deliveryMethods, selectedDeliveryMethod]);

    const handlePlaceOrder = async () => {
      if (!user?.id) {
        router.push('/auth/login');
        return;
      }

      if (!selectedDeliveryMethod) {
        return;
      }

      // For pickup orders, address is not required
      const needsAddress = selectedDeliveryMethodData?.type !== 'PICKUP';
      if (needsAddress && !selectedAddress) {
        return;
      }

      // Open payment modal instead of directly creating order
      setShowPaymentModal(true);
    };

    return (
      <div className='min-h-screen bg-gray-50 dark:bg-gray-900 pt-16 sm:pt-20'>
        <div className='max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-8'>
          {/* Header */}
          <div className='flex items-center mb-4 sm:mb-6'>
            <Button
              variant='ghost'
              onClick={onBack || (() => router.back())}
              className='text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-800 p-2 mr-2 sm:mr-4'
            >
              <ArrowLeft className='w-5 h-5' />
            </Button>
            <h1 className='text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white'>
              {t('checkout.title')}
            </h1>
          </div>

          {/* Two-column layout: Form on left, Summary on right */}
          <div className='grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6'>
            {/* Left Column: Checkout Form - Accordion-based sections */}
            <div className='bg-white dark:bg-gray-800 rounded-lg shadow-sm overflow-hidden'>
              <Accordion
                type='multiple'
                defaultValue={['address', 'delivery', 'payment']}
                className='w-full'
              >
                {/* Delivery Address Accordion */}
                <AccordionItem value='address' className='border-b border-gray-200 dark:border-gray-700'>
                  <AccordionTrigger className='px-3 sm:px-4 py-3 sm:py-4 hover:no-underline hover:bg-gray-50 dark:hover:bg-gray-700/50 touch-manipulation'>
                    <div className='flex items-center justify-between w-full pr-3 sm:pr-4'>
                      <div className='flex items-center min-w-0'>
                        <MapPin className='w-4 h-4 sm:w-5 sm:h-5 text-orange-500 mr-2 flex-shrink-0' />
                        <span className='text-sm sm:text-base lg:text-lg font-semibold text-gray-900 dark:text-white truncate'>
                          {t('checkout.deliveryAddress')}
                        </span>
                      </div>
                      {selectedAddress && (
                        <Check className='w-4 h-4 text-orange-600 dark:text-orange-400 ml-2 flex-shrink-0' />
                      )}
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className='px-3 sm:px-4 pb-3 sm:pb-4'>
                    <div className='flex justify-end mb-3'>
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() => setShowAddressForm(true)}
                        className='border-orange-600 text-orange-600 hover:bg-orange-600 hover:text-white text-xs h-8'
                      >
                        <Plus className='w-3 h-3 mr-1' />
                        {t('checkout.addAddress')}
                      </Button>
                    </div>

                    {selectedDeliveryMethodData?.type === 'PICKUP' ? (
                      <div className='p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-600 rounded-lg'>
                        <p className='text-blue-600 dark:text-blue-400 font-medium text-sm'>
                          {t('checkout.pickupInfo')}
                        </p>
                        <p className='text-gray-600 dark:text-gray-300 text-xs mt-1'>
                          {t('checkout.pickupDescription')}
                        </p>
                      </div>
                    ) : (
                        <div className='space-y-2 sm:space-y-2.5'>
                          {addresses.map(address => (
                            <div
                              key={address.id}
                              onClick={() => setSelectedAddress(address.id)}
                              className={`p-3 sm:p-3.5 rounded-lg border-2 cursor-pointer transition-all hover:shadow-md active:scale-[0.98] touch-manipulation ${selectedAddress === address.id
                                ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/20'
                                : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50'
                                }`}
                            >
                              <div className='flex items-start justify-between gap-3'>
                                <div className='flex-1 min-w-0'>
                                  <div className='flex items-center gap-2 flex-wrap'>
                                    <p className='text-gray-900 dark:text-white font-medium text-sm sm:text-base'>
                                      {address.fullName}
                                    </p>
                                    {address.isDefault && (
                                      <span className='px-1.5 py-0.5 text-xs bg-orange-600 text-white rounded flex-shrink-0'>
                                        {t('checkout.default')}
                                      </span>
                                    )}
                                    {selectedAddress === address.id && (
                                      <Check className='w-4 h-4 sm:w-5 sm:h-5 text-orange-500 flex-shrink-0' />
                                    )}
                                  </div>
                                  <p className='text-gray-600 dark:text-gray-300 text-xs sm:text-sm mt-1 line-clamp-1'>
                                    {address.streetAddress}, {address.city}
                                  </p>
                                  <p className='text-gray-500 dark:text-gray-400 text-xs sm:text-sm'>
                                    {address.phoneNumber}
                                  </p>
                                </div>
                              </div>
                            </div>
                          ))}

                          {addresses.length === 0 && (
                            <div className='text-center py-6'>
                              <p className='text-gray-500 dark:text-gray-400 mb-3 text-sm'>
                                {t('checkout.noAddresses')}
                              </p>
                              <Button
                                onClick={() => setShowAddressForm(true)}
                              className='bg-orange-600 hover:bg-orange-700 text-sm h-9'
                            >
                              {t('checkout.addFirstAddress')}
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                  </AccordionContent>
                </AccordionItem>

                {/* Delivery Method Accordion */}
                <AccordionItem value='delivery' className='border-b border-gray-200 dark:border-gray-700'>
                  <AccordionTrigger className='px-3 sm:px-4 py-3 sm:py-4 hover:no-underline hover:bg-gray-50 dark:hover:bg-gray-700/50 touch-manipulation'>
                    <div className='flex items-center justify-between w-full pr-3 sm:pr-4'>
                      <div className='flex items-center min-w-0'>
                        <Truck className='w-4 h-4 sm:w-5 sm:h-5 text-orange-500 mr-2 flex-shrink-0' />
                        <span className='text-sm sm:text-base lg:text-lg font-semibold text-gray-900 dark:text-white truncate'>
                          {t('checkout.deliveryMethod')}
                        </span>
                      </div>
                      {selectedDeliveryMethod && (
                        <Check className='w-4 h-4 text-orange-600 dark:text-orange-400 ml-2 flex-shrink-0' />
                      )}
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className='px-3 sm:px-4 pb-3 sm:pb-4'>
                    <div className='space-y-2 sm:space-y-2.5'>
                      {deliveryMethods.map(method => (
                        <div
                          key={method.id}
                          onClick={() => setSelectedDeliveryMethod(method.id)}
                          className={`p-3 sm:p-3.5 rounded-lg border-2 cursor-pointer transition-all hover:shadow-md active:scale-[0.98] touch-manipulation ${selectedDeliveryMethod === method.id
                            ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/20'
                            : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50'
                            }`}
                        >
                          <div className='flex items-start sm:items-center justify-between gap-3'>
                            <div className='flex-1 min-w-0'>
                              <div className='flex items-center gap-2'>
                                <p className='text-gray-900 dark:text-white font-medium text-sm sm:text-base'>
                                  {method.name}
                                </p>
                                {selectedDeliveryMethod === method.id && (
                                  <Check className='w-4 h-4 sm:w-5 sm:h-5 text-orange-500 flex-shrink-0' />
                                )}
                              </div>
                              <p className='text-gray-600 dark:text-gray-300 text-xs sm:text-sm mt-1 line-clamp-2'>
                                {method.description}
                              </p>
                            </div>
                            <div className='text-right flex-shrink-0'>
                              <p className='text-gray-900 dark:text-white font-semibold text-sm sm:text-base whitespace-nowrap'>
                                {method.price === 0
                                  ? t('checkout.free')
                                  : `${method.price.toLocaleString()} ${method.currency}`}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>

              {/* Payment Method Info - Informational Only */}
              <div className='bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mt-4'>
                <div className='flex items-start gap-3'>
                  <CreditCard className='w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5' />
                  <div>
                    <h4 className='font-semibold text-gray-900 dark:text-white mb-1'>
                      {t('checkout.paymentMethod')}
                    </h4>
                    <p className='text-sm text-gray-600 dark:text-gray-400'>
                      You&apos;ll choose your payment method (MTN Mobile Money or Orange Money) in the next step after confirming your order.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Order Summary - Larger and more prominent */}
            <div className='lg:sticky lg:top-20 lg:self-start'>
              <div className='bg-white dark:bg-gray-800 rounded-lg p-4 sm:p-6 shadow-lg border border-gray-200 dark:border-gray-700'>
                <h3 className='text-lg sm:text-xl font-semibold text-gray-900 dark:text-white mb-4'>
                  {t('checkout.orderSummary')}
                </h3>

                {/* Items */}
                <div className='space-y-3 mb-6 max-h-64 overflow-y-auto'>
                  {items.map((item, index) => (
                    <div key={index} className='flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50'>
                      <div className='w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded overflow-hidden flex-shrink-0'>
                        <img
                          src={item.productImage}
                          alt={item.productName}
                          className='w-full h-full object-cover'
                        />
                      </div>
                      <div className='flex-1 min-w-0'>
                        <p className='text-gray-900 dark:text-white text-sm font-medium line-clamp-2'>
                          {item.productName}
                        </p>
                        <div className='flex items-center gap-2 mt-1'>
                          {item.size && (
                            <span className='text-gray-500 dark:text-gray-400 text-xs'>
                              {t('checkout.size')}: {item.size}
                            </span>
                          )}
                          <span className='text-gray-500 dark:text-gray-400 text-xs'>
                            {t('checkout.qty')}: {item.quantity}
                          </span>
                        </div>
                      </div>
                      <p className='text-gray-900 dark:text-white text-sm font-semibold'>
                        {(item.price * item.quantity).toLocaleString()} XAF
                      </p>
                    </div>
                  ))}
                </div>

                {/* Price Breakdown */}
                <div className='space-y-3 mb-6 pt-4 border-t border-gray-200 dark:border-gray-700'>
                  <div className='flex justify-between text-gray-600 dark:text-gray-300'>
                    <span className='text-sm'>{t('checkout.subtotal')}</span>
                    <span className='font-medium'>{subtotal.toLocaleString()} XAF</span>
                  </div>
                  <div className='flex justify-between text-gray-600 dark:text-gray-300'>
                    <span className='text-sm'>{t('checkout.delivery')}</span>
                    <span className='font-medium'>
                      {deliveryFee === 0
                        ? t('checkout.free')
                        : `${deliveryFee.toLocaleString()} XAF`}
                    </span>
                  </div>
                  <div className='flex justify-between text-gray-600 dark:text-gray-300'>
                    <span className='text-sm'>{t('checkout.tax')} ({(COMMERCE_CONFIG.tax.rate * 100).toFixed(2)}%)</span>
                    <span className='font-medium'>{tax.toLocaleString()} XAF</span>
                  </div>
                  <hr className='border-gray-200 dark:border-gray-700' />
                  <div className='flex justify-between text-gray-900 dark:text-white font-bold text-lg sm:text-xl'>
                    <span>{t('checkout.total')}</span>
                    <span className='text-orange-600'>{total.toLocaleString()} XAF</span>
                  </div>
                </div>

                {/* Place Order Button */}
                <Button
                  onClick={handlePlaceOrder}
                  disabled={
                    isProcessing ||
                    !selectedDeliveryMethod ||
                    (selectedDeliveryMethodData?.type !== 'PICKUP' &&
                      !selectedAddress)
                  }
                  className='w-full bg-orange-600 hover:bg-orange-700 disabled:opacity-50 py-6 text-base sm:text-lg font-semibold'
                >
                  {isProcessing ? (
                    <div className='flex items-center'>
                      <div className='animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2'></div>
                      {t('checkout.processing')}
                    </div>
                  ) : (
                    t('checkout.placeOrder')
                  )}
                </Button>

                <p className='text-xs text-gray-500 dark:text-gray-400 text-center mt-3'>
                  {t('checkout.securePayment')}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Order Payment Modal */}
        <OrderPaymentModal
          isOpen={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          orderData={{
            items,
            shopId,
            shopName,
            deliveryMethod: selectedDeliveryMethodData || {
              id: selectedDeliveryMethod,
              name: 'Standard Delivery',
              price: 0,
              currency: 'XAF',
            },
            deliveryAddress: selectedAddressData
              ? {
                  fullName: selectedAddressData.fullName,
                  phone: selectedAddressData.phoneNumber,
                  street: selectedAddressData.streetAddress,
                  city: selectedAddressData.city,
                  state: selectedAddressData.state,
                  postalCode: selectedAddressData.postalCode,
                  country: selectedAddressData.country,
                }
              : undefined,
            subtotal,
            deliveryFee,
            tax,
            total,
          }}
        />

        {/* Address Form Modal */}
        {showAddressForm && (
          <div className='fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4'>
            <div className='bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto'>
              <AddressForm
                onClose={() => setShowAddressForm(false)}
                onSuccess={(newAddress) => {
                  setSelectedAddress(newAddress.id);
                  setShowAddressForm(false);
                }}
              />
            </div>
          </div>
        )}
      </div>
    );
  }
);

CheckoutPage.displayName = 'CheckoutPage';

export default CheckoutPage;
