import TermsPageComponent from '@/components/pages/terms/TermsPage';
import { Metadata } from 'next';

interface TermsPageProps {
  params: Promise<{
    locale: string;
  }>;
}

export const metadata: Metadata = {
  title: 'Terms of Service - BlackFriday Marketing App',
  description:
    'Read our terms of service and user agreement for participating in games and using our platform.',
  keywords: 'terms of service, user agreement, legal, gaming rules',
};

export default async function TermsPage({ params }: TermsPageProps) {
  const { locale: _locale } = await params;
  return <TermsPageComponent />;
}
