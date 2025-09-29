import { AdminSettingsClient } from '@/components/features/admin/components/admin-settings-client';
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
        ? 'Paramètres - Admin'
        : 'Settings - Admin',
    description:
      locale === 'fr'
        ? 'Configurez les paramètres globaux de la plateforme'
        : 'Configure global platform settings',
    url: '/admin/settings',
    locale,
    section: 'Admin',
  });
}

export default async function SettingsPageLayout({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return <AdminSettingsClient locale={locale} />;
}
