'use client';

import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useCart } from '@/contexts/CartContext';
import { COMMERCE_CONFIG, calculateTax } from '@/lib/constants/index';
import { useAuth } from '@/lib/contexts/AuthContext';
import { formatCurrency } from '@/lib/utils/index';
import {
  ArrowLeft,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
  Truck,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { CartItem } from '../api/types';
import CheckoutPage from './CheckoutPage';

const CartPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { state, updateQuantity, removeItem, clearCart } = useCart();
  const { items, itemCount, totalAmount } = state;
  const router = useRouter();
  const pathname = usePathname();
  const [showCheckout, setShowCheckout] = useState(false);

  // Extract locale from pathname
  const locale = i18n.language || 'en';

  // Group items by shop
  const itemsByShop = items.reduce(
    (
      acc: Record<
        string,
        { shopName: string; items: typeof items; subtotal: number }
      >,
      item: CartItem
    ) => {
      const shopId = item.shopId;
      if (!acc[shopId]) {
        acc[shopId] = {
          shopName: item.shopName,
          items: [],
          subtotal: 0,
        };
      }
      acc[shopId].items.push(item);
      acc[shopId].subtotal += item.price * item.quantity;
      return acc;
    },
    {} as Record<
      string,
      { shopName: string; items: typeof items; subtotal: number }
    >
  );

  const handleQuantityChange = (id: string, newQuantity: number) => {
    if (newQuantity < 1) {
      removeItem(id);
    } else {
      updateQuantity(id, newQuantity);
    }
  };

  const handleProceedToCheckout = () => {
    if (!user) {
      toast.error(t('auth.pleaseLogin'));
      router.push(`/${locale}/auth/login`);
      return;
    }

    if (items.length === 0) {
      toast.error(t('cart.emptyCart'));
      return;
    }

    // For now, we'll process the first shop's items
    // In a real implementation, you might want to handle multiple shops differently
    const firstShop = Object.keys(itemsByShop)[0];
    const shopItems = itemsByShop[firstShop];

    setShowCheckout(true);
  };

  const handleCheckoutComplete = () => {
    setShowCheckout(false);
    clearCart();
    toast.success(t('cart.orderPlaced'));
    router.push(`/${locale}/orders`);
  };

  if (showCheckout && items.length > 0) {
    const firstShop = Object.keys(itemsByShop)[0];
    const shopItems = itemsByShop[firstShop];

    return (
      <CheckoutPage
        items={shopItems.items.map(item => ({
          productId: item.productId,
          productName: item.productName,
          productImage: item.productImage,
          quantity: item.quantity,
          price: item.price,
          size: item.size,
        }))}
        shopId={firstShop}
        shopName={shopItems.shopName}
        onBack={() => setShowCheckout(false)}
      />
    );
  }

  return (
    <div className='bg-gray-50 dark:bg-gray-900'>
      <div className='max-w-6xl mx-auto px-3 sm:px-4 py-3 sm:py-4 lg:py-6'>
        {/* Header */}
        <div className='flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0 mb-4 sm:mb-6'>
          <div className='flex items-center space-x-2 sm:space-x-4'>
            <Button
              variant='ghost'
              onClick={() => router.back()}
              className='flex items-center space-x-1 sm:space-x-2 p-2'
            >
              <ArrowLeft className='w-4 h-4' />
              <span className='text-sm sm:text-base'>{t('common.back')}</span>
            </Button>
            <h1 className='text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white'>
              {t('cart.title')}
            </h1>
          </div>
          {items.length > 0 && (
            <Button
              variant='outline'
              size='sm'
              onClick={clearCart}
              className='text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950 text-xs sm:text-sm'
            >
              <Trash2 className='w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2' />
              <span className='hidden sm:inline'>{t('cart.clearCart')}</span>
              <span className='sm:hidden'>Clear</span>
            </Button>
          )}
        </div>

        {items.length === 0 ? (
          /* Empty Cart */
          <div className='text-center py-8 sm:py-12'>
            <ShoppingCart className='w-16 h-16 sm:w-20 sm:h-20 text-gray-400 mx-auto mb-4 sm:mb-6' />
            <h2 className='text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white mb-2 sm:mb-4'>
              {t('cart.emptyCart')}
            </h2>
            <p className='text-sm sm:text-base text-gray-600 dark:text-gray-400 mb-6 sm:mb-8'>
              {t('cart.emptyCartDescription')}
            </p>
            <Button
              onClick={() => router.push(`/${locale}/shops`)}
              className='bg-orange-600 hover:bg-orange-700'
            >
              {t('cart.startShopping')}
            </Button>
          </div>
        ) : (
          <div className='grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6'>
            {/* Cart Items */}
            <div className='lg:col-span-2 space-y-3 sm:space-y-4'>
              {Object.entries(itemsByShop).map(([shopId, shopData]) => (
                <Card key={shopId} className='overflow-hidden'>
                  <CardHeader className='bg-gray-50 dark:bg-gray-800 py-3 px-4'>
                    <CardTitle className='flex items-center space-x-2 text-base sm:text-lg'>
                      <Truck className='w-4 h-4 sm:w-5 sm:h-5 text-orange-600' />
                      <span>{shopData.shopName}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className='p-0'>
                    <div className='divide-y divide-gray-200 dark:divide-gray-700'>
                      {shopData.items.map(item => (
                        <div
                          key={item.id}
                          className='p-3 sm:p-4 flex items-start gap-3 sm:gap-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors'
                        >
                          {/* Product Image - Responsive sizing */}
                          <div className='flex-shrink-0'>
                            <Image
                              src={item.productImage}
                              alt={item.productName}
                              width={128}
                              height={128}
                              className='w-20 h-20 sm:w-24 sm:h-24 lg:w-32 lg:h-32 object-cover rounded-lg'
                            />
                          </div>

                          {/* Product Details and Controls - Vertical layout on mobile, horizontal on desktop */}
                          <div className='flex-1 flex flex-col justify-between min-w-0'>
                            {/* Top section: Product info */}
                            <div className='mb-2 sm:mb-3'>
                              <h3 className='text-sm sm:text-base lg:text-lg font-semibold text-gray-900 dark:text-white line-clamp-2 mb-1'>
                                {item.productName}
                              </h3>
                              {item.size && (
                                <p className='text-xs sm:text-sm text-gray-500 dark:text-gray-400'>
                                  {t('cart.size')}: {item.size}
                                </p>
                              )}
                            </div>

                            {/* Bottom section: Price, quantity, and remove */}
                            <div className='flex items-center justify-between gap-2'>
                              <p className='text-base sm:text-lg font-bold text-orange-600'>
                                {formatCurrency(item.price * item.quantity)}
                              </p>

                              {/* Quantity Controls */}
                              <div className='flex items-center gap-2'>
                                <div className='flex items-center space-x-1.5 sm:space-x-2'>
                                  <Button
                                    variant='outline'
                                    size='sm'
                                    onClick={() =>
                                      handleQuantityChange(
                                        item.id,
                                        item.quantity - 1
                                      )
                                    }
                                    className='w-7 h-7 sm:w-8 sm:h-8 p-0'
                                  >
                                    <Minus className='w-3 h-3 sm:w-4 sm:h-4' />
                                  </Button>
                                  <span className='w-8 sm:w-10 text-center text-sm sm:text-base font-medium text-gray-900 dark:text-white'>
                                    {item.quantity}
                                  </span>
                                  <Button
                                    variant='outline'
                                    size='sm'
                                    onClick={() =>
                                      handleQuantityChange(
                                        item.id,
                                        item.quantity + 1
                                      )
                                    }
                                    className='w-7 h-7 sm:w-8 sm:h-8 p-0'
                                  >
                                    <Plus className='w-3 h-3 sm:w-4 sm:h-4' />
                                  </Button>
                                </div>

                                {/* Remove Button */}
                                <Button
                                  variant='ghost'
                                  size='sm'
                                  onClick={() => removeItem(item.id)}
                                  className='text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950 p-1.5 sm:p-2'
                                >
                                  <Trash2 className='w-4 h-4' />
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Order Summary */}
            <div className='lg:col-span-1'>
              <Card className='sticky top-20 sm:top-24'>
                <CardHeader className='py-3 sm:py-4 px-4 sm:px-6'>
                  <CardTitle className='text-base sm:text-lg'>
                    {t('cart.orderSummary')}
                  </CardTitle>
                </CardHeader>
                <CardContent className='space-y-3 sm:space-y-4 p-4 sm:p-6'>
                  <div className='flex justify-between text-sm text-gray-700 dark:text-gray-300'>
                    <span>
                      {t('cart.items')} ({itemCount})
                    </span>
                    <span className='font-medium'>
                      {formatCurrency(totalAmount)}
                    </span>
                  </div>
                  <div className='flex justify-between text-sm text-gray-700 dark:text-gray-300'>
                    <span>{t('cart.delivery')}</span>
                    <span className='text-green-600 dark:text-green-500 font-medium'>
                      {t('cart.free')}
                    </span>
                  </div>
                  <div className='flex justify-between text-sm text-gray-700 dark:text-gray-300'>
                    <span>
                      {t('cart.tax')} (
                      {(COMMERCE_CONFIG.tax.rate * 100).toFixed(2)}%)
                    </span>
                    <span className='font-medium'>
                      {formatCurrency(calculateTax(totalAmount))}
                    </span>
                  </div>
                  <hr className='border-gray-200 dark:border-gray-700' />
                  <div className='flex justify-between text-base sm:text-lg font-bold text-gray-900 dark:text-white'>
                    <span>{t('cart.total')}</span>
                    <span>
                      {formatCurrency(totalAmount + calculateTax(totalAmount))}
                    </span>
                  </div>
                  <Button
                    onClick={handleProceedToCheckout}
                    className='w-full bg-orange-600 hover:bg-orange-700 py-3'
                  >
                    {t('cart.proceedToCheckout')}
                  </Button>
                  <Link href={`/${locale}/shops`}>
                    <Button variant='outline' className='w-full'>
                      {t('cart.continueShopping')}
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CartPage;
