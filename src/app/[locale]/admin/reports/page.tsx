'use client';

import { LoadingSkeleton } from '@/components/ui/loading-skeleton';
import dynamic from 'next/dynamic';
import { Suspense } from 'react';

// Lazy load the reports page component
const AdminReportsPage = dynamic(
  () =>
    import('@/components/features/admin/components/admin-reports').then(
      mod => ({ default: mod.AdminReportsPage })
    ),
  {
    loading: () => <LoadingSkeleton type='dashboard' />,
    ssr: false,
  }
);

export default function ReportsPage() {
  return (
    <Suspense fallback={<LoadingSkeleton type='dashboard' />}>
      <AdminReportsPage />
    </Suspense>
  );
}
