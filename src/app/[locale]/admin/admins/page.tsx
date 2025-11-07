import { AdminAdminsPageClient } from '@/components/features/admin/components/admin-admins-client-wrapper';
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
        ? 'Gestion des Admins - Admin'
        : 'Admin Management - Admin',
    description:
      locale === 'fr'
        ? 'Gérez les administrateurs de la plateforme et leurs permissions'
        : 'Manage platform administrators and their permissions',
    url: '/admin/admins',
    locale,
    section: 'Admin',
  });
}

export default async function AdminsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return <AdminAdminsPageClient />;
}
