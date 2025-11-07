'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuth } from '@/lib/contexts/AuthContext';
import { logger } from '@/lib/utils/logger';
import {
  Activity,
  AlertCircle,
  BarChart3,
  DollarSign,
  Download,
  Gamepad2,
  PieChart as PieChartIcon,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCurrency } from '../../../../lib/utils/currency';
import { COLORS } from '../api/data';
import { useAnalyticsData } from '../api/queries';

export default function AdminAnalyticsPage() {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const router = useRouter();
  const [timeRange, setTimeRange] = useState('7d');
  const [refreshing, setRefreshing] = useState(false);

  // Memoized currency formatter for performance
  const memoizedFormatCurrency = useCallback(
    (amount: number, currency: string = 'XAF') => {
      return formatCurrency(amount, currency);
    },
    []
  );

  // Use the admin analytics hook with time range parameter
  const {
    data: analyticsData,
    isLoading: analyticsLoading,
    refetch,
  } = useAnalyticsData(timeRange);

  // Memoize expensive calculations
  const memoizedAnalyticsData = useMemo(() => {
    if (!analyticsData) return null;

    return {
      ...analyticsData,
      // Pre-calculate formatted values for performance
      formattedRevenue: memoizedFormatCurrency(
        analyticsData.overview.totalRevenue,
        'XAF'
      ),
      formattedUsers: analyticsData.overview.totalUsers.toLocaleString(),
    };
  }, [analyticsData, memoizedFormatCurrency]);

  const handleRefresh = useCallback(async () => {
    try {
      setRefreshing(true);
      await refetch();
    } catch (error) {
      logger.error('Error refreshing analytics:', error);
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  // Auth protection effects
  useEffect(() => {
    if (!loading && (!user || user.role !== 'ADMIN')) {
      router.push('/');
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className='min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center'>
        <div className='text-center'>
          <div className='animate-spin rounded-full h-16 w-16 border-b-2 border-orange-500 mx-auto mb-4'></div>
          <p className='text-gray-600 dark:text-gray-300'>
            {t('common.loading')}
          </p>
        </div>
      </div>
    );
  }

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className='min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center'>
        <div className='text-center'>
          <AlertCircle className='w-16 h-16 text-red-500 mx-auto mb-4' />
          <h2 className='text-2xl font-bold text-gray-900 dark:text-white mb-2'>
            {t('admin.accessDenied')}
          </h2>
          <p className='text-gray-600 dark:text-gray-400 mb-4'>
            {t('admin.adminOnly')}
          </p>
          <Button onClick={() => router.push('/dashboard')}>
            {t('common.backToDashboard')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className='p-6'>
      {/* Header */}
      <div className='flex justify-between items-center mb-8'>
        <div className='flex items-center'>
          <BarChart3 className='w-8 h-8 text-orange-500 mr-3' />
          <div>
            <h1 className='text-2xl font-bold text-gray-900 dark:text-white'>
              {t('admin.analytics.title')}
            </h1>
            <p className='text-sm text-gray-500 dark:text-gray-400'>
              {t('admin.analytics.description')}
            </p>
          </div>
        </div>

        <div className='flex items-center space-x-2'>
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className='w-32'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='7d'>
                {t('admin.analytics.last7Days')}
              </SelectItem>
              <SelectItem value='30d'>
                {t('admin.analytics.last30Days')}
              </SelectItem>
              <SelectItem value='90d'>
                {t('admin.analytics.last90Days')}
              </SelectItem>
              <SelectItem value='1y'>
                {t('admin.analytics.lastYear')}
              </SelectItem>
            </SelectContent>
          </Select>
          <Button
            onClick={handleRefresh}
            variant='outline'
            size='sm'
            disabled={refreshing}
          >
            <RefreshCw
              className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`}
            />
            {t('admin.analytics.refresh')}
          </Button>
          <Button variant='outline' size='sm'>
            <Download className='w-4 h-4 mr-2' />
            {t('admin.analytics.export')}
          </Button>
        </div>
      </div>

      <div className='space-y-8'>
        {analyticsLoading ? (
          <div className='text-center py-12'>
            <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500 mx-auto mb-4'></div>
            <p className='text-gray-600 dark:text-gray-300'>
              {t('admin.analytics.loadingAnalytics')}
            </p>
          </div>
        ) : memoizedAnalyticsData ? (
          <div className='space-y-8'>
            {/* Overview KPIs */}
            <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6'>
              <Card>
                <CardContent className='p-6'>
                  <div className='flex items-center justify-between'>
                    <div>
                      <p className='text-sm font-medium text-gray-600 dark:text-gray-400'>
                        {t('admin.analytics.totalRevenue')}
                      </p>
                      <p className='text-2xl font-bold text-gray-900 dark:text-white'>
                        {memoizedAnalyticsData?.formattedRevenue || '0 FCFA'}
                      </p>
                      <div className='flex items-center mt-1'>
                        {memoizedAnalyticsData?.overview.revenueGrowth > 0 ? (
                          <TrendingUp className='w-4 h-4 text-green-500 mr-1' />
                        ) : (
                          <TrendingDown className='w-4 h-4 text-red-500 mr-1' />
                        )}
                        <span
                          className={`text-sm ${memoizedAnalyticsData?.overview.revenueGrowth > 0 ? 'text-green-600' : 'text-red-600'}`}
                        >
                          {Math.abs(
                            memoizedAnalyticsData?.overview.revenueGrowth || 0
                          )}
                          % {t('admin.analytics.fromLastPeriod')}
                        </span>
                      </div>
                    </div>
                    <div className='w-12 h-12 bg-orange-100 dark:bg-orange-900/20 rounded-lg flex items-center justify-center'>
                      <DollarSign className='w-6 h-6 text-orange-600 dark:text-orange-400' />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className='p-6'>
                  <div className='flex items-center justify-between'>
                    <div>
                      <p className='text-sm font-medium text-gray-600 dark:text-gray-400'>
                        {t('admin.analytics.totalUsers')}
                      </p>
                      <p className='text-2xl font-bold text-gray-900 dark:text-white'>
                        {memoizedAnalyticsData?.formattedUsers || '0'}
                      </p>
                      <div className='flex items-center mt-1'>
                        <TrendingUp className='w-4 h-4 text-green-500 mr-1' />
                        <span className='text-sm text-green-600'>
                          {memoizedAnalyticsData?.overview.userGrowth}%{' '}
                          {t('admin.analytics.fromLastPeriod')}
                        </span>
                      </div>
                    </div>
                    <div className='w-12 h-12 bg-blue-100 dark:bg-blue-900/20 rounded-lg flex items-center justify-center'>
                      <Users className='w-6 h-6 text-blue-600 dark:text-blue-400' />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className='p-6'>
                  <div className='flex items-center justify-between'>
                    <div>
                      <p className='text-sm font-medium text-gray-600 dark:text-gray-400'>
                        {t('admin.analytics.activeGames')}
                      </p>
                      <p className='text-2xl font-bold text-gray-900 dark:text-white'>
                        {memoizedAnalyticsData.overview.totalGames}
                      </p>
                      <div className='flex items-center mt-1'>
                        {memoizedAnalyticsData.overview.gameGrowth > 0 ? (
                          <TrendingUp className='w-4 h-4 text-green-500 mr-1' />
                        ) : (
                          <TrendingDown className='w-4 h-4 text-red-500 mr-1' />
                        )}
                        <span
                          className={`text-sm ${memoizedAnalyticsData.overview.gameGrowth > 0 ? 'text-green-600' : 'text-red-600'}`}
                        >
                          {Math.abs(memoizedAnalyticsData.overview.gameGrowth)}%
                        </span>
                      </div>
                    </div>
                    <div className='w-12 h-12 bg-green-100 dark:bg-green-900/20 rounded-lg flex items-center justify-center'>
                      <Gamepad2 className='w-6 h-6 text-green-600 dark:text-green-400' />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className='p-6'>
                  <div className='flex items-center justify-between'>
                    <div>
                      <p className='text-sm font-medium text-gray-600 dark:text-gray-400'>
                        {t('admin.analytics.conversionRate')}
                      </p>
                      <p className='text-2xl font-bold text-gray-900 dark:text-white'>
                        {memoizedAnalyticsData.overview.conversionRate || 0}%
                      </p>
                      <div className='flex items-center mt-1'>
                        <TrendingUp className='w-4 h-4 text-green-500 mr-1' />
                        <span className='text-sm text-green-600'>
                          {memoizedAnalyticsData.overview.conversionGrowth || 0}
                          %
                        </span>
                      </div>
                    </div>
                    <div className='w-12 h-12 bg-purple-100 dark:bg-purple-900/20 rounded-lg flex items-center justify-center'>
                      <TrendingUp className='w-6 h-6 text-purple-600 dark:text-purple-400' />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Revenue & User Growth Charts */}
            <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
              <Card>
                <CardHeader>
                  <CardTitle className='flex items-center'>
                    <DollarSign className='w-5 h-5 mr-2' />
                    {t('admin.analytics.revenueTrend')} ({timeRange})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className='h-80'>
                    <ResponsiveContainer width='100%' height='100%'>
                      <ComposedChart
                        data={memoizedAnalyticsData.revenueByDay || []}
                      >
                        <CartesianGrid strokeDasharray='3 3' />
                        <XAxis
                          dataKey='date'
                          tick={{ fontSize: 12 }}
                          tickFormatter={value =>
                            new Date(value).toLocaleDateString([], {
                              month: 'short',
                              day: 'numeric',
                            })
                          }
                        />
                        <YAxis
                          yAxisId='revenue'
                          orientation='left'
                          tick={{ fontSize: 12 }}
                        />
                        <YAxis
                          yAxisId='tickets'
                          orientation='right'
                          tick={{ fontSize: 12 }}
                        />
                        <Tooltip
                          formatter={(value, name) => [
                            name === 'revenue'
                              ? memoizedFormatCurrency(Number(value), 'USD')
                              : value,
                            name === 'revenue' ? 'Revenue' : 'Tickets',
                          ]}
                          labelFormatter={label =>
                            new Date(label).toLocaleDateString()
                          }
                        />
                        <Area
                          yAxisId='revenue'
                          type='monotone'
                          dataKey='revenue'
                          fill='#f97316'
                          fillOpacity={0.2}
                          stroke='#f97316'
                          strokeWidth={2}
                        />
                        <Bar
                          yAxisId='tickets'
                          dataKey='tickets'
                          fill='#3b82f6'
                          opacity={0.7}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className='flex items-center'>
                    <Users className='w-5 h-5 mr-2' />
                    {t('admin.analytics.userGrowthRetention')} ({timeRange})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className='h-80'>
                    <ResponsiveContainer width='100%' height='100%'>
                      <ComposedChart
                        data={memoizedAnalyticsData.usersByDay || []}
                      >
                        <CartesianGrid strokeDasharray='3 3' />
                        <XAxis
                          dataKey='date'
                          tick={{ fontSize: 12 }}
                          tickFormatter={value =>
                            new Date(value).toLocaleDateString([], {
                              month: 'short',
                              day: 'numeric',
                            })
                          }
                        />
                        <YAxis
                          yAxisId='users'
                          orientation='left'
                          tick={{ fontSize: 12 }}
                        />
                        <YAxis
                          yAxisId='retention'
                          orientation='right'
                          tick={{ fontSize: 12 }}
                        />
                        <Tooltip
                          formatter={(value, name) => [
                            name === 'retention' ? `${value}%` : value,
                            name === 'users' ? 'New Users' : 'Retention Rate',
                          ]}
                          labelFormatter={label =>
                            new Date(label).toLocaleDateString()
                          }
                        />
                        <Bar
                          yAxisId='users'
                          dataKey='users'
                          fill='#10b981'
                          opacity={0.8}
                        />
                        <Line
                          yAxisId='retention'
                          type='monotone'
                          dataKey='retention'
                          stroke='#ef4444'
                          strokeWidth={2}
                          dot={false}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Category Performance & Demographics */}
            <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
              <Card>
                <CardHeader>
                  <CardTitle className='flex items-center'>
                    <BarChart3 className='w-5 h-5 mr-2' />
                    {t('admin.analytics.categoryPerformance')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className='h-80'>
                    <ResponsiveContainer width='100%' height='100%'>
                      <BarChart
                        data={memoizedAnalyticsData.categoryPerformance || []}
                      >
                        <CartesianGrid strokeDasharray='3 3' />
                        <XAxis dataKey='name' tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip
                          formatter={(value, name) => [
                            name === 'revenue'
                              ? memoizedFormatCurrency(Number(value), 'USD')
                              : value,
                            name.toString().charAt(0).toUpperCase() +
                              name.toString().slice(1),
                          ]}
                        />
                        <Bar
                          dataKey='revenue'
                          fill='#f97316'
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className='flex items-center'>
                    <PieChartIcon className='w-5 h-5 mr-2' />
                    {t('admin.analytics.userDemographics')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className='h-80'>
                    <ResponsiveContainer width='100%' height='100%'>
                      <PieChart>
                        <Pie
                          data={memoizedAnalyticsData.userDemographics}
                          cx='50%'
                          cy='50%'
                          labelLine={false}
                          label={({ name, value }) => `${name} (${value}%)`}
                          outerRadius={100}
                          fill='#8884d8'
                          dataKey='value'
                        >
                          {memoizedAnalyticsData.userDemographics.map(
                            (entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            )
                          )}
                        </Pie>
                        <Tooltip
                          formatter={value => [`${value}%`, 'Percentage']}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Device Stats & Top Games */}
            <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
              <Card>
                <CardHeader>
                  <CardTitle className='flex items-center'>
                    <Activity className='w-5 h-5 mr-2' />
                    Device Usage
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className='space-y-4'>
                    {memoizedAnalyticsData.deviceStats.map((device, index) => (
                      <div
                        key={device.device}
                        className='flex items-center justify-between'
                      >
                        <div className='flex items-center'>
                          <div
                            className={`w-3 h-3 rounded-full mr-3`}
                            style={{ backgroundColor: COLORS[index] }}
                          />
                          <span className='text-sm font-medium text-gray-900 dark:text-white'>
                            {device.device}
                          </span>
                        </div>
                        <div className='text-right'>
                          <p className='text-sm font-semibold text-gray-900 dark:text-white'>
                            {device.percentage}%
                          </p>
                          <p className='text-xs text-gray-500 dark:text-gray-400'>
                            {device.users.toLocaleString()} users
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className='mt-6'>
                    <div className='flex rounded-full overflow-hidden h-2'>
                      {memoizedAnalyticsData.deviceStats.map(
                        (device, index) => (
                          <div
                            key={device.device}
                            className='h-full'
                            style={{
                              width: `${device.percentage}%`,
                              backgroundColor: COLORS[index],
                            }}
                          />
                        )
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className='flex items-center'>
                    <Gamepad2 className='w-5 h-5 mr-2' />
                    Top Performing Games
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className='space-y-4'>
                    {memoizedAnalyticsData.gamePerformance
                      .slice(0, 5)
                      .map((game, index) => (
                        <div
                          key={game.title}
                          className='flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-700'
                        >
                          <div className='flex items-center'>
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold mr-3 ${
                                index === 0
                                  ? 'bg-yellow-500'
                                  : index === 1
                                    ? 'bg-gray-400'
                                    : index === 2
                                      ? 'bg-orange-600'
                                      : 'bg-gray-300'
                              }`}
                            >
                              {index + 1}
                            </div>
                            <div>
                              <p className='font-medium text-gray-900 dark:text-white text-sm'>
                                {game.title}
                              </p>
                              <p className='text-xs text-gray-500 dark:text-gray-400'>
                                {game.participants} participants •{' '}
                                {game.conversionRate}% conversion
                              </p>
                            </div>
                          </div>
                          <div className='text-right'>
                            <p className='font-semibold text-gray-900 dark:text-white text-sm'>
                              {memoizedFormatCurrency(game.revenue, 'USD')}
                            </p>
                          </div>
                        </div>
                      ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Category Performance Table */}
            <Card>
              <CardHeader>
                <CardTitle>Category Performance Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <div className='overflow-x-auto'>
                  <table className='w-full'>
                    <thead>
                      <tr className='border-b border-gray-200 dark:border-gray-700'>
                        <th className='text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400'>
                          Category
                        </th>
                        <th className='text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400'>
                          Revenue
                        </th>
                        <th className='text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400'>
                          Games
                        </th>
                        <th className='text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400'>
                          Users
                        </th>
                        <th className='text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400'>
                          Avg. Revenue per Game
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {memoizedAnalyticsData.categoryPerformance.map(
                        (category, index) => (
                          <tr
                            key={category.name}
                            className='border-b border-gray-100 dark:border-gray-800'
                          >
                            <td className='py-3 px-4'>
                              <div className='flex items-center'>
                                <div
                                  className='w-3 h-3 rounded-full mr-3'
                                  style={{ backgroundColor: COLORS[index] }}
                                />
                                <span className='font-medium text-gray-900 dark:text-white'>
                                  {category.name}
                                </span>
                              </div>
                            </td>
                            <td className='py-3 px-4'>
                              <span className='font-semibold text-gray-900 dark:text-white'>
                                {memoizedFormatCurrency(
                                  category.revenue,
                                  'USD'
                                )}
                              </span>
                            </td>
                            <td className='py-3 px-4'>
                              <Badge variant='outline'>{category.games}</Badge>
                            </td>
                            <td className='py-3 px-4'>
                              <span className='text-gray-700 dark:text-gray-300'>
                                {category.users.toLocaleString()}
                              </span>
                            </td>
                            <td className='py-3 px-4'>
                              <span className='text-gray-700 dark:text-gray-300'>
                                {memoizedFormatCurrency(
                                  category.revenue / category.games,
                                  'USD'
                                )}
                              </span>
                            </td>
                          </tr>
                        )
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : null}
      </div>
    </div>
  );
}

// Named export for backward compatibility
export { AdminAnalyticsPage };
