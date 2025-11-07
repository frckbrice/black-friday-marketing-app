import { AdminPageClient } from '@/components/features/admin/components/admin-page-client';
import { generateMetadata as generateSEOMetadata } from '@/lib/seo/metadata';

// Force dynamic rendering to prevent build-time analysis of client components
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return generateSEOMetadata({
    title:
      locale === 'fr'
        ? 'Tableau de Bord Admin - Gestion de la Plateforme'
        : 'Admin Dashboard - Platform Management',
    description:
      locale === 'fr'
        ? 'Gérez tous les aspects de votre plateforme depuis le tableau de bord administrateur'
        : 'Manage all aspects of your platform from the admin dashboard',
    url: '/admin',
    locale,
    section: 'Admin',
  });
}

export default async function AdminPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return <AdminPageClient locale={locale} />;
}
