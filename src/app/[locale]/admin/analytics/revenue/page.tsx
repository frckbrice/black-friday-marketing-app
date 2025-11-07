import { AdminAnalyticsRevenueClientWrapper } from '@/components/features/admin/components/admin-analytics-revenue-client-wrapper';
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
        ? 'Analytique des Revenus - Admin'
        : 'Revenue Analytics - Admin',
    description:
      locale === 'fr'
        ? 'Analysez les revenus et les performances financières de la plateforme'
        : 'Analyze revenue and financial performance of the platform',
    url: '/admin/analytics/revenue',
    locale,
    section: 'Admin',
  });
}

export default async function AnalyticsRevenuePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return <AdminAnalyticsRevenueClientWrapper />;
}
