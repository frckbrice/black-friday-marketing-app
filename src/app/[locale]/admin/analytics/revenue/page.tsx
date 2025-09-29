import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import { LoadingSkeleton } from '@/components/ui/loading-skeleton';
import dynamic from 'next/dynamic';
import { Suspense } from 'react';

const DynamicAdminAnalyticsRevenuePage = dynamic(
  () =>
    import(
      '@/components/features/admin/components/admin-analytics-revenue'
    ).then(mod => ({ default: mod.AdminAnalyticsRevenuePage })),
  {
    loading: () => <LoadingSkeleton type='dashboard' />,
  }
);

export default function AnalyticsRevenuePage() {
  return (
    <AdminLayout>
      <Suspense fallback={<LoadingSkeleton type='dashboard' />}>
        <DynamicAdminAnalyticsRevenuePage />
      </Suspense>
    </AdminLayout>
  );
}
