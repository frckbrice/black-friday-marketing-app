import { PrivacyPolicyPageClient } from '@/components/pages/privacy-policy/privacy-policy-page';
import { generateMetadata as generateSEOMetadata } from '@/lib/seo/metadata';
import { getPageMetadata } from '@/lib/seo/metadata-translations';
import { Metadata } from 'next';

interface PrivacyPolicyPageProps {
  params: Promise<{
    locale: string;
  }>;
}

export async function generateMetadata({
  params,
}: PrivacyPolicyPageProps): Promise<Metadata> {
  const { locale } = await params;
  const pageMeta = getPageMetadata('privacy', locale as 'en' | 'fr');
  return generateSEOMetadata({
    ...pageMeta,
    locale: locale as 'en' | 'fr',
  });
}

export default async function PrivacyPolicyPage({
  params,
}: PrivacyPolicyPageProps) {
  const { locale } = await params;
  return <PrivacyPolicyPageClient locale={locale} />;
}
