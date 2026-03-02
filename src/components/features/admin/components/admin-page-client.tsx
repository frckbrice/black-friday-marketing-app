'use client';

import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import { LoadingSkeleton } from '@/components/ui/loading-skeleton';
import dynamic from 'next/dynamic';
import { Suspense } from 'react';

const AdminOverview = dynamic(
  () =>
    import('@/components/features/admin/components/admin-overview').then(
      mod => ({
        default: mod.AdminOverview,
      })
    ),
  {
    loading: () => <LoadingSkeleton type='dashboard' />,
    ssr: false,
  }
);

interface AdminPageClientProps {
  locale: string;
}

export function AdminPageClient({ locale }: AdminPageClientProps) {
  return (
    <AdminLayout>
      <div className='p-6'>
        <Suspense fallback={<LoadingSkeleton type='dashboard' />}>
          <AdminOverview />
        </Suspense>
      </div>
    </AdminLayout>
  );
}
