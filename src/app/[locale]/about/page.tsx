import AboutPageClient from '@/components/pages/about/AboutPageClient';
import { generateMetadata as generateSEOMetadata } from '@/lib/seo/metadata';
import { getPageMetadata } from '@/lib/seo/metadata-translations';
import { Metadata } from 'next';

interface AboutPageProps {
  params: Promise<{
    locale: string;
  }>;
}

export async function generateMetadata({
  params,
}: AboutPageProps): Promise<Metadata> {
  const { locale } = await params;
  const pageMeta = getPageMetadata('about', locale as 'en' | 'fr');
  return generateSEOMetadata({
    ...pageMeta,
    locale: locale as 'en' | 'fr',
  });
}

export default async function AboutPage({ params }: AboutPageProps) {
  await params; // Acknowledge params but don't use locale
  return <AboutPageClient />;
}
