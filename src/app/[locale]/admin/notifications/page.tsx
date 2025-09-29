import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import { LoadingSkeleton } from '@/components/ui/loading-skeleton';
import dynamic from 'next/dynamic';
import { Suspense } from 'react';

const DynamicAdminNotificationsPage = dynamic(
  () =>
    import('@/components/features/admin/components/admin-notifications').then(
      mod => ({ default: mod.AdminNotificationsPage })
    ),
  {
    loading: () => <LoadingSkeleton type='dashboard' />,
  }
);

export default function NotificationsPage() {
  return (
    <AdminLayout>
      <Suspense fallback={<LoadingSkeleton type='dashboard' />}>
        <DynamicAdminNotificationsPage />
      </Suspense>
    </AdminLayout>
  );
}
