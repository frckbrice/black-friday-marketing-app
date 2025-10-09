import LicensesPageComponent from '@/components/pages/licenses/LicensesPage';
import { Metadata } from 'next';

interface LicensesPageProps {
  params: Promise<{
    locale: string;
  }>;
}

export const metadata: Metadata = {
  title: 'Licenses - BlackFriday Marketing App',
  description:
    'View all software licenses and third-party attributions used in our application.',
  keywords: 'licenses, open source, third party, attributions, legal',
};

export default async function LicensesPage({ params }: LicensesPageProps) {
  const { locale: _locale } = await params;
  return <LicensesPageComponent />;
}
