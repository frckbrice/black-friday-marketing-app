import { VendorGamesClient } from '@/components/features/vendor/components/vendor-games-client';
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
        ? 'Mes Jeux - Tableau de Bord Vendeur'
        : 'My Games - Vendor Dashboard',
    description:
      locale === 'fr'
        ? 'Gérez vos jeux créés et leurs performances depuis votre tableau de bord vendeur'
        : 'Manage your created games and their performance from your vendor dashboard',
    url: '/vendor-dashboard/games',
    locale,
    section: 'Vendor',
  });
}

export default async function VendorGamesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return <VendorGamesClient locale={locale} />;
}
