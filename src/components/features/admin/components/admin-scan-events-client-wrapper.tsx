'use client';

import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import { LoadingSkeleton } from '@/components/ui/loading-skeleton';
import dynamic from 'next/dynamic';
import { Suspense } from 'react';

const DynamicAdminScanEvents = dynamic(
  () =>
    import('./admin-scan-events').then(mod => ({
      default: mod.AdminScanEvents,
    })),
  {
    loading: () => <LoadingSkeleton type='dashboard' />,
    ssr: false,
  }
);

export function AdminScanEventsClientWrapper() {
  return (
    <AdminLayout>
      <Suspense fallback={<LoadingSkeleton type='dashboard' />}>
        <DynamicAdminScanEvents />
      </Suspense>
    </AdminLayout>
  );
}
