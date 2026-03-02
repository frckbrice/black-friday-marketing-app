import { AdminAnalyticsUsersClientWrapper } from '@/components/features/admin/components/admin-analytics-users-client-wrapper';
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
        ? 'Analytique des Utilisateurs - Admin'
        : 'Users Analytics - Admin',
    description:
      locale === 'fr'
        ? "Analysez les données utilisateurs et les tendances d'engagement"
        : 'Analyze user data and engagement trends',
    url: '/admin/analytics/users',
    locale,
    section: 'Admin',
  });
}

export default async function AnalyticsUsersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return <AdminAnalyticsUsersClientWrapper />;
}
