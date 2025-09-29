import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import { AdminScanEvents } from '@/components/features/admin/components/admin-scan-events';
import { LoadingSkeleton } from '@/components/ui/loading-skeleton';
import dynamic from 'next/dynamic';
import { Metadata } from 'next';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: 'QR Scan Events - Admin Dashboard',
  description: 'Monitor and manage QR code scanning activities',
};

const DynamicAdminScanEvents = dynamic(
  () =>
    import('@/components/features/admin/components/admin-scan-events').then(
      mod => ({ default: mod.AdminScanEvents })
    ),
  {
    loading: () => <LoadingSkeleton type='dashboard' />,
  }
);

export default function ScanEventsPage() {
  return (
    <AdminLayout>
      <Suspense fallback={<LoadingSkeleton type='dashboard' />}>
        <DynamicAdminScanEvents />
      </Suspense>
    </AdminLayout>
  );
}
