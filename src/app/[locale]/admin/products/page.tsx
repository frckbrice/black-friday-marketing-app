import { AdminProductsClientWrapper } from '@/components/features/admin/components/admin-products-client-wrapper';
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
        ? 'Gestion des Produits - Admin'
        : 'Products Management - Admin',
    description:
      locale === 'fr'
        ? 'Gérez les produits de la plateforme'
        : 'Manage platform products',
    url: '/admin/products',
    locale,
    section: 'Admin',
  });
}

export default async function ProductsManagementPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ shopId?: string }>;
}) {
  const { locale } = await params;
  const resolvedSearchParams = await searchParams;

  return <AdminProductsClientWrapper shopId={resolvedSearchParams.shopId} />;
}
