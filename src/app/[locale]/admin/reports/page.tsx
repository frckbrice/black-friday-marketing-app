import { AdminReportsClient } from '@/components/features/admin/components/admin-reports-client';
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
        ? 'Rapports - Admin'
        : 'Reports - Admin',
    description:
      locale === 'fr'
        ? 'Consultez les rapports détaillés et exportez les données de la plateforme'
        : 'View detailed reports and export platform data',
    url: '/admin/reports',
    locale,
    section: 'Admin',
  });
}

export default async function ReportsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return <AdminReportsClient locale={locale} />;
}
