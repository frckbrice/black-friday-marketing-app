import { PrivacyPolicyPageClient } from '@/components/pages/privacy-policy/privacy-policy-page';
import { Metadata } from 'next';

interface PrivacyPolicyPageProps {
  params: Promise<{
    locale: string;
  }>;
}

export const metadata: Metadata = {
  title: 'Privacy Policy - BlackFriday App',
  description:
    'Learn how we collect, use, and protect your personal information in our privacy policy.',
  keywords:
    'privacy policy, data protection, personal information, BlackFriday app',
};

export default async function PrivacyPolicyPage({
  params,
}: PrivacyPolicyPageProps) {
  const { locale } = await params;
  return <PrivacyPolicyPageClient locale={locale} />;
}
