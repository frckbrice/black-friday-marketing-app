import { AdminUsersClient } from '@/components/features/admin/components/admin-users-client';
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
        ? 'Gestion des Utilisateurs - Admin'
        : 'Users Management - Admin',
    description:
      locale === 'fr'
        ? 'Gérez les utilisateurs, leurs rôles et permissions depuis le tableau de bord administrateur'
        : 'Manage users, their roles and permissions from the admin dashboard',
    url: '/admin/users',
    locale,
    section: 'Admin',
  });
}

export default async function UsersManagementPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return <AdminUsersClient locale={locale} />;
}
