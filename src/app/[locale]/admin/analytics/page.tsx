import { AdminAnalyticsClient } from '@/components/features/admin/components/admin-analytics-client';
import { generateMetadata as generateSEOMetadata } from '@/lib/seo/metadata';

// Force dynamic rendering to avoid SSR issues with client-only components
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return generateSEOMetadata({
    title:
      locale === 'fr'
        ? 'Analytics - Tableau de Bord Admin'
        : 'Analytics - Admin Dashboard',
    description:
      locale === 'fr'
        ? 'Consultez les analytics détaillées de la plateforme et les métriques de performance'
        : 'View detailed platform analytics and performance metrics',
    url: '/admin/analytics',
    locale,
    section: 'Admin',
  });
}

export default async function AnalyticsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return <AdminAnalyticsClient locale={locale} />;
}
