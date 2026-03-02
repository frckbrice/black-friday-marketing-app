'use client';

import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import { LoadingSkeleton } from '@/components/ui/loading-skeleton';
import dynamic from 'next/dynamic';
import { Suspense } from 'react';

const DynamicAdminAnalyticsRevenuePage = dynamic(
  () =>
    import('./admin-analytics-revenue').then(mod => ({
      default: mod.AdminAnalyticsRevenuePage,
    })),
  {
    loading: () => <LoadingSkeleton type='dashboard' />,
    ssr: false,
  }
);

export function AdminAnalyticsRevenueClientWrapper() {
  return (
    <AdminLayout>
      <Suspense fallback={<LoadingSkeleton type='dashboard' />}>
        <DynamicAdminAnalyticsRevenuePage />
      </Suspense>
    </AdminLayout>
  );
}
