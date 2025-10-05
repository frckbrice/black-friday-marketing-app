'use client';

import { Footer } from '@/components/globals/footer';
import { DesktopHeader } from '@/components/home/components/DesktopHeader';
import { MobileNavigation } from '@/components/home/components/MobileNavigation';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  useUserGames,
  useUserTickets,
  useVendorApplication,
} from '@/hooks/useApi';
import { useAuth } from '@/lib/contexts/AuthContext';
import { formatCurrency } from '@/lib/utils/index';
import { LotteryGame } from '@/types';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import {
  ArrowLeft,
  Award,
  CheckCircle,
  Clock,
  DollarSign,
  Download,
  Eye,
  Gamepad2,
  Gift,
  Search,
  Star,
  Trash2,
  TrendingUp,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { useRouter } from 'next/navigation';
import {
  lazy,
  memo,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import {
  calculateTicketStatistics,
  formatDetailedDate,
  getBestMonth,
  getCurrentStreak,
  getInitials,
  getMostPlayedCategory,
  getStatusColor,
  type EnhancedTicket,
} from '../api/functions';
import { useDeleteTicket, useDownloadTicket } from '../api/mutations';

// Wrapper function to match the expected interface
const formatDate = (timestamp: number): string => {
  return formatDetailedDate(timestamp);
};

// Lazy load heavy components for better performance
const TicketDetailsDialog = lazy(() => import('./TicketDetailsDialog'));
const AdvancedAnalytics = lazy(() => import('./AdvancedAnalytics'));

// Memoized components for performance
const StatsCard = memo(
  ({
    title,
    value,
    icon,
    subtitle,
    trend,
    trendValue,
  }: {
    title: string;
    value: string | number;
    icon: React.ReactNode;
    subtitle?: string;
    trend?: string;
    trendValue?: number;
  }) => (
    <Card className='hover:shadow-lg transition-shadow duration-200'>
      <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
        <CardTitle className='text-sm font-medium'>{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className='text-2xl font-bold'>{value}</div>
        {subtitle && (
          <p className='text-xs text-muted-foreground mt-1'>{subtitle}</p>
        )}
        {trend && trendValue !== undefined && (
          <div
            className={`text-xs flex items-center mt-1 ${trendValue >= 0 ? 'text-green-600' : 'text-red-600'}`}
          >
            <TrendingUp className='h-3 w-3 mr-1' />
            {trend}
          </div>
        )}
      </CardContent>
    </Card>
  )
);

StatsCard.displayName = 'StatsCard';

const AwardsCard = memo(
  ({
    ticket,
    game,
    formatDetailedDate,
    formatCurrency,
  }: {
    ticket: EnhancedTicket;
    game?: LotteryGame;
    formatDetailedDate: (timestamp: number) => string;
    formatCurrency: (amount: number, currency?: string) => string;
  }) => {
    const { t } = useTranslation();

    return (
      <Card className='border-yellow-200 dark:border-yellow-800 hover:shadow-md transition-shadow'>
        <CardContent className='p-6'>
          <div className='flex items-center space-x-3 mb-4'>
            <div className='bg-yellow-100 dark:bg-yellow-900 p-2 rounded-full'>
              <Trophy className='h-6 w-6 text-yellow-600 dark:text-yellow-400' />
            </div>
            <div>
              <h3 className='font-semibold text-gray-900 dark:text-white'>
                {game?.title || t('profile.unknownGame')}
              </h3>
              <p className='text-sm text-gray-500'>
                {formatDetailedDate(ticket.purchaseDate)}
              </p>
            </div>
          </div>
          <div className='space-y-2'>
            <div className='flex justify-between'>
              <span className='text-gray-600 dark:text-gray-400'>
                {t('profile.ticketNumber')}:
              </span>
              <span className='font-mono font-medium'>
                {ticket.ticketNumber}
              </span>
            </div>
            <div className='flex justify-between'>
              <span className='text-gray-600 dark:text-gray-400'>
                {t('profile.prizeAmount')}:
              </span>
              <span className='font-bold text-green-600'>
                {formatCurrency(ticket.prizeAmount || 0, ticket.currency)}
              </span>
            </div>
            <div className='flex justify-between'>
              <span className='text-gray-600 dark:text-gray-400'>
                {t('profile.status')}:
              </span>
              <Badge variant='default' className='bg-green-500'>
                {ticket.claimedAt ? t('profile.claimed') : t('profile.pending')}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }
);

AwardsCard.displayName = 'AwardsCard';

// Virtualized table row for better performance with large datasets
const VirtualizedTableRow = memo(
  ({
    row,
    onViewTicket,
    onDownloadTicket,
    onDeleteTicket,
  }: {
    row: any;
    onViewTicket: (ticket: EnhancedTicket) => void;
    onDownloadTicket: (ticket: EnhancedTicket) => void;
    onDeleteTicket: (ticket: EnhancedTicket) => void;
  }) => {
    const { t } = useTranslation();

    return (
      <tr className='hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors'>
        {row.getVisibleCells().map((cell: any) => (
          <td
            key={cell.id}
            className='p-3 border-b border-gray-200 dark:border-gray-700'
          >
            {flexRender(cell.column.columnDef.cell, cell.getContext())}
          </td>
        ))}
      </tr>
    );
  }
);

VirtualizedTableRow.displayName = 'VirtualizedTableRow';

export const PerformanceOptimizedProfile = () => {
  const { user, loading } = useAuth();
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [activeTab, setActiveTab] = useState('tickets');
  const [globalFilter, setGlobalFilter] = useState('');
  const [selectedTicket, setSelectedTicket] = useState<EnhancedTicket | null>(
    null
  );
  const [showTicketDetails, setShowTicketDetails] = useState(false);
  const [showAdvancedAnalytics, setShowAdvancedAnalytics] = useState(false);

  // Optimized data fetching with React Query
  const {
    data: userTickets = [],
    isLoading: ticketsLoading,
    refetch: refetchTickets,
  } = useUserTickets(user?.id || '', {
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes (formerly cacheTime)
  });

  const { data: userGames = [] } = useUserGames(user?.id || '', {
    staleTime: 1000 * 60 * 10, // 10 minutes
  });

  const { data: vendorApplication } = useVendorApplication(user?.id || '', {
    enabled: !!user?.id && user.role === 'USER',
  });

  // Ticket mutations
  const downloadTicketMutation = useDownloadTicket();
  const deleteTicketMutation = useDeleteTicket();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!loading && !user && !redirecting) {
      setRedirecting(true);
      router.push('/');
    }
  }, [user, loading, router, redirecting]);

  // Memoized data processing for performance
  const enhancedTickets = useMemo((): EnhancedTicket[] => {
    return userTickets.map(ticket => {
      const game = userGames.find(g => g.id === ticket.gameId);
      return {
        ...ticket,
        game,
        formattedPrice: formatCurrency(ticket.price, ticket.currency),
        formattedPurchaseDate: formatDetailedDate(ticket.purchaseDate),
        statusColor: getStatusColor(ticket.status),
      };
    });
  }, [userTickets, userGames]);

  // Memoized statistics for performance
  const statistics = useMemo(() => {
    const baseStats = calculateTicketStatistics(userTickets);
    const uniqueGames = new Set(userTickets.map(ticket => ticket.gameId)).size;
    const recentTickets = userTickets.filter(
      ticket => ticket.purchaseDate > Date.now() - 30 * 24 * 60 * 60 * 1000
    ).length;
    const netProfit = baseStats.totalWinnings - baseStats.totalSpent;
    const winningTickets = userTickets.filter(ticket => ticket.isWinner);

    return {
      ...baseStats,
      uniqueGames,
      recentTickets,
      netProfit,
      avgTicketPrice: baseStats.averageTicketPrice,
      favoriteCategory: getMostPlayedCategory(enhancedTickets),
      currentStreak: getCurrentStreak(userTickets),
      bestMonth: getBestMonth(winningTickets),
    };
  }, [userTickets, enhancedTickets]);

  // Column helper for TanStack Table
  const columnHelper = createColumnHelper<EnhancedTicket>();

  const columns = useMemo(
    () => [
      columnHelper.accessor('ticketNumber', {
        header: t('profile.ticketNumber'),
        cell: info => (
          <div className='font-mono font-medium text-sm'>{info.getValue()}</div>
        ),
      }),
      columnHelper.accessor('game.title', {
        header: t('profile.game'),
        cell: info => (
          <div className='max-w-xs'>
            <div className='font-medium truncate text-sm'>
              {info.getValue() || t('profile.unknownGame')}
            </div>
            <div className='text-xs text-gray-500 truncate'>
              {info.row.original.game?.category?.name}
            </div>
          </div>
        ),
      }),
      columnHelper.accessor('formattedPurchaseDate', {
        header: t('profile.purchaseDate'),
        cell: info => (
          <div className='text-sm text-gray-600 dark:text-gray-300'>
            {info.getValue()}
          </div>
        ),
      }),
      columnHelper.accessor('formattedPrice', {
        header: t('profile.price'),
        cell: info => (
          <div className='font-medium text-sm'>{info.getValue()}</div>
        ),
      }),
      columnHelper.accessor('status', {
        header: t('profile.status'),
        cell: info => (
          <Badge
            variant={info.row.original.statusColor as any}
            className='capitalize text-xs'
          >
            {info.getValue()}
          </Badge>
        ),
      }),
      columnHelper.accessor('isWinner', {
        header: t('profile.result'),
        cell: info =>
          info.getValue() ? (
            <div className='flex items-center space-x-2'>
              <Trophy className='h-4 w-4 text-yellow-500' />
              <span className='font-medium text-green-600 text-sm'>
                {formatCurrency(
                  info.row.original.prizeAmount || 0,
                  info.row.original.currency
                )}
              </span>
            </div>
          ) : (
            <span className='text-gray-500 text-sm'>-</span>
          ),
      }),
      columnHelper.display({
        id: 'actions',
        header: t('common.actions'),
        cell: info => (
          <div className='flex items-center space-x-1'>
            <Button
              variant='ghost'
              size='sm'
              onClick={() => handleViewTicket(info.row.original)}
              className='h-8 w-8 p-0'
            >
              <Eye className='h-3 w-3' />
            </Button>
            <Button
              variant='ghost'
              size='sm'
              onClick={() => handleDownloadTicket(info.row.original)}
              className='h-8 w-8 p-0'
            >
              <Download className='h-3 w-3' />
            </Button>
            <Button
              variant='ghost'
              size='sm'
              onClick={() => handleDeleteTicket(info.row.original)}
              className='h-8 w-8 p-0 text-red-600 hover:text-red-700'
            >
              <Trash2 className='h-3 w-3' />
            </Button>
          </div>
        ),
      }),
    ],
    [t, columnHelper]
  );

  // Optimized table instance
  const table = useReactTable({
    data: enhancedTickets,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    state: {
      globalFilter,
      pagination: {
        pageIndex: 0,
        pageSize: 10,
      },
    },
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: 'includesString',
    initialState: {
      pagination: {
        pageSize: 10,
      },
    },
  });

  // Helper functions are now imported from api/functions.ts

  // Analytics functions are now imported from api/functions.ts

  // Event handlers (memoized for performance)
  const handleViewTicket = useCallback((ticket: EnhancedTicket) => {
    setSelectedTicket(ticket);
    setShowTicketDetails(true);
  }, []);

  const handleDownloadTicket = useCallback(
    async (ticket: EnhancedTicket) => {
      downloadTicketMutation.mutate(ticket.id);
    },
    [downloadTicketMutation]
  );

  const handleDeleteTicket = useCallback(
    async (ticket: EnhancedTicket) => {
      if (!confirm(t('profile.confirmDelete'))) return;
      deleteTicketMutation.mutate(ticket.id);
    },
    [t, deleteTicketMutation]
  );

  const handleBecomeVendor = useCallback(() => {
    router.push('/vendor-application');
  }, [router]);

  if (!mounted) return null;

  const isDark = theme === 'dark';
  const winningTickets = userTickets.filter(ticket => ticket.isWinner);

  if (loading || redirecting) {
    return (
      <div className='min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center'>
        <div className='text-center'>
          <div className='animate-spin rounded-full h-16 w-16 border-b-2 border-orange-500 mx-auto mb-4'></div>
          <p className='text-gray-600 dark:text-gray-300'>
            {redirecting ? t('common.redirecting') : t('common.loading')}
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className='min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center'>
        <div className='text-center'>
          <h1 className='text-2xl font-bold text-gray-900 dark:text-white mb-4'>
            {t('profile.accessDenied')}
          </h1>
          <p className='text-gray-600 dark:text-gray-300 mb-6'>
            {t('profile.pleaseLogin')}
          </p>
          <Button onClick={() => router.push('/')}>{t('common.goHome')}</Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className='min-h-screen bg-gradient-to-br from-gray-50 via-white to-orange-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800'>
        {/* Desktop Header */}
        <DesktopHeader
          isDark={isDark}
          onThemeToggle={() => setTheme(isDark ? 'light' : 'dark')}
        />

        {/* Mobile Navigation */}
        <MobileNavigation
          isDark={isDark}
          mobileMenuOpen={mobileMenuOpen}
          setMobileMenuOpen={setMobileMenuOpen}
          onThemeToggle={() => setTheme(isDark ? 'light' : 'dark')}
        />

        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pt-24'>
          {/* Header with Back Button and Vendor Application */}
          <div className='mb-8 flex flex-col sm:flex-row sm:justify-between sm:items-center space-y-4 sm:space-y-0'>
            <Button
              variant='ghost'
              onClick={() => router.back()}
              className='flex items-center space-x-2 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white self-start'
            >
              <ArrowLeft className='h-4 w-4' />
              <span>{t('common.back')}</span>
            </Button>

            {/* Vendor Application Button */}
            {user.role === 'USER' && (
              <div>
                {!vendorApplication ? (
                  <Button
                    onClick={handleBecomeVendor}
                    className='bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white'
                  >
                    🏢 {t('profile.applyToBeVendor')}
                  </Button>
                ) : vendorApplication.status === 'PENDING' ? (
                  <Button
                    disabled
                    className='bg-blue-500 text-white cursor-not-allowed'
                  >
                    <Clock className='w-4 h-4 mr-2' />
                    {t('profile.applicationUnderReview')}
                  </Button>
                ) : vendorApplication.status === 'APPROVED' ? (
                  <Button
                    onClick={() => router.push('/dashboard')}
                    className='bg-green-500 hover:bg-green-600 text-white'
                  >
                    <CheckCircle className='w-4 h-4 mr-2' />
                    {t('profile.accessVendorDashboard')}
                  </Button>
                ) : (
                  <Button
                    onClick={handleBecomeVendor}
                    className='bg-red-500 hover:bg-red-600 text-white'
                  >
                    <XCircle className='w-4 h-4 mr-2' />
                    {t('profile.reapplyAsVendor')}
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* Profile Header */}
          <Card className='mb-8'>
            <CardContent className='p-6'>
              <div className='flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-6'>
                <Avatar className='h-24 w-24'>
                  <AvatarFallback className='bg-gradient-to-r from-orange-500 to-red-500 text-white text-2xl font-bold'>
                    {getInitials(user.firstName, user.lastName)}
                  </AvatarFallback>
                </Avatar>
                <div className='flex-1 text-center sm:text-left'>
                  <h1 className='text-3xl font-bold text-gray-900 dark:text-white mb-2'>
                    {user.firstName} {user.lastName}
                  </h1>
                  <p className='text-gray-600 dark:text-gray-300 text-lg mb-1'>
                    {user.email}
                  </p>
                  <div className='flex flex-wrap justify-center sm:justify-start gap-2'>
                    <Badge variant='secondary'>{user.role}</Badge>
                    <Badge variant='outline'>
                      {t('profile.memberSince')}:{' '}
                      {formatDetailedDate(user.createdAt)}
                    </Badge>
                  </div>
                </div>
                <div className='flex flex-col items-center space-y-2'>
                  <div className='text-center'>
                    <div className='text-2xl font-bold text-orange-500'>
                      {statistics.currentStreak}
                    </div>
                    <div className='text-sm text-gray-500'>
                      {t('profile.dayStreak')}
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Performance-Optimized Statistics Grid */}
          <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6 mb-8'>
            <StatsCard
              title={t('profile.totalTickets')}
              value={statistics.totalTickets}
              icon={<Gamepad2 className='h-4 w-4 text-blue-500' />}
              subtitle={`${statistics.recentTickets} ${t('profile.thisMonth')}`}
            />
            <StatsCard
              title={t('profile.totalSpent')}
              value={formatCurrency(statistics.totalSpent)}
              icon={<DollarSign className='h-4 w-4 text-red-500' />}
              subtitle={`${t('profile.avgPerTicket')}: ${formatCurrency(statistics.averageTicketPrice)}`}
            />
            <StatsCard
              title={t('profile.totalWinnings')}
              value={formatCurrency(statistics.totalWinnings)}
              icon={<Trophy className='h-4 w-4 text-yellow-500' />}
              subtitle={`${statistics.winningTickets} ${t('profile.winningTickets')}`}
            />
            <StatsCard
              title={t('profile.winRate')}
              value={`${statistics.winRate.toFixed(1)}%`}
              icon={<TrendingUp className='h-4 w-4 text-green-500' />}
              subtitle={t('profile.successRate')}
            />
            <StatsCard
              title={t('profile.netResult')}
              value={formatCurrency(statistics.netProfit)}
              icon={<Gift className='h-4 w-4 text-purple-500' />}
              subtitle={
                statistics.netProfit >= 0
                  ? t('profile.profit')
                  : t('profile.loss')
              }
            />
            <StatsCard
              title={t('profile.uniqueGames')}
              value={statistics.uniqueGames}
              icon={<Star className='h-4 w-4 text-orange-500' />}
              subtitle={`${t('profile.favoriteCategory')}: ${statistics.favoriteCategory}`}
            />
          </div>

          {/* Performance-Optimized Main Content Tabs */}
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className='space-y-6'
          >
            <TabsList className='grid w-full grid-cols-1 sm:grid-cols-3'>
              <TabsTrigger
                value='tickets'
                className='flex items-center space-x-2'
              >
                <Gamepad2 className='h-4 w-4' />
                <span>{t('profile.myTickets')}</span>
              </TabsTrigger>
              <TabsTrigger
                value='awards'
                className='flex items-center space-x-2'
              >
                <Award className='h-4 w-4' />
                <span>{t('profile.awards')}</span>
              </TabsTrigger>
              <TabsTrigger
                value='analytics'
                className='flex items-center space-x-2'
              >
                <TrendingUp className='h-4 w-4' />
                <span>{t('profile.analytics')}</span>
              </TabsTrigger>
            </TabsList>

            {/* Tickets Tab - Optimized Table */}
            <TabsContent value='tickets' className='space-y-6'>
              <Card>
                <CardHeader>
                  <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0'>
                    <div>
                      <CardTitle className='flex items-center space-x-2'>
                        <Gamepad2 className='h-5 w-5' />
                        <span>{t('profile.ticketHistory')}</span>
                      </CardTitle>
                      <CardDescription>
                        {t('profile.manageYourTickets')}
                      </CardDescription>
                    </div>
                    <div className='flex items-center space-x-2'>
                      <div className='relative'>
                        <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400' />
                        <Input
                          placeholder={t('profile.searchTickets')}
                          value={globalFilter ?? ''}
                          onChange={event =>
                            setGlobalFilter(String(event.target.value))
                          }
                          className='pl-10 w-full sm:w-80'
                        />
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {ticketsLoading ? (
                    <div className='flex items-center justify-center py-8'>
                      <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500'></div>
                    </div>
                  ) : enhancedTickets.length === 0 ? (
                    <div className='text-center py-12'>
                      <Gamepad2 className='mx-auto h-12 w-12 text-gray-400 mb-4' />
                      <h3 className='text-lg font-medium text-gray-900 dark:text-white mb-2'>
                        {t('profile.noTickets')}
                      </h3>
                      <p className='text-gray-500 dark:text-gray-400 mb-6'>
                        {t('profile.noTicketsDescription')}
                      </p>
                      <Button onClick={() => router.push('/games')}>
                        {t('profile.browseGames')}
                      </Button>
                    </div>
                  ) : (
                    <div className='space-y-4'>
                      <div className='overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700'>
                        <table className='w-full'>
                          <thead className='bg-gray-50 dark:bg-gray-800'>
                            {table.getHeaderGroups().map(headerGroup => (
                              <tr key={headerGroup.id}>
                                {headerGroup.headers.map(header => (
                                  <th
                                    key={header.id}
                                    className='text-left p-3 font-medium text-gray-900 dark:text-white text-sm'
                                  >
                                    {header.isPlaceholder
                                      ? null
                                      : flexRender(
                                          header.column.columnDef.header,
                                          header.getContext()
                                        )}
                                  </th>
                                ))}
                              </tr>
                            ))}
                          </thead>
                          <tbody>
                            {table.getRowModel().rows.map(row => (
                              <VirtualizedTableRow
                                key={row.id}
                                row={row}
                                onViewTicket={handleViewTicket}
                                onDownloadTicket={handleDownloadTicket}
                                onDeleteTicket={handleDeleteTicket}
                              />
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {/* Optimized Pagination */}
                      <div className='flex items-center justify-between'>
                        <div className='text-sm text-gray-500 dark:text-gray-400'>
                          {t('profile.showing')}{' '}
                          {table.getState().pagination.pageIndex *
                            table.getState().pagination.pageSize +
                            1}{' '}
                          {t('profile.to')}{' '}
                          {Math.min(
                            (table.getState().pagination.pageIndex + 1) *
                              table.getState().pagination.pageSize,
                            table.getFilteredRowModel().rows.length
                          )}{' '}
                          {t('profile.of')}{' '}
                          {table.getFilteredRowModel().rows.length}
                        </div>
                        <div className='flex items-center space-x-2'>
                          <Button
                            variant='outline'
                            size='sm'
                            onClick={() => table.previousPage()}
                            disabled={!table.getCanPreviousPage()}
                          >
                            {t('common.previous')}
                          </Button>
                          <Button
                            variant='outline'
                            size='sm'
                            onClick={() => table.nextPage()}
                            disabled={!table.getCanNextPage()}
                          >
                            {t('common.next')}
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Awards Tab - Optimized Grid */}
            <TabsContent value='awards' className='space-y-6'>
              <Card>
                <CardHeader>
                  <CardTitle className='flex items-center space-x-2'>
                    <Trophy className='h-5 w-5 text-yellow-500' />
                    <span>{t('profile.myAwards')}</span>
                  </CardTitle>
                  <CardDescription>
                    {t('profile.yourWinningsAndAchievements')}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {winningTickets.length === 0 ? (
                    <div className='text-center py-12'>
                      <Trophy className='mx-auto h-12 w-12 text-gray-400 mb-4' />
                      <h3 className='text-lg font-medium text-gray-900 dark:text-white mb-2'>
                        {t('profile.noAwards')}
                      </h3>
                      <p className='text-gray-500 dark:text-gray-400 mb-6'>
                        {t('profile.keepPlayingToWin')}
                      </p>
                      <Button onClick={() => router.push('/games')}>
                        {t('profile.playNow')}
                      </Button>
                    </div>
                  ) : (
                    <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'>
                      {winningTickets.map(ticket => {
                        const game = userGames.find(
                          g => g.id === ticket.gameId
                        );
                        return (
                          <AwardsCard
                            key={ticket.id}
                            ticket={ticket as EnhancedTicket}
                            game={game}
                            formatDetailedDate={formatDetailedDate}
                            formatCurrency={formatCurrency}
                          />
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Analytics Tab - Lazy Loaded */}
            <TabsContent value='analytics' className='space-y-6'>
              <Suspense
                fallback={
                  <div className='flex items-center justify-center py-12'>
                    <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500'></div>
                  </div>
                }
              >
                <AdvancedAnalytics
                  statistics={statistics}
                  userTickets={userTickets}
                  userGames={userGames}
                  formatCurrency={formatCurrency}
                  formatDate={formatDate}
                />
              </Suspense>
            </TabsContent>
          </Tabs>
        </div>

        {/* Lazy Loaded Ticket Details Dialog */}
        {showTicketDetails && selectedTicket && (
          <Suspense
            fallback={
              <div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
                <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-white'></div>
              </div>
            }
          >
            <TicketDetailsDialog
              ticket={selectedTicket}
              open={showTicketDetails}
              onOpenChange={setShowTicketDetails}
              onDownload={handleDownloadTicket}
              formatCurrency={formatCurrency}
              formatDate={formatDate}
            />
          </Suspense>
        )}
      </div>

      {/* Footer */}
      <Footer isDark={isDark} />
    </>
  );
};
