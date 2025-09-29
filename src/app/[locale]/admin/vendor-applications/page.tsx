import { AdminVendorApplicationsClient } from '@/components/features/admin/components/admin-vendor-applications-client';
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
        ? 'Demandes Vendeur - Admin'
        : 'Vendor Applications - Admin',
    description:
      locale === 'fr'
        ? 'Gérez les demandes d\'inscription des vendeurs et approuvez leurs comptes'
        : 'Manage vendor registration applications and approve their accounts',
    url: '/admin/vendor-applications',
    locale,
    section: 'Admin',
  });
}

export default async function VendorApplicationsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return <AdminVendorApplicationsClient locale={locale} />;
}
