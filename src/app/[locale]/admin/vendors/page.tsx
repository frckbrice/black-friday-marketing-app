import { AdminVendorsClient } from '@/components/features/admin/components/admin-vendors-client';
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
        ? 'Gestion des Vendeurs - Admin'
        : 'Vendors Management - Admin',
    description:
      locale === 'fr'
        ? 'Gérez les vendeurs approuvés, leurs permissions et leurs performances'
        : 'Manage approved vendors, their permissions and performance',
    url: '/admin/vendors',
    locale,
    section: 'Admin',
  });
}

export default async function VendorsManagementPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return <AdminVendorsClient locale={locale} />;
}
