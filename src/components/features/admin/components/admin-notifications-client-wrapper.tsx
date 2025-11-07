'use client';

import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import { LoadingSkeleton } from '@/components/ui/loading-skeleton';
import dynamic from 'next/dynamic';
import { Suspense } from 'react';

const DynamicAdminNotificationsPage = dynamic(
  () =>
    import('./admin-notifications').then(mod => ({
      default: mod.AdminNotificationsPage,
    })),
  {
    loading: () => <LoadingSkeleton type='dashboard' />,
    ssr: false,
  }
);

export function AdminNotificationsPageClient() {
  return (
    <AdminLayout>
      <Suspense fallback={<LoadingSkeleton type='dashboard' />}>
        <DynamicAdminNotificationsPage />
      </Suspense>
    </AdminLayout>
  );
}
