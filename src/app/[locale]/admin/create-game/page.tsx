import { AdminCreateGameClient } from '@/components/features/admin/components/admin-create-game-client';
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
        ? 'Créer un Jeu - Admin'
        : 'Create Game - Admin',
    description:
      locale === 'fr'
        ? 'Créez un nouveau jeu sur la plateforme depuis le tableau de bord administrateur'
        : 'Create a new game on the platform from the admin dashboard',
    url: '/admin/create-game',
    locale,
    section: 'Admin',
  });
}

export default async function CreateGame({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return <AdminCreateGameClient locale={locale} />;
}
