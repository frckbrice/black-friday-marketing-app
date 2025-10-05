import { CartPageLayout } from '@/components/features/cart/components/CartPageLayout';
import CartPage from '@/components/features/orders/components/CartPage';
import { Metadata } from 'next';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: 'Shopping Cart | BlackFriday Marketing App',
  description: 'Review your cart items and proceed to checkout',
};

export default function CartPageRoute({
  params: _params,
}: {
  params: Promise<{ locale: string }>;
}) {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <CartPageLayout>
        <CartPage />
      </CartPageLayout>
    </Suspense>
  );
}
