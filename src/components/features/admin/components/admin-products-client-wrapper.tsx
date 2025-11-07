'use client';

import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import { LoadingSkeleton } from '@/components/ui/loading-skeleton';
import dynamic from 'next/dynamic';
import { Suspense } from 'react';

const DynamicAdminProductsPage = dynamic(
  () => import('./admin-products-page'),
  {
    loading: () => <LoadingSkeleton type='table' />,
    ssr: false,
  }
);

interface AdminProductsClientWrapperProps {
  shopId?: string;
}

export function AdminProductsClientWrapper({
  shopId = '',
}: AdminProductsClientWrapperProps) {
  return (
    <AdminLayout>
      <Suspense fallback={<LoadingSkeleton type='table' />}>
        <DynamicAdminProductsPage shopId={shopId} />
      </Suspense>
    </AdminLayout>
  );
}
