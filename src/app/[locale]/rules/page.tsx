import RulesPageComponent from '@/components/pages/rules/RulesPage';
import { getPageMetadata } from '@/lib/seo/metadata-translations';
import { generateMetadata as generateSEOMetadata } from '@/lib/seo/metadata';
import { Metadata } from 'next';

interface RulesPageProps {
  params: Promise<{
    locale: string;
  }>;
}

export async function generateMetadata({
  params,
}: RulesPageProps): Promise<Metadata> {
  const { locale } = await params;
  const pageMeta = getPageMetadata('rules', locale as 'en' | 'fr');
  return generateSEOMetadata({
    ...pageMeta,
    locale: locale as 'en' | 'fr',
  });
}

export default async function RulesPage({ params }: RulesPageProps) {
  await params; // Acknowledge params but don't use locale
  return <RulesPageComponent />;
}
