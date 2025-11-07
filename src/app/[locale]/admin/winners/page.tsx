import { AdminWinnersClientWrapper } from '@/components/features/admin/components/admin-winners-client-wrapper';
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
        ? 'Gestion des Gagnants - Admin'
        : 'Winners Management - Admin',
    description:
      locale === 'fr'
        ? 'Gérez les gagnants des jeux et validez les prix remportés'
        : 'Manage game winners and validate won prizes',
    url: '/admin/winners',
    locale,
    section: 'Admin',
  });
}

export default async function WinnersPageLayout({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return <AdminWinnersClientWrapper locale={locale} />;
}
