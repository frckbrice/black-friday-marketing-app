import { Metadata } from 'next';
import AboutPageComponent from '@/components/pages/about/AboutPage';

interface AboutPageProps {
  params: Promise<{
    locale: string;
  }>;
}

export const metadata: Metadata = {
  title: 'About Us - Lottery App',
  description: 'Learn about our mission, team, and commitment to providing the best lottery gaming experience.',
  keywords: 'about us, lottery app, team, mission, company',
};

export default async function AboutPage({ params }: AboutPageProps) {
  const { locale } = await params;
  return <AboutPageComponent />;
}