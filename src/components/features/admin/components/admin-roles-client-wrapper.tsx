'use client';

import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import { LoadingSkeleton } from '@/components/ui/loading-skeleton';
import dynamic from 'next/dynamic';
import { Suspense } from 'react';

const DynamicAdminRolesPage = dynamic(
  () =>
    import('./admin-roles').then(mod => ({
      default: mod.AdminRolesPage,
    })),
  {
    loading: () => <LoadingSkeleton type='dashboard' />,
    ssr: false,
  }
);

export function AdminRolesClientWrapper() {
  return (
    <AdminLayout>
      <Suspense fallback={<LoadingSkeleton type='dashboard' />}>
        <DynamicAdminRolesPage />
      </Suspense>
    </AdminLayout>
  );
}
