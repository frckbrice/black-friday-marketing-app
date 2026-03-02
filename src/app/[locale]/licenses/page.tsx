import LicensesPageComponent from '@/components/pages/licenses/LicensesPage';
import { getPageMetadata } from '@/lib/seo/metadata-translations';
import { generateMetadata as generateSEOMetadata } from '@/lib/seo/metadata';
import { Metadata } from 'next';

interface LicensesPageProps {
  params: Promise<{
    locale: string;
  }>;
}

export async function generateMetadata({
  params,
}: LicensesPageProps): Promise<Metadata> {
  const { locale } = await params;
  const pageMeta = getPageMetadata('licenses', locale as 'en' | 'fr');
  return generateSEOMetadata({
    ...pageMeta,
    locale: locale as 'en' | 'fr',
  });
}

export default async function LicensesPage({ params }: LicensesPageProps) {
  await params; // Acknowledge params but don't use locale
  return <LicensesPageComponent />;
}
