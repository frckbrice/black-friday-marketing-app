'use client';

import { GamificationDashboard } from '@/components/features/gamification';
import OrderHistory from '@/components/features/orders/components/OrderHistory';
import { LiveNotifications } from '@/components/features/realtime/components/live-notifications';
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  useUserGames,
  useUserTickets,
  useVendorApplication,
} from '@/hooks/useApi';
import { useAuth } from '@/lib/contexts/AuthContext';
import { LotteryGame, LotteryTicket } from '@/types';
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
  Bell,
  Calendar,
  CheckCircle,
  Clock,
  DollarSign,
  Download,
  Eye,
  Gamepad2,
  Gift,
  MessageSquare,
  MoreHorizontal,
  Package,
  Search,
  Star,
  Trash2,
  TrendingUp,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

// Enhanced ticket type with game info
interface EnhancedTicket extends LotteryTicket {
  game?: LotteryGame;
  formattedPrice?: string;
  formattedPurchaseDate?: string;
  statusColor?: string;
}

/**
 * Enhanced Profile Page - PRODUCTION READY
 *
 * Features:
 * - Real database integration via Firebase Firestore
 * - Sample data only shown in development mode when no real data exists
 * - Complete ticket management with TanStack Table
 * - Awards section with real winnings data
 * - Advanced analytics from real user data
 * - Proper empty states for no data scenarios
 * - Performance optimized with React.memo and useMemo
 * - Full internationalization support
 * - Responsive design and accessibility
 */
export const EnhancedProfilePage = () => {
  const { user, loading } = useAuth();
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mounted, setMounted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('tickets');
  const [globalFilter, setGlobalFilter] = useState('');
  const [debouncedFilter, setDebouncedFilter] = useState('');
  const [selectedTicket, setSelectedTicket] = useState<EnhancedTicket | null>(
    null
  );
  const [showTicketDetails, setShowTicketDetails] = useState(false);
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Data fetching with error handling
  const {
    data: userTickets = [],
    isLoading: ticketsLoading,
    error: ticketsError,
    refetch: refetchTickets,
  } = useUserTickets(user?.id || '');

  const {
    data: userGames = [],
    isLoading: gamesLoading,
    error: gamesError,
  } = useUserGames(user?.id || '');

  const {
    data: vendorApplication,
    isLoading: vendorLoading,
    error: vendorError,
  } = useVendorApplication(user?.id || '');

  // Handle mounted state for theme
  useEffect(() => {
    setMounted(true);
  }, []);

  // Debounced search to prevent excessive filtering
  useEffect(() => {
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }

    debounceTimeoutRef.current = setTimeout(() => {
      setDebouncedFilter(globalFilter);
    }, 300);

    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, [globalFilter]);

  // Handle URL parameter for tab selection
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (
      tabParam &&
      [
        'tickets',
        'orders',
        'notifications',
        'messages',
        'awards',
        'analytics',
      ].includes(tabParam)
    ) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  // Debug logging (can be removed in production)
  // // console.log('Profile Debug:', {
  //   userId: user?.id,
  //   userTickets,
  //   userGames,
  //   ticketsLoading,
  //   user: user,
  //   enhancedTickets: userTickets.map(ticket => {
  //     const game = userGames.find(g => g.id === ticket.gameId);
  //     return { ...ticket, game };
  //   })
  // });

  // Move this up, before useMemo
  const winningTickets = userTickets.filter(ticket => ticket.isWinner);

  // Enhanced data processing - PRODUCTION: Only real database data
  const enhancedTickets: EnhancedTicket[] = useMemo(() => {
    // Handle loading state
    if (ticketsLoading) {
      return [];
    }

    // Handle error state
    if (ticketsError) {
      console.error('Error loading tickets:', ticketsError);
      return [];
    }

    // PRODUCTION & REAL DATA: Only return real database data
    return userTickets.map(ticket => {
      const game = userGames.find(g => g.id === ticket.gameId);
      return {
        ...ticket,
        game,
        formattedPrice: formatCurrency(ticket.price, ticket.currency),
        formattedPurchaseDate: formatDate(ticket.purchaseDate),
        statusColor: getStatusColor(ticket.status),
      };
    });
  }, [userTickets, userGames, ticketsLoading, ticketsError]);

  // Statistics calculations
  const statistics = useMemo(() => {
    const totalTickets = enhancedTickets?.length || 0;
    const totalSpent =
      enhancedTickets?.reduce((sum, ticket) => sum + (ticket.price || 0), 0) ||
      0;
    const winningTicketsCount =
      enhancedTickets?.filter(ticket => ticket.isWinner).length || 0;
    const totalWinnings =
      enhancedTickets
        ?.filter(ticket => ticket.isWinner)
        .reduce((sum, ticket) => sum + (ticket.prizeAmount || 0), 0) || 0;
    const uniqueGames =
      new Set(enhancedTickets?.map(ticket => ticket.gameId)).size || 0;
    const winRate =
      totalTickets > 0 ? (winningTicketsCount / totalTickets) * 100 : 0;
    const avgTicketPrice = totalTickets > 0 ? totalSpent / totalTickets : 0;
    const recentTickets =
      enhancedTickets?.filter(
        ticket => ticket.purchaseDate > Date.now() - 30 * 24 * 60 * 60 * 1000 // Last 30 days
      ).length || 0;

    return {
      totalTickets,
      totalSpent,
      totalWinnings,
      uniqueGames,
      winningTickets: winningTicketsCount,
      winRate,
      avgTicketPrice,
      recentTickets,
      netProfit: totalWinnings - totalSpent,
      favoriteCategory: getMostPlayedCategory(),
      currentStreak: getCurrentStreak(),
      bestMonth: getBestMonth(),
    };
  }, [enhancedTickets]); // Use enhancedTickets as dependency

  // Column helper for TanStack Table
  const columnHelper = createColumnHelper<EnhancedTicket>();

  const columns = [
    columnHelper.accessor('ticketNumber', {
      header: t('profile.ticketNumber'),
      cell: info => (
        <div className='font-mono font-medium'>{info.getValue()}</div>
      ),
    }),
    columnHelper.accessor('game.title', {
      header: t('profile.game'),
      cell: info => (
        <div className='max-w-xs'>
          <div className='font-medium truncate'>
            {info.getValue() || t('profile.unknownGame')}
          </div>
          <div className='text-sm text-gray-500 truncate'>
            {info.row.original.game?.category?.name}
          </div>
        </div>
      ),
    }),
    columnHelper.accessor('formattedPurchaseDate', {
      header: t('profile.purchaseDate'),
      cell: info => <div className='text-sm'>{info.getValue()}</div>,
    }),
    columnHelper.accessor('formattedPrice', {
      header: t('profile.price'),
      cell: info => <div className='font-medium'>{info.getValue()}</div>,
    }),
    columnHelper.accessor('status', {
      header: t('profile.status'),
      cell: info => (
        <Badge
          variant={info.row.original.statusColor as any}
          className='capitalize'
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
            <span className='font-medium text-green-600'>
              {formatCurrency(
                info.row.original.prizeAmount || 0,
                info.row.original.currency
              )}
            </span>
          </div>
        ) : (
          <span className='text-gray-500'>-</span>
        ),
    }),
    columnHelper.display({
      id: 'actions',
      header: t('common.actions'),
      cell: info => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant='ghost' className='h-8 w-8 p-0'>
              <MoreHorizontal className='h-4 w-4' />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end'>
            <DropdownMenuItem
              onClick={() => handleViewTicket(info.row.original)}
            >
              <Eye className='mr-2 h-4 w-4' />
              {t('profile.viewDetails')}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => handleDownloadTicket(info.row.original)}
            >
              <Download className='mr-2 h-4 w-4' />
              {t('profile.download')}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => handleDeleteTicket(info.row.original)}
              className='text-red-600'
            >
              <Trash2 className='mr-2 h-4 w-4' />
              {t('profile.delete')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    }),
  ];

  const table = useReactTable({
    data: enhancedTickets || [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    state: {
      globalFilter: debouncedFilter,
    },
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: 'includesString',
  });

  // Helper functions
  function formatDate(timestamp: number) {
    return new Date(timestamp).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }

  function formatCurrency(amount: number, currency = 'USD') {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
    }).format(amount);
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'valid':
        return 'default';
      case 'used':
        return 'secondary';
      case 'expired':
        return 'destructive';
      case 'cancelled':
        return 'outline';
      default:
        return 'default';
    }
  }

  function getStatusVariant(status: string) {
    switch (status) {
      case 'won':
        return 'default';
      case 'lost':
        return 'destructive';
      case 'pending':
        return 'secondary';
      case 'valid':
        return 'default';
      case 'used':
        return 'secondary';
      case 'expired':
        return 'destructive';
      case 'cancelled':
        return 'outline';
      default:
        return 'default';
    }
  }

  function getInitials(firstName: string, lastName: string) {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  }

  function getMostPlayedCategory() {
    const categoryCounts: Record<string, number> = {};
    enhancedTickets?.forEach(ticket => {
      if (ticket.game?.category?.name) {
        categoryCounts[ticket.game.category.name] =
          (categoryCounts[ticket.game.category.name] || 0) + 1;
      }
    });

    const entries = Object.entries(categoryCounts);
    if (entries.length === 0) return 'N/A';

    const mostPlayed = entries.reduce((a, b) => (a[1] > b[1] ? a : b));
    return mostPlayed[0] || 'N/A';
  }

  function getCurrentStreak() {
    // Calculate current playing streak (consecutive days with ticket purchases)
    const sortedTickets = [...enhancedTickets]?.sort(
      (a, b) => b.purchaseDate - a.purchaseDate
    );
    let streak = 0;
    let currentDate = new Date();

    for (const ticket of sortedTickets) {
      const ticketDate = new Date(ticket.purchaseDate);
      const daysDiff = Math.floor(
        (currentDate.getTime() - ticketDate?.getTime()) / (1000 * 60 * 60 * 24)
      );

      if (daysDiff === streak) {
        streak++;
      } else {
        break;
      }
    }

    return streak;
  }

  function getBestMonth() {
    const monthlyWinnings: Record<string, number> = {};

    enhancedTickets
      .filter(ticket => ticket.isWinner)
      .forEach(ticket => {
        const month = new Date(ticket.purchaseDate).toLocaleDateString(
          undefined,
          {
            year: 'numeric',
            month: 'long',
          }
        );
        monthlyWinnings[month] =
          (monthlyWinnings[month] || 0) + (ticket.prizeAmount || 0);
      });

    const entries = Object.entries(monthlyWinnings);
    if (entries.length === 0) return 'N/A';

    const bestMonth = entries.reduce((a, b) => (a[1] > b[1] ? a : b));
    return bestMonth[0] || 'N/A';
  }

  // Event handlers
  const handleViewTicket = useCallback((ticket: EnhancedTicket) => {
    setSelectedTicket(ticket);
    setShowTicketDetails(true);
  }, []);

  const handleDownloadTicket = useCallback(
    async (ticket: EnhancedTicket) => {
      try {
        // Generate PDF ticket
        const response = await fetch(`/api/tickets/${ticket.id}/download`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        });

        if (!response.ok) throw new Error('Download failed');

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ticket-${ticket.ticketNumber}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);

        toast.success(t('profile.downloadSuccess'));
      } catch (error) {
        toast.error(t('profile.downloadError'));
      }
    },
    [t]
  );

  const handleDeleteTicket = useCallback(
    async (ticket: EnhancedTicket) => {
      if (!confirm(t('profile.confirmDelete'))) return;

      try {
        const response = await fetch(`/api/tickets/${ticket.id}`, {
          method: 'DELETE',
        });

        if (!response.ok) throw new Error('Delete failed');

        refetchTickets();
        toast.success(t('profile.deleteSuccess'));
      } catch (error) {
        toast.error(t('profile.deleteError'));
      }
    },
    [t, refetchTickets]
  );

  const handleBecomeVendor = () => {
    router.push('/vendor-application');
  };

  if (!mounted) return null;

  const isDark = theme === 'dark';

  if (loading) {
    return (
      <div className='min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center'>
        <div className='text-center'>
          <div className='animate-spin rounded-full h-16 w-16 border-b-2 border-orange-500 mx-auto mb-4'></div>
          <p className='text-gray-600 dark:text-gray-300'>
            {t('common.loading')}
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
          <p className='text-gray-600 dark:text-gray-300'>
            {t('profile.pleaseLogin')}
          </p>
          <Button onClick={() => router.push('/')} className='mt-4'>
            {t('common.goHome')}
          </Button>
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

        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 pt-16 sm:pt-24'>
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
                      {t('profile.memberSince')}: {formatDate(user.createdAt)}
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

          {/* Statistics Grid */}
          <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4 mb-6 sm:mb-8'>
            <Card className='hover:shadow-lg transition-shadow'>
              <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-1 sm:pb-2'>
                <CardTitle className='text-xs sm:text-sm font-medium'>
                  {t('profile.totalTickets')}
                </CardTitle>
                <Gamepad2 className='h-3 w-3 sm:h-4 sm:w-4 text-blue-500' />
              </CardHeader>
              <CardContent className='p-3 sm:p-6'>
                <div className='text-lg sm:text-2xl font-bold'>
                  {statistics.totalTickets}
                </div>
                <p className='text-xs text-muted-foreground hidden sm:block'>
                  {statistics.recentTickets} {t('profile.thisMonth')}
                </p>
              </CardContent>
            </Card>

            <Card className='hover:shadow-lg transition-shadow'>
              <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-1 sm:pb-2'>
                <CardTitle className='text-xs sm:text-sm font-medium'>
                  {t('profile.totalSpent')}
                </CardTitle>
                <DollarSign className='h-3 w-3 sm:h-4 sm:w-4 text-red-500' />
              </CardHeader>
              <CardContent className='p-3 sm:p-6'>
                <div className='text-lg sm:text-2xl font-bold'>
                  {formatCurrency(statistics.totalSpent)}
                </div>
                <p className='text-xs text-muted-foreground hidden sm:block'>
                  {t('profile.avgPerTicket')}:{' '}
                  {formatCurrency(statistics.avgTicketPrice)}
                </p>
              </CardContent>
            </Card>

            <Card className='hover:shadow-lg transition-shadow'>
              <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-1 sm:pb-2'>
                <CardTitle className='text-xs sm:text-sm font-medium'>
                  {t('profile.totalWinnings')}
                </CardTitle>
                <Trophy className='h-3 w-3 sm:h-4 sm:w-4 text-yellow-500' />
              </CardHeader>
              <CardContent className='p-3 sm:p-6'>
                <div className='text-lg sm:text-2xl font-bold text-green-600'>
                  {formatCurrency(statistics.totalWinnings)}
                </div>
                <p className='text-xs text-muted-foreground hidden sm:block'>
                  {statistics.winningTickets} {t('profile.winningTickets')}
                </p>
              </CardContent>
            </Card>

            <Card className='hover:shadow-lg transition-shadow'>
              <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-1 sm:pb-2'>
                <CardTitle className='text-xs sm:text-sm font-medium'>
                  {t('profile.winRate')}
                </CardTitle>
                <TrendingUp className='h-3 w-3 sm:h-4 sm:w-4 text-green-500' />
              </CardHeader>
              <CardContent className='p-3 sm:p-6'>
                <div className='text-lg sm:text-2xl font-bold'>
                  {statistics.winRate.toFixed(1)}%
                </div>
                <p className='text-xs text-muted-foreground hidden sm:block'>
                  {t('profile.successRate')}
                </p>
              </CardContent>
            </Card>

            <Card className='hover:shadow-lg transition-shadow'>
              <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-1 sm:pb-2'>
                <CardTitle className='text-xs sm:text-sm font-medium'>
                  {t('profile.netResult')}
                </CardTitle>
                <Gift className='h-3 w-3 sm:h-4 sm:w-4 text-purple-500' />
              </CardHeader>
              <CardContent className='p-3 sm:p-6'>
                <div
                  className={`text-lg sm:text-2xl font-bold ${statistics.netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}
                >
                  {formatCurrency(statistics.netProfit)}
                </div>
                <p className='text-xs text-muted-foreground hidden sm:block'>
                  {statistics.netProfit >= 0
                    ? t('profile.profit')
                    : t('profile.loss')}
                </p>
              </CardContent>
            </Card>

            <Card className='hover:shadow-lg transition-shadow'>
              <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-1 sm:pb-2'>
                <CardTitle className='text-xs sm:text-sm font-medium'>
                  {t('profile.uniqueGames')}
                </CardTitle>
                <Star className='h-3 w-3 sm:h-4 sm:w-4 text-orange-500' />
              </CardHeader>
              <CardContent className='p-3 sm:p-6'>
                <div className='text-lg sm:text-2xl font-bold'>
                  {statistics.uniqueGames}
                </div>
                <p className='text-xs text-muted-foreground hidden sm:block'>
                  {t('profile.favoriteCategory')}: {statistics.favoriteCategory}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Main Content Tabs */}
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className='space-y-6'
          >
            <TabsList className='grid w-full grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1'>
              <TabsTrigger value='tickets' className='text-xs sm:text-sm'>
                <Gamepad2 className='mr-1 h-3 w-3 sm:mr-2 sm:h-4 sm:w-4' />
                <span className='hidden sm:inline'>
                  {t('profile.myTickets')}
                </span>
                <span className='sm:hidden'>{t('profile.tickets')}</span>
              </TabsTrigger>
              <TabsTrigger value='orders' className='text-xs sm:text-sm'>
                <Package className='mr-1 h-3 w-3 sm:mr-2 sm:h-4 sm:w-4' />
                <span className='hidden sm:inline'>
                  {t('profile.myOrders')}
                </span>
                <span className='sm:hidden'>{t('profile.orders')}</span>
              </TabsTrigger>
              <TabsTrigger value='notifications' className='text-xs sm:text-sm'>
                <Bell className='mr-1 h-3 w-3 sm:mr-2 sm:h-4 sm:w-4' />
                <span className='hidden sm:inline'>
                  {t('profile.notifications')}
                </span>
                <span className='sm:hidden'>{t('profile.notifications')}</span>
              </TabsTrigger>
              <TabsTrigger value='messages' className='text-xs sm:text-sm'>
                <MessageSquare className='mr-1 h-3 w-3 sm:mr-2 sm:h-4 sm:w-4' />
                <span className='hidden sm:inline'>
                  {t('profile.messages')}
                </span>
                <span className='sm:hidden'>{t('profile.messages')}</span>
              </TabsTrigger>
              <TabsTrigger value='awards' className='text-xs sm:text-sm'>
                <Award className='mr-1 h-3 w-3 sm:mr-2 sm:h-4 sm:w-4' />
                <span className='hidden sm:inline'>{t('profile.awards')}</span>
                <span className='sm:hidden'>{t('profile.awards')}</span>
              </TabsTrigger>
              <TabsTrigger value='analytics' className='text-xs sm:text-sm'>
                <TrendingUp className='mr-1 h-3 w-3 sm:mr-2 sm:h-4 sm:w-4' />
                <span className='hidden sm:inline'>
                  {t('profile.analytics')}
                </span>
                <span className='sm:hidden'>{t('profile.analytics')}</span>
              </TabsTrigger>
            </TabsList>

            {/* Tickets Tab */}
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
                  ) : ticketsError ? (
                    <div className='text-center py-12'>
                      <XCircle className='mx-auto h-12 w-12 text-red-400 mb-4' />
                      <h3 className='text-lg font-medium text-gray-900 dark:text-white mb-2'>
                        {t('profile.errorLoadingTickets')}
                      </h3>
                      <p className='text-gray-500 dark:text-gray-400 mb-6'>
                        {t('profile.tryAgainLater')}
                      </p>
                      <Button onClick={() => refetchTickets()}>
                        {t('profile.retry')}
                      </Button>
                    </div>
                  ) : !ticketsLoading && enhancedTickets.length === 0 ? (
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
                      {/* Desktop Table */}
                      <div className='hidden sm:block overflow-x-auto'>
                        <table className='w-full'>
                          <thead>
                            {table.getHeaderGroups().map(headerGroup => (
                              <tr key={headerGroup.id}>
                                {headerGroup.headers.map(header => (
                                  <th
                                    key={header.id}
                                    className='text-left p-3 font-medium text-gray-900 dark:text-white border-b text-sm'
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
                              <tr
                                key={row.id}
                                className='hover:bg-gray-50 dark:hover:bg-gray-800/50'
                              >
                                {row.getVisibleCells().map(cell => (
                                  <td
                                    key={cell.id}
                                    className='p-3 border-b text-sm'
                                  >
                                    {flexRender(
                                      cell.column.columnDef.cell,
                                      cell.getContext()
                                    )}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {/* Mobile Cards */}
                      <div className='sm:hidden space-y-3'>
                        {table.getRowModel().rows.map(row => {
                          const ticket = row.original;
                          return (
                            <Card key={row.id} className='p-4'>
                              <div className='space-y-3'>
                                <div className='flex justify-between items-start'>
                                  <div className='flex-1'>
                                    <div className='font-mono font-medium text-sm'>
                                      {ticket.ticketNumber}
                                    </div>
                                    <div className='text-xs text-gray-500 mt-1'>
                                      {t('profile.ticketNumber')}
                                    </div>
                                  </div>
                                  <Badge
                                    variant={getStatusVariant(ticket.status)}
                                  >
                                    {ticket.status}
                                  </Badge>
                                </div>

                                <div>
                                  <div className='font-medium text-sm'>
                                    {ticket.game?.title ||
                                      t('profile.unknownGame')}
                                  </div>
                                  <div className='text-xs text-gray-500'>
                                    {t('profile.game')}
                                  </div>
                                </div>

                                <div className='grid grid-cols-2 gap-4'>
                                  <div>
                                    <div className='text-sm font-medium'>
                                      {ticket.formattedPurchaseDate}
                                    </div>
                                    <div className='text-xs text-gray-500'>
                                      {t('profile.purchaseDate')}
                                    </div>
                                  </div>
                                  <div>
                                    <div className='text-sm font-medium'>
                                      {ticket.formattedPrice}
                                    </div>
                                    <div className='text-xs text-gray-500'>
                                      {t('profile.price')}
                                    </div>
                                  </div>
                                </div>

                                <div className='flex justify-between items-center pt-2 border-t'>
                                  <div className='text-xs text-gray-500'>
                                    {t('profile.result')}:{' '}
                                    {ticket.isWinner
                                      ? t('profile.winner')
                                      : t('profile.notWinner')}
                                  </div>
                                  <div className='flex space-x-2'>
                                    <Button
                                      variant='outline'
                                      size='sm'
                                      onClick={() => handleViewTicket(ticket)}
                                      className='text-xs px-2 py-1'
                                    >
                                      <Eye className='h-3 w-3 mr-1' />
                                      {t('profile.viewDetails')}
                                    </Button>
                                    <Button
                                      variant='outline'
                                      size='sm'
                                      onClick={() =>
                                        handleDownloadTicket(ticket)
                                      }
                                      className='text-xs px-2 py-1'
                                    >
                                      <Download className='h-3 w-3 mr-1' />
                                      {t('profile.download')}
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            </Card>
                          );
                        })}
                      </div>

                      {/* Pagination */}
                      <div className='flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0'>
                        <div className='text-xs sm:text-sm text-gray-500 dark:text-gray-400'>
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
                            className='text-xs px-2 py-1'
                          >
                            {t('common.previous')}
                          </Button>
                          <Button
                            variant='outline'
                            size='sm'
                            onClick={() => table.nextPage()}
                            disabled={!table.getCanNextPage()}
                            className='text-xs px-2 py-1'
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

            {/* Awards Tab */}
            <TabsContent value='awards' className='space-y-6'>
              {/* Game Winnings Section */}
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
                          <Card
                            key={ticket.id}
                            className='border-yellow-200 dark:border-yellow-800'
                          >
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
                                    {formatDate(ticket.purchaseDate)}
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
                                    {formatCurrency(
                                      ticket.prizeAmount || 0,
                                      ticket.currency
                                    )}
                                  </span>
                                </div>
                                <div className='flex justify-between'>
                                  <span className='text-gray-600 dark:text-gray-400'>
                                    {t('profile.status')}:
                                  </span>
                                  <Badge
                                    variant='default'
                                    className='bg-green-500'
                                  >
                                    {ticket.claimedAt
                                      ? t('profile.claimed')
                                      : t('profile.pending')}
                                  </Badge>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Gamification Dashboard */}
              <GamificationDashboard />
            </TabsContent>

            {/* Orders Tab */}
            <TabsContent value='orders' className='space-y-6'>
              <Card>
                <CardHeader>
                  <CardTitle className='flex items-center space-x-2'>
                    <Package className='h-5 w-5' />
                    <span>{t('profile.myOrders')}</span>
                  </CardTitle>
                  <CardDescription>
                    {t('profile.manageYourOrders')}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <OrderHistory />
                </CardContent>
              </Card>
            </TabsContent>

            {/* Notifications Tab */}
            <TabsContent value='notifications' className='space-y-6'>
              <Card>
                <CardHeader>
                  <CardTitle className='flex items-center space-x-2'>
                    <Bell className='h-5 w-5' />
                    <span>{t('profile.notifications')}</span>
                  </CardTitle>
                  <CardDescription>
                    {t('profile.yourNotifications')}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <LiveNotifications maxHeight='max-h-96' />
                </CardContent>
              </Card>
            </TabsContent>

            {/* Messages Tab */}
            <TabsContent value='messages' className='space-y-6'>
              <Card>
                <CardHeader>
                  <CardTitle className='flex items-center space-x-2'>
                    <MessageSquare className='h-5 w-5' />
                    <span>{t('profile.messages')}</span>
                  </CardTitle>
                  <CardDescription>{t('profile.yourMessages')}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className='text-center py-12'>
                    <MessageSquare className='mx-auto h-12 w-12 text-gray-400 mb-4' />
                    <h3 className='text-lg font-medium text-gray-900 dark:text-white mb-2'>
                      {t('profile.noMessages')}
                    </h3>
                    <p className='text-gray-500 dark:text-gray-400 mb-6'>
                      {t('profile.noMessagesDescription')}
                    </p>
                    <Button onClick={() => router.push('/shops')}>
                      {t('profile.browseShops')}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Analytics Tab */}
            <TabsContent value='analytics' className='space-y-6'>
              <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
                <Card>
                  <CardHeader>
                    <CardTitle className='flex items-center space-x-2'>
                      <TrendingUp className='h-5 w-5' />
                      <span>{t('profile.playingTrends')}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className='space-y-4'>
                      <div className='flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg'>
                        <div>
                          <p className='font-medium'>
                            {t('profile.bestMonth')}
                          </p>
                          <p className='text-sm text-gray-600 dark:text-gray-400'>
                            {statistics.bestMonth}
                          </p>
                        </div>
                        <Calendar className='h-5 w-5 text-blue-500' />
                      </div>
                      <div className='flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg'>
                        <div>
                          <p className='font-medium'>
                            {t('profile.favoriteCategory')}
                          </p>
                          <p className='text-sm text-gray-600 dark:text-gray-400'>
                            {statistics.favoriteCategory}
                          </p>
                        </div>
                        <Star className='h-5 w-5 text-orange-500' />
                      </div>
                      <div className='flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg'>
                        <div>
                          <p className='font-medium'>
                            {t('profile.currentStreak')}
                          </p>
                          <p className='text-sm text-gray-600 dark:text-gray-400'>
                            {statistics.currentStreak} {t('profile.days')}
                          </p>
                        </div>
                        <Users className='h-5 w-5 text-green-500' />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className='flex items-center space-x-2'>
                      <DollarSign className='h-5 w-5' />
                      <span>{t('profile.financialSummary')}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className='space-y-4'>
                      <div className='flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-lg'>
                        <div>
                          <p className='font-medium text-green-800 dark:text-green-300'>
                            {t('profile.totalWinnings')}
                          </p>
                          <p className='text-lg font-bold text-green-600'>
                            {formatCurrency(statistics.totalWinnings)}
                          </p>
                        </div>
                        <Trophy className='h-6 w-6 text-green-600' />
                      </div>
                      <div className='flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/20 rounded-lg'>
                        <div>
                          <p className='font-medium text-red-800 dark:text-red-300'>
                            {t('profile.totalSpent')}
                          </p>
                          <p className='text-lg font-bold text-red-600'>
                            {formatCurrency(statistics.totalSpent)}
                          </p>
                        </div>
                        <DollarSign className='h-6 w-6 text-red-600' />
                      </div>
                      <div className='flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg'>
                        <div>
                          <p className='font-medium text-blue-800 dark:text-blue-300'>
                            {t('profile.netResult')}
                          </p>
                          <p
                            className={`text-lg font-bold ${statistics.netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}
                          >
                            {formatCurrency(statistics.netProfit)}
                          </p>
                        </div>
                        <Gift className='h-6 w-6 text-blue-600' />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Ticket Details Dialog */}
        <Dialog open={showTicketDetails} onOpenChange={setShowTicketDetails}>
          <DialogContent className='max-w-md'>
            <DialogHeader>
              <DialogTitle>{t('profile.ticketDetails')}</DialogTitle>
              <DialogDescription>
                {t('profile.detailedTicketInformation')}
              </DialogDescription>
            </DialogHeader>
            {selectedTicket && (
              <div className='space-y-4'>
                <div className='text-center p-4 bg-gray-50 dark:bg-gray-800 rounded-lg'>
                  <div className='font-mono text-lg font-bold mb-2'>
                    {selectedTicket.ticketNumber}
                  </div>
                  {selectedTicket.isWinner && (
                    <Badge className='bg-green-500'>
                      <Trophy className='mr-1 h-4 w-4' />
                      {t('profile.winner')}
                    </Badge>
                  )}
                </div>
                <div className='space-y-2'>
                  <div className='flex justify-between'>
                    <span className='text-gray-600 dark:text-gray-400'>
                      {t('profile.game')}:
                    </span>
                    <span className='font-medium'>
                      {selectedTicket.game?.title || t('profile.unknownGame')}
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-gray-600 dark:text-gray-400'>
                      {t('profile.purchaseDate')}:
                    </span>
                    <span>{selectedTicket.formattedPurchaseDate}</span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-gray-600 dark:text-gray-400'>
                      {t('profile.price')}:
                    </span>
                    <span className='font-medium'>
                      {selectedTicket.formattedPrice}
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-gray-600 dark:text-gray-400'>
                      {t('profile.status')}:
                    </span>
                    <Badge variant={selectedTicket.statusColor as any}>
                      {selectedTicket.status}
                    </Badge>
                  </div>
                  {selectedTicket.isWinner && (
                    <div className='flex justify-between'>
                      <span className='text-gray-600 dark:text-gray-400'>
                        {t('profile.prizeAmount')}:
                      </span>
                      <span className='font-bold text-green-600'>
                        {formatCurrency(
                          selectedTicket.prizeAmount || 0,
                          selectedTicket.currency
                        )}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
            <DialogFooter>
              <Button
                variant='outline'
                onClick={() => setShowTicketDetails(false)}
              >
                {t('common.close')}
              </Button>
              {selectedTicket && (
                <Button onClick={() => handleDownloadTicket(selectedTicket)}>
                  <Download className='mr-2 h-4 w-4' />
                  {t('profile.download')}
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Footer - Hidden on mobile */}
      <div className='hidden sm:block'>
        <Footer isDark={isDark} />
      </div>
    </>
  );
};
