import { CartPageClient } from '@/components/features/cart/components/cart-page-client';
import { generateMetadata as generateSEOMetadata } from '@/lib/seo/metadata';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return generateSEOMetadata({
    title:
      locale === 'fr'
        ? 'Panier - Vos Articles'
        : 'Cart - Your Items',
    description:
      locale === 'fr'
        ? 'Consultez et gérez les articles dans votre panier avant de procéder au paiement'
        : 'Review and manage items in your cart before proceeding to checkout',
    url: '/cart',
    locale,
    section: 'Shopping',
  });
}

export default async function Cart({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return <CartPageClient locale={locale} />;
}
