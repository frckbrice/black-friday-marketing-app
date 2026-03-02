import { AdminShopsClient } from '@/components/features/admin/components/admin-shops-client';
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
        ? 'Gestion des Boutiques - Admin'
        : 'Shops Management - Admin',
    description:
      locale === 'fr'
        ? 'Gérez les boutiques, leurs statuts et leurs performances sur la plateforme'
        : 'Manage shops, their status and performance on the platform',
    url: '/admin/shops',
    locale,
    section: 'Admin',
  });
}

export default async function AdminShops({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return <AdminShopsClient locale={locale} />;
}
