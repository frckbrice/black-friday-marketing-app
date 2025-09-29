import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import { LoadingSkeleton } from '@/components/ui/loading-skeleton';
import dynamic from 'next/dynamic';
import { Suspense } from 'react';

const DynamicAdminAdminsPage = dynamic(
  () =>
    import('@/components/features/admin/components/admin-admins').then(mod => ({
      default: mod.AdminAdminsPage,
    })),
  {
    loading: () => <LoadingSkeleton type='dashboard' />,
  }
);

export default function AdminsPage() {
  return (
    <AdminLayout>
      <Suspense fallback={<LoadingSkeleton type='dashboard' />}>
        <DynamicAdminAdminsPage />
      </Suspense>
    </AdminLayout>
  );
}
