'use client';

import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import { LoadingSkeleton } from '@/components/ui/loading-skeleton';
import dynamic from 'next/dynamic';
import { Suspense } from 'react';

// Lazy load the categories page component with proper default export handling
const AdminCategoriesPage = dynamic(
  () => import('@/components/features/admin/components/admin-categories'),
  {
    loading: () => <LoadingSkeleton type='table' />,
    ssr: false,
  }
);

interface AdminCategoriesClientProps {
  locale: string;
}

export function AdminCategoriesClient({ locale }: AdminCategoriesClientProps) {
  return (
    <AdminLayout>
      <Suspense fallback={<LoadingSkeleton type='table' />}>
        <AdminCategoriesPage />
      </Suspense>
    </AdminLayout>
  );
}
