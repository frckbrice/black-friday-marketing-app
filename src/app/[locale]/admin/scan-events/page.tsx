import { AdminScanEventsClientWrapper } from '@/components/features/admin/components/admin-scan-events-client-wrapper';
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
        ? 'Événements de Scan QR - Admin'
        : 'QR Scan Events - Admin',
    description:
      locale === 'fr'
        ? 'Surveillez et gérez les activités de scan de codes QR'
        : 'Monitor and manage QR code scanning activities',
    url: '/admin/scan-events',
    locale,
    section: 'Admin',
  });
}

export default async function ScanEventsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return <AdminScanEventsClientWrapper />;
}
