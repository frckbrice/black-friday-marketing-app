'use client';

import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useCart } from '@/contexts/CartContext';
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
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { CartItem } from '../api/types';
import CheckoutPage from './CheckoutPage';

const CartPage: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { state, updateQuantity, removeItem, clearCart } = useCart();
  const { items, itemCount, totalAmount } = state;
  const router = useRouter();
  const [showCheckout, setShowCheckout] = useState(false);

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
      router.push('/auth/login');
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
    router.push('/orders');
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
    <div className='min-h-screen bg-gray-50 dark:bg-gray-900 pt-20'>
      <div className='max-w-6xl mx-auto px-4 py-8'>
        {/* Header */}
        <div className='flex items-center justify-between mb-8'>
          <div className='flex items-center space-x-4'>
            <Button
              variant='ghost'
              onClick={() => router.back()}
              className='flex items-center space-x-2'
            >
              <ArrowLeft className='w-4 h-4' />
              <span>{t('common.back')}</span>
            </Button>
            <h1 className='text-3xl font-bold text-gray-900 dark:text-white'>
              {t('cart.title')}
            </h1>
          </div>
          {items.length > 0 && (
            <Button
              variant='outline'
              onClick={clearCart}
              className='text-red-600 hover:text-red-700 hover:bg-red-50'
            >
              <Trash2 className='w-4 h-4 mr-2' />
              {t('cart.clearCart')}
            </Button>
          )}
        </div>

        {items.length === 0 ? (
          /* Empty Cart */
          <div className='text-center py-16'>
            <ShoppingCart className='w-24 h-24 text-gray-400 mx-auto mb-6' />
            <h2 className='text-2xl font-semibold text-gray-900 dark:text-white mb-4'>
              {t('cart.emptyCart')}
            </h2>
            <p className='text-gray-600 dark:text-gray-400 mb-8'>
              {t('cart.emptyCartDescription')}
            </p>
            <Button
              onClick={() => router.push('/marketplace')}
              className='bg-orange-600 hover:bg-orange-700'
            >
              {t('cart.startShopping')}
            </Button>
          </div>
        ) : (
          <div className='grid grid-cols-1 lg:grid-cols-3 gap-8'>
            {/* Cart Items */}
            <div className='lg:col-span-2 space-y-6'>
              {Object.entries(itemsByShop).map(([shopId, shopData]) => (
                <Card key={shopId} className='overflow-hidden'>
                  <CardHeader className='bg-gray-50 dark:bg-gray-800'>
                    <CardTitle className='flex items-center space-x-2'>
                      <Truck className='w-5 h-5 text-orange-600' />
                      <span>{shopData.shopName}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className='p-0'>
                    <div className='divide-y divide-gray-200 dark:divide-gray-700'>
                      {shopData.items.map(item => (
                        <div
                          key={item.id}
                          className='p-6 flex items-center space-x-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors'
                        >
                          {/* Product Image */}
                          <div className='flex-shrink-0'>
                            <Image
                              src={item.productImage}
                              alt={item.productName}
                              width={80}
                              height={80}
                              className='w-20 h-20 object-cover rounded-lg'
                            />
                          </div>

                          {/* Product Details */}
                          <div className='flex-1 min-w-0'>
                            <h3 className='text-lg font-semibold text-gray-900 dark:text-white truncate'>
                              {item.productName}
                            </h3>
                            {item.size && (
                              <p className='text-sm text-gray-500 dark:text-gray-400'>
                                {t('cart.size')}: {item.size}
                              </p>
                            )}
                            <p className='text-lg font-bold text-orange-600'>
                              {formatCurrency(item.price * item.quantity)}
                            </p>
                          </div>

                          {/* Quantity Controls */}
                          <div className='flex items-center space-x-3'>
                            <Button
                              variant='outline'
                              size='sm'
                              onClick={() =>
                                handleQuantityChange(item.id, item.quantity - 1)
                              }
                              className='w-8 h-8 p-0'
                            >
                              <Minus className='w-4 h-4' />
                            </Button>
                            <Input
                              type='number'
                              value={item.quantity}
                              onChange={e => {
                                const newQuantity =
                                  parseInt(e.target.value) || 1;
                                handleQuantityChange(item.id, newQuantity);
                              }}
                              className='w-16 text-center'
                              min='1'
                            />
                            <Button
                              variant='outline'
                              size='sm'
                              onClick={() =>
                                handleQuantityChange(item.id, item.quantity + 1)
                              }
                              className='w-8 h-8 p-0'
                            >
                              <Plus className='w-4 h-4' />
                            </Button>
                          </div>

                          {/* Remove Button */}
                          <Button
                            variant='ghost'
                            size='sm'
                            onClick={() => removeItem(item.id)}
                            className='text-red-600 hover:text-red-700 hover:bg-red-50'
                          >
                            <Trash2 className='w-4 h-4' />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Order Summary */}
            <div className='lg:col-span-1'>
              <Card className='sticky top-24'>
                <CardHeader>
                  <CardTitle>{t('cart.orderSummary')}</CardTitle>
                </CardHeader>
                <CardContent className='space-y-4'>
                  <div className='flex justify-between text-sm'>
                    <span>
                      {t('cart.items')} ({itemCount})
                    </span>
                    <span>{formatCurrency(totalAmount)}</span>
                  </div>
                  <div className='flex justify-between text-sm'>
                    <span>{t('cart.delivery')}</span>
                    <span className='text-green-600'>{t('cart.free')}</span>
                  </div>
                  <div className='flex justify-between text-sm'>
                    <span>{t('cart.tax')}</span>
                    <span>{formatCurrency(totalAmount * 0.1)}</span>
                  </div>
                  <hr className='border-gray-200 dark:border-gray-700' />
                  <div className='flex justify-between text-lg font-bold'>
                    <span>{t('cart.total')}</span>
                    <span>{formatCurrency(totalAmount * 1.1)}</span>
                  </div>
                  <Button
                    onClick={handleProceedToCheckout}
                    className='w-full bg-orange-600 hover:bg-orange-700'
                    size='lg'
                  >
                    {t('cart.proceedToCheckout')}
                  </Button>
                  <Link href='/marketplace'>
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
