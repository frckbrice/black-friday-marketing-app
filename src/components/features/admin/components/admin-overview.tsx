'use client';

import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/lib/contexts/AuthContext';
import { useAdminStats } from '@/hooks/useApi';
import {
  Activity,
  BarChart3,
  Building2,
  DollarSign,
  Gamepad2,
  Shield,
  Trophy,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

export const AdminOverview = () => {
  const { user } = useAuth();
  const { t } = useTranslation();

  // TanStack Query hook for admin stats
  const {
    data: stats = {
      totalUsers: 0,
      totalGames: 0,
      totalWinners: 0,
      pendingApplications: 0,
      totalRevenue: 0,
      activeGames: 0,
    },
    isLoading: loadingStats,
  } = useAdminStats();

  return (
    <div className='space-y-6'>
      {/* Admin Header */}
      <div className='mb-6 sm:mb-8'>
        <div className='flex items-center space-x-3 sm:space-x-4'>
          <div className='p-2 sm:p-3 bg-red-500 rounded-full'>
            <Shield className='w-6 h-6 sm:w-8 sm:h-8 text-white' />
          </div>
          <div>
            <h1 className='text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white leading-tight'>
              {t('admin.adminDashboard')}
            </h1>
            <p className='text-sm sm:text-base text-gray-600 dark:text-gray-300 mt-1'>
              {t('admin.welcomeMessage')}, {user?.firstName}!
            </p>
          </div>
        </div>
        <div className='mt-3 sm:mt-4'>
          <Badge
            variant='outline'
            className='text-xs sm:text-sm border-red-500 text-red-600 dark:text-red-400 px-2 py-1'
          >
            ADMIN
          </Badge>
        </div>
      </div>

      {/* Statistics Grid */}
      <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-6 mb-6 sm:mb-8'>
        <div className='bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 sm:p-6 border border-gray-200 dark:border-gray-700'>
          <div className='flex items-center justify-between'>
            <div>
              <p className='text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400 leading-tight'>
                {t('admin.totalUsers')}
              </p>
              <p className='text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mt-1'>
                {loadingStats ? '...' : stats.totalUsers}
              </p>
            </div>
            <Users className='w-6 h-6 sm:w-8 sm:h-8 text-blue-500 flex-shrink-0' />
          </div>
        </div>

        <div className='bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 sm:p-6 border border-gray-200 dark:border-gray-700'>
          <div className='flex items-center justify-between'>
            <div>
              <p className='text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400 leading-tight'>
                {t('admin.totalGames')}
              </p>
              <p className='text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mt-1'>
                {loadingStats ? '...' : stats.totalGames}
              </p>
            </div>
            <Gamepad2 className='w-6 h-6 sm:w-8 sm:h-8 text-green-500 flex-shrink-0' />
          </div>
        </div>

        <div className='bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700'>
          <div className='flex items-center justify-between'>
            <div>
              <p className='text-sm font-medium text-gray-600 dark:text-gray-400'>
                {t('admin.pendingApplications')}
              </p>
              <p className='text-2xl font-bold text-gray-900 dark:text-white'>
                {loadingStats ? '...' : stats.pendingApplications}
              </p>
            </div>
            <Building2 className='w-8 h-8 text-orange-500' />
          </div>
        </div>

        <div className='bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700'>
          <div className='flex items-center justify-between'>
            <div>
              <p className='text-sm font-medium text-gray-600 dark:text-gray-400'>
                {t('admin.activeGames')}
              </p>
              <p className='text-2xl font-bold text-gray-900 dark:text-white'>
                {loadingStats ? '...' : stats.activeGames}
              </p>
            </div>
            <Activity className='w-8 h-8 text-purple-500' />
          </div>
        </div>

        <div className='bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700'>
          <div className='flex items-center justify-between'>
            <div>
              <p className='text-sm font-medium text-gray-600 dark:text-gray-400'>
                {t('admin.totalWinners')}
              </p>
              <p className='text-2xl font-bold text-gray-900 dark:text-white'>
                {loadingStats ? '...' : stats.totalWinners}
              </p>
            </div>
            <Trophy className='w-8 h-8 text-yellow-500' />
          </div>
        </div>

        <div className='bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700'>
          <div className='flex items-center justify-between'>
            <div>
              <p className='text-sm font-medium text-gray-600 dark:text-gray-400'>
                {t('admin.totalRevenue')}
              </p>
              <p className='text-2xl font-bold text-gray-900 dark:text-white'>
                {loadingStats
                  ? '...'
                  : `$${stats.totalRevenue.toLocaleString()}`}
              </p>
            </div>
            <BarChart3 className='w-8 h-8 text-green-500' />
          </div>
        </div>
      </div>

    </div>
  );
};