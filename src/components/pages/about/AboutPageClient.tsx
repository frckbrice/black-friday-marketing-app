'use client';

import { LoadingSkeleton } from '@/components/ui/loading-skeleton';
import dynamic from 'next/dynamic';

const DynamicAboutPage = dynamic(() => import('./AboutPage'), {
  loading: () => <LoadingSkeleton type='dashboard' />,
  ssr: false,
});

export default function AboutPageClient() {
  return <DynamicAboutPage />;
}
