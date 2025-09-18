'use client';

import { LoadingSkeleton } from '@/components/ui/loading-skeleton';
import dynamic from 'next/dynamic';
import { Suspense } from 'react';

// Lazy load the categories page component
const AdminCategoriesPage = dynamic(
  () =>
    import('@/components/features/admin/components/admin-categories').then(
      mod => ({ default: mod.AdminCategoriesPage })
    ),
  {
    loading: () => <LoadingSkeleton type='table' />,
    ssr: false,
  }
);

export default function CategoriesPageLayout() {
  return (
    <Suspense fallback={<LoadingSkeleton type='table' />}>
      <AdminCategoriesPage />
    </Suspense>
  );
}
