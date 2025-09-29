import { VendorCreateGameClient } from '@/components/features/vendor/components/vendor-create-game-client';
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
        ? 'Créer un Jeu - Tableau de Bord Vendeur'
        : 'Create Game - Vendor Dashboard',
    description:
      locale === 'fr'
        ? 'Créez un nouveau jeu pour votre boutique depuis votre tableau de bord vendeur'
        : 'Create a new game for your shop from your vendor dashboard',
    url: '/vendor-dashboard/create-game',
    locale,
    section: 'Vendor',
  });
}

export default async function VendorCreateGamePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return <VendorCreateGameClient locale={locale} />;
}
