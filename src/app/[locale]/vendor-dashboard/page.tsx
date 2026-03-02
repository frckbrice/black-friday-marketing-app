import { VendorDashboardClient } from '@/components/features/vendor/components/vendor-dashboard-client';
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
        ? 'Tableau de Bord Vendeur - Gestion de vos Produits'
        : 'Vendor Dashboard - Manage Your Products',
    description:
      locale === 'fr'
        ? 'Gérez vos jeux, produits et analyses depuis votre tableau de bord vendeur'
        : 'Manage your games, products and analytics from your vendor dashboard',
    url: '/vendor-dashboard',
    locale,
    section: 'Vendor',
  });
}

export default async function VendorDashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return <VendorDashboardClient locale={locale} />;
}
