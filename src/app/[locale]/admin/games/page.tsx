'use client';

import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import { LoadingSkeleton } from '@/components/ui/loading-skeleton';
import dynamic from 'next/dynamic';
import { Suspense } from 'react';

// Lazy load the games page component with proper default export handling
const AdminGamesPage = dynamic(
  () =>
    import('@/components/features/admin/components/admin-game-page').then(
      mod => ({ default: mod.default })
    ),
  {
    loading: () => <LoadingSkeleton type='table' />,
    ssr: false,
  }
);

export default function GamesManagementPage() {
  return (
    <AdminLayout>
      <Suspense fallback={<LoadingSkeleton type='table' />}>
        <AdminGamesPage />
      </Suspense>
    </AdminLayout>
  );
}
