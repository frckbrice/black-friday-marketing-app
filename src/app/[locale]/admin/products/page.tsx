import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import { LoadingSkeleton } from '@/components/ui/loading-skeleton';
import dynamicImport from 'next/dynamic';
import { Suspense } from 'react';

// Lazy load the products page component with proper default export handling
const AdminProductsPage = dynamicImport(
  () => import('@/components/features/admin/components/admin-products-page'),
  {
    loading: () => <LoadingSkeleton type='table' />,
  }
);

// // app/admin/products/page.tsx
// export const dynamic = "force-dynamic";     // force runtime rendering
// export const dynamicParams = true;          // allow query params

export default async function ProductsManagementPage({
  searchParams,
}: {
  searchParams: Promise<{ shopId?: string }>;
}) {
  const resolvedSearchParams = await searchParams;
  return (
    <AdminLayout>
      <Suspense fallback={<LoadingSkeleton type='table' />}>
        <AdminProductsPage shopId={resolvedSearchParams.shopId ?? ''} />
      </Suspense>
    </AdminLayout>
  );
}
