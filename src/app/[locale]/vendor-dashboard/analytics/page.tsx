import { VendorAnalyticsClient } from '@/components/features/vendor/components/vendor-analytics-client';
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
        ? 'Analyses Vendeur - Performances'
        : 'Vendor Analytics - Performance',
    description:
      locale === 'fr'
        ? 'Consultez vos analyses de performance et statistiques de vente'
        : 'View your performance analytics and sales statistics',
    url: '/vendor-dashboard/analytics',
    locale,
    section: 'Vendor',
  });
}

export default async function VendorAnalyticsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return <VendorAnalyticsClient locale={locale} />;
}
