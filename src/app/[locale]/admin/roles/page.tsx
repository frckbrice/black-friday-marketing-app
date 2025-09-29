import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import { LoadingSkeleton } from '@/components/ui/loading-skeleton';
import dynamic from 'next/dynamic';
import { Suspense } from 'react';

const DynamicAdminRolesPage = dynamic(
  () =>
    import('@/components/features/admin/components/admin-roles').then(mod => ({
      default: mod.AdminRolesPage,
    })),
  {
    loading: () => <LoadingSkeleton type='dashboard' />,
  }
);

export default function RolesPageLayout() {
  return (
    <AdminLayout>
      <Suspense fallback={<LoadingSkeleton type='dashboard' />}>
        <DynamicAdminRolesPage />
      </Suspense>
    </AdminLayout>
  );
}
