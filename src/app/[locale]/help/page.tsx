import { HelpCenterPageClient } from '@/components/pages/help-center/help-center-page';
import { getPageMetadata } from '@/lib/seo/metadata-translations';
import { generateMetadata as generateSEOMetadata } from '@/lib/seo/metadata';
import { Metadata } from 'next';

interface HelpCenterPageProps {
  params: Promise<{
    locale: string;
  }>;
}

export async function generateMetadata({
  params,
}: HelpCenterPageProps): Promise<Metadata> {
  const { locale } = await params;
  const pageMeta = getPageMetadata('help', locale as 'en' | 'fr');
  return generateSEOMetadata({
    ...pageMeta,
    locale: locale as 'en' | 'fr',
  });
}

export default async function HelpCenterPage({ params }: HelpCenterPageProps) {
  const { locale } = await params;
  return <HelpCenterPageClient locale={locale} />;
}
