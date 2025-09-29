import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import { LoadingSkeleton } from '@/components/ui/loading-skeleton';
import dynamic from 'next/dynamic';
import { Suspense } from 'react';

const DynamicAdminAnalyticsUsersPage = dynamic(
  () =>
    import('@/components/features/admin/components/admin-analytics-users').then(
      mod => ({ default: mod.AdminAnalyticsUsersPage })
    ),
  {
    loading: () => <LoadingSkeleton type='dashboard' />,
  }
);

export default function AnalyticsUsersPage() {
  return (
    <AdminLayout>
      <Suspense fallback={<LoadingSkeleton type='dashboard' />}>
        <DynamicAdminAnalyticsUsersPage />
      </Suspense>
    </AdminLayout>
  );
}
