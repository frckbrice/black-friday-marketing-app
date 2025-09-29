import { CheckoutPageClient } from '@/components/features/orders/components/checkout-page-client';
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
        ? 'Commande - Finaliser votre Achat'
        : 'Checkout - Complete Your Purchase',
    description:
      locale === 'fr'
        ? 'Finalisez votre commande et procédez au paiement sécurisé'
        : 'Complete your order and proceed to secure payment',
    url: '/checkout',
    locale,
    section: 'Shopping',
  });
}

export default async function Checkout({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return <CheckoutPageClient locale={locale} />;
}
