'use client';

import dynamic from 'next/dynamic';
import { Suspense } from 'react';
import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import { LoadingSkeleton } from '@/components/ui/loading-skeleton';

const AdminAnalyticsPage = dynamic(
  () => import('@/components/features/admin/components/admin-analytics'),
  {
    loading: () => <LoadingSkeleton type='dashboard' />,
    ssr: false,
  }
);

interface AdminAnalyticsClientProps {
  locale: string;
}

export function AdminAnalyticsClient({ locale }: AdminAnalyticsClientProps) {
  return (
    <AdminLayout>
      <Suspense fallback={<LoadingSkeleton type='dashboard' />}>
        <AdminAnalyticsPage />
      </Suspense>
    </AdminLayout>
  );
}
