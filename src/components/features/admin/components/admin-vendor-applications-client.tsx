'use client';

import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import { LoadingSkeleton } from '@/components/ui/loading-skeleton';
import dynamic from 'next/dynamic';
import { Suspense } from 'react';

// Lazy load the vendor applications page component
const AdminVendorApplicationsPage = dynamic(
  () =>
    import('@/components/features/admin/components/admin-vendor').then(mod => ({
      default: mod.AdminVendorApplicationsPage,
    })),
  {
    loading: () => <LoadingSkeleton type='table' />,
    ssr: false,
  }
);

interface AdminVendorApplicationsClientProps {
  locale: string;
}

export function AdminVendorApplicationsClient({
  locale,
}: AdminVendorApplicationsClientProps) {
  return (
    <AdminLayout>
      <Suspense fallback={<LoadingSkeleton type='table' />}>
        <AdminVendorApplicationsPage />
      </Suspense>
    </AdminLayout>
  );
}
