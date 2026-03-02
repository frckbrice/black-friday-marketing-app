'use client';

import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import { LoadingSkeleton } from '@/components/ui/loading-skeleton';
import dynamic from 'next/dynamic';
import { Suspense, useEffect, useState } from 'react';

const DynamicAdminAdminsPage = dynamic(
  () =>
    import('./admin-admins').then(mod => ({
      default: mod.AdminAdminsPage,
    })),
  {
    loading: () => <LoadingSkeleton type='dashboard' />,
    ssr: false,
  }
);

export function AdminAdminsPageClient() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <AdminLayout>
        <LoadingSkeleton type='dashboard' />
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <Suspense fallback={<LoadingSkeleton type='dashboard' />}>
        <DynamicAdminAdminsPage />
      </Suspense>
    </AdminLayout>
  );
}
