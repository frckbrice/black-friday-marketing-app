import { AdminNotificationsPageClient } from '@/components/features/admin/components/admin-notifications-client-wrapper';
import { generateMetadata as generateSEOMetadata } from '@/lib/seo/metadata';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return generateSEOMetadata({
    title: locale === 'fr' ? 'Notifications - Admin' : 'Notifications - Admin',
    description:
      locale === 'fr'
        ? 'Gérez les notifications de la plateforme'
        : 'Manage platform notifications',
    url: '/admin/notifications',
    locale,
    section: 'Admin',
  });
}

export default async function NotificationsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return <AdminNotificationsPageClient />;
}
