import { HelpCenterPageClient } from '@/components/pages/help-center/help-center-page';
import { Metadata } from 'next';

interface HelpCenterPageProps {
  params: Promise<{
    locale: string;
  }>;
}

export const metadata: Metadata = {
  title: 'Help Center - Marketing App',
  description:
    'Get help with your Marketing gaming experience. Find answers to common questions and contact our support team.',
  keywords: 'help center, support, FAQ, contact, Marketing help',
};

export default async function HelpCenterPage({ params }: HelpCenterPageProps) {
  const { locale } = await params;
  return <HelpCenterPageClient locale={locale} />;
}
