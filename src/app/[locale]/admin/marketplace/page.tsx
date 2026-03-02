import { AdminMarketplaceClient } from '@/components/features/admin/components/admin-marketplace-client';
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
        ? 'Marketplace Analytics - Admin'
        : 'Marketplace Analytics - Admin',
    description:
      locale === 'fr'
        ? 'Consultez les analytics du marketplace et les performances des produits'
        : 'View marketplace analytics and product performance metrics',
    url: '/admin/marketplace',
    locale,
    section: 'Admin',
  });
}

export default async function MarketplacePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return <AdminMarketplaceClient locale={locale} />;
}
