'use client';

import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import FormSkeleton from '@/components/ui/custom-skeleton';
import dynamic from 'next/dynamic';
import { Suspense } from 'react';

// Lazy load the CreateGame component with loading state
const CreateGamePage = dynamic(
  () =>
    import('@/components/features/admin').then(mod => ({
      default: mod.CreateGamePage,
    })),
  {
    loading: () => (
      <div className='p-6'>
        <div className='max-w-4xl mx-auto'>
          <FormSkeleton />
        </div>
      </div>
    ),
    ssr: false,
  }
);

interface AdminCreateGameClientProps {
  locale: string;
}

export function AdminCreateGameClient({ locale }: AdminCreateGameClientProps) {
  return (
    <AdminLayout>
      <Suspense
        fallback={
          <div className='p-6'>
            <div className='max-w-4xl mx-auto'>
              <FormSkeleton />
            </div>
          </div>
        }
      >
        <CreateGamePage />
      </Suspense>
    </AdminLayout>
  );
}
