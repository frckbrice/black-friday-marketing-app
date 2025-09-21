'use client';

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
      <div className='min-h-screen bg-gray-50 dark:bg-gray-900 p-6'>
        <div className='max-w-4xl mx-auto'>
          <FormSkeleton />
        </div>
      </div>
    ),
    ssr: false,
  }
);

export default function CreateGame() {
  return (
    <Suspense
      fallback={
        <div className='min-h-screen bg-gray-50 dark:bg-gray-900 p-6'>
          <div className='max-w-4xl mx-auto'>
            <FormSkeleton />
          </div>
        </div>
      }
    >
      <CreateGamePage />
    </Suspense>
  );
}
