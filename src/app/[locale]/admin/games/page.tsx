import { AdminGamesClient } from '@/components/features/admin/components/admin-games-client';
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
        ? 'Gestion des Jeux - Admin'
        : 'Games Management - Admin',
    description:
      locale === 'fr'
        ? 'Gérez tous les jeux créés sur la plateforme depuis le tableau de bord administrateur'
        : 'Manage all games created on the platform from the admin dashboard',
    url: '/admin/games',
    locale,
    section: 'Admin',
  });
}

export default async function GamesManagementPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return <AdminGamesClient locale={locale} />;
}
