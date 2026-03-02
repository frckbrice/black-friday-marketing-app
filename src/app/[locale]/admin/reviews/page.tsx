import { AdminReviews } from '@/components/features/admin';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Review Moderation - Admin Panel',
  description: 'Moderate and manage user reviews and replies',
};

export default function AdminReviewsPage() {
  return (
    <div className='min-h-screen bg-gray-50 dark:bg-gray-900'>
      <div className='max-w-7xl mx-auto px-4 py-8'>
        <AdminReviews />
      </div>
    </div>
  );
}
