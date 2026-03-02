'use client';

import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import { LoadingSkeleton } from '@/components/ui/loading-skeleton';
import dynamic from 'next/dynamic';
import { Suspense } from 'react';

// Lazy load the vendors page component
const AdminVendorsPage = dynamic(
  () =>
    import('@/components/features/admin/components/admin-vendors-page').then(
      mod => ({ default: mod.AdminVendorsPage })
    ),
  {
    loading: () => <LoadingSkeleton type='table' />,
    ssr: false,
  }
);

interface AdminVendorsClientProps {
  locale: string;
}

export function AdminVendorsClient({ locale }: AdminVendorsClientProps) {
  return (
    <AdminLayout>
      <Suspense fallback={<LoadingSkeleton type='table' />}>
        <AdminVendorsPage />
      </Suspense>
    </AdminLayout>
  );
}
