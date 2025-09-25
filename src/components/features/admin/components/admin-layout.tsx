'use client';

import { useAuth } from '@/lib/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { memo, useEffect } from 'react';
import { AdminSidebar } from './admin-side-bar';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { LocaleSwitcherCompact } from '@/components/ui/LocaleSwitcher';

interface AdminLayoutProps {
  children: React.ReactNode;
}

const AdminLayout = memo(function AdminLayout({ children }: AdminLayoutProps) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && (!user || user.role !== 'ADMIN')) {
      router.push('/');
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className='min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center'>
        <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500'></div>
      </div>
    );
  }

  if (!user || user.role !== 'ADMIN') {
    return null;
  }

  return (
    <div className='min-h-screen bg-gray-50 dark:bg-gray-900'>
      <AdminSidebar />
      <div className='flex-1 lg:ml-72 flex flex-col'>
        {/* Admin Header */}
        <header className='bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4 lg:p-6'>
          <div className='flex justify-between items-center'>
            <div className='flex items-center space-x-3'>
              <h1 className='text-xl lg:text-2xl font-bold text-gray-900 dark:text-white'>
                Admin Dashboard
              </h1>
            </div>
            
            {/* Header Controls */}
            <div className='flex items-center space-x-3'>
              <LocaleSwitcherCompact />
              <ThemeToggle />
            </div>
          </div>
        </header>
        
        {/* Main Content */}
        <main className='flex-1 p-0'>{children}</main>
      </div>
    </div>
  );
});

export { AdminLayout };
