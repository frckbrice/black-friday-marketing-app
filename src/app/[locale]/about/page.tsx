import AboutPageComponent from '@/components/pages/about/AboutPage';
import { Metadata } from 'next';

interface AboutPageProps {
  params: Promise<{
    locale: string;
  }>;
}

export const metadata: Metadata = {
  title: 'About Us - BlackFriday Marketing App',
  description:
    'Learn about our mission, team, and commitment to providing the best game experience.',
  keywords: 'about us, BlackFriday Marketing app, team, mission, company',
};

export default async function AboutPage({ params }: AboutPageProps) {
  const { locale: _locale } = await params;
  return <AboutPageComponent />;
}
