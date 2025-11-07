import { AdminRolesClientWrapper } from '@/components/features/admin/components/admin-roles-client-wrapper';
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
        ? 'Gestion des Rôles - Admin'
        : 'Roles Management - Admin',
    description:
      locale === 'fr'
        ? 'Gérez les rôles et permissions de la plateforme'
        : 'Manage platform roles and permissions',
    url: '/admin/roles',
    locale,
    section: 'Admin',
  });
}

export default async function RolesPageLayout({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return <AdminRolesClientWrapper />;
}
