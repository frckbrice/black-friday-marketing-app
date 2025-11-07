import TermsPageComponent from '@/components/pages/terms/TermsPage';
import { getPageMetadata } from '@/lib/seo/metadata-translations';
import { generateMetadata as generateSEOMetadata } from '@/lib/seo/metadata';
import { Metadata } from 'next';

interface TermsPageProps {
  params: Promise<{
    locale: string;
  }>;
}

export async function generateMetadata({
  params,
}: TermsPageProps): Promise<Metadata> {
  const { locale } = await params;
  const pageMeta = getPageMetadata('terms', locale as 'en' | 'fr');
  return generateSEOMetadata({
    ...pageMeta,
    locale: locale as 'en' | 'fr',
  });
}

export default async function TermsPage({ params }: TermsPageProps) {
  await params; // Acknowledge params but don't use locale
  return <TermsPageComponent />;
}
