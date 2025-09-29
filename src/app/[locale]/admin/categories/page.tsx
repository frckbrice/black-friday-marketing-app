import { AdminCategoriesClient } from '@/components/features/admin/components/admin-categories-client';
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
        ? 'Gestion des Catégories - Admin'
        : 'Categories Management - Admin',
    description:
      locale === 'fr'
        ? 'Gérez les catégories de jeux et produits depuis le tableau de bord administrateur'
        : 'Manage game and product categories from the admin dashboard',
    url: '/admin/categories',
    locale,
    section: 'Admin',
  });
}

export default async function CategoriesPageLayout({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return <AdminCategoriesClient locale={locale} />;
}
