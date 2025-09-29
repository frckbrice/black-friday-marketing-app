import { Metadata } from 'next';
import { HelpCenterPageClient } from '@/components/pages/help-center-page';

interface HelpCenterPageProps {
  params: Promise<{
    locale: string;
  }>;
}

export const metadata: Metadata = {
  title: 'Help Center - Lottery App',
  description:
    'Get help with your lottery gaming experience. Find answers to common questions and contact our support team.',
  keywords: 'help center, support, FAQ, contact, lottery help',
};

export default async function HelpCenterPage({ params }: HelpCenterPageProps) {
  const { locale } = await params;
  return <HelpCenterPageClient locale={locale} />;
}
