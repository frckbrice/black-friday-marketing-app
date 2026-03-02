'use client';

import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import { LoadingSkeleton } from '@/components/ui/loading-skeleton';
import dynamic from 'next/dynamic';
import { Suspense } from 'react';

const AdminMarketplaceAnalytics = dynamic(
  () =>
    import(
      '@/components/features/admin/components/admin-marketplace-analytics'
    ).then(mod => ({ default: mod.AdminMarketplaceAnalytics })),
  {
    loading: () => <LoadingSkeleton type='dashboard' />,
    ssr: false,
  }
);

interface AdminMarketplaceClientProps {
  locale: string;
}

export function AdminMarketplaceClient({
  locale,
}: AdminMarketplaceClientProps) {
  return (
    <AdminLayout>
      <Suspense fallback={<LoadingSkeleton type='dashboard' />}>
        <AdminMarketplaceAnalytics />
      </Suspense>
    </AdminLayout>
  );
}
