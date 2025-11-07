import { CartPageLayout } from '@/components/features/cart/components/CartPageLayout';
import CartPage from '@/components/features/orders/components/CartPage';
import { getPageMetadata } from '@/lib/seo/metadata-translations';
import { generateMetadata as generateSEOMetadata } from '@/lib/seo/metadata';
import { Metadata } from 'next';
import { Suspense } from 'react';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const pageMeta = getPageMetadata('cart', locale as 'en' | 'fr');
  return generateSEOMetadata({
    ...pageMeta,
    locale: locale as 'en' | 'fr',
  });
}

export default function CartPageRoute({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  // Acknowledge params but don't use them
  void params;
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <CartPageLayout>
        <CartPage />
      </CartPageLayout>
    </Suspense>
  );
}
