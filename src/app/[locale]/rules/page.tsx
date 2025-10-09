import RulesPageComponent from '@/components/pages/rules/RulesPage';
import { Metadata } from 'next';

interface RulesPageProps {
  params: Promise<{
    locale: string;
  }>;
}

export const metadata: Metadata = {
  title: 'Contest Rules - BlackFriday Marketing App',
  description:
    'Read the official contest rules and regulations for participating in our games and promotional contests.',
  keywords:
    'contest rules, lottery rules, game regulations, participation guidelines',
};

export default async function RulesPage({ params }: RulesPageProps) {
  const { locale: _locale } = await params;
  return <RulesPageComponent />;
}
