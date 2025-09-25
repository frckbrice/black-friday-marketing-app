
import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import { LoadingSkeleton } from '@/components/ui/loading-skeleton';
import dynamic from 'next/dynamic';
import { Suspense } from 'react';

// Lazy load the products page component with proper default export handling
const AdminProductsPage = dynamic(
  () => import('@/components/features/admin/components/admin-products-page'),
  {
    loading: () => <LoadingSkeleton type='table' />,
  }
);

export default function ProductsManagementPage() {
  return (
    <AdminLayout>
      <Suspense fallback={<LoadingSkeleton type='table' />}>
        <AdminProductsPage />
      </Suspense>
    </AdminLayout>
  );
}
