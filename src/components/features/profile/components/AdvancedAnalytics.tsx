'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { LotteryTicket, LotteryGame } from '@/types';
import {
  Calendar,
  DollarSign,
  Star,
  TrendingUp,
  Users,
  Gift,
  Target,
  Activity,
} from 'lucide-react';
import { memo, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

interface AdvancedAnalyticsProps {
  statistics: {
    totalTickets: number;
    totalSpent: number;
    totalWinnings: number;
    uniqueGames: number;
    winningTickets: number;
    winRate: number;
    avgTicketPrice: number;
    recentTickets: number;
    netProfit: number;
    favoriteCategory: string;
    currentStreak: number;
    bestMonth: string;
  };
  userTickets: LotteryTicket[];
  userGames: LotteryGame[];
  formatCurrency: (amount: number, currency?: string) => string;
  formatDate: (timestamp: number) => string;
}

const AdvancedAnalytics = memo(
  ({
    statistics,
    userTickets,
    userGames,
    formatCurrency,
    formatDate,
  }: AdvancedAnalyticsProps) => {
    const { t } = useTranslation();

    // Advanced analytics calculations
    const advancedStats = useMemo(() => {
      const now = Date.now();
      const oneWeekAgo = now - 7 * 24 * 60 * 60 * 1000;
      const oneMonthAgo = now - 30 * 24 * 60 * 60 * 1000;
      const threeMonthsAgo = now - 90 * 24 * 60 * 60 * 1000;

      // Activity analysis
      const weeklyTickets = userTickets.filter(
        t => t.purchaseDate > oneWeekAgo
      );
      const monthlyTickets = userTickets.filter(
        t => t.purchaseDate > oneMonthAgo
      );
      const quarterlyTickets = userTickets.filter(
        t => t.purchaseDate > threeMonthsAgo
      );

      // Spending analysis
      const weeklySpent = weeklyTickets.reduce((sum, t) => sum + t.price, 0);
      const monthlySpent = monthlyTickets.reduce((sum, t) => sum + t.price, 0);
      const quarterlySpent = quarterlyTickets.reduce(
        (sum, t) => sum + t.price,
        0
      );

      // Winning analysis
      const weeklyWinnings = weeklyTickets
        .filter(t => t.isWinner)
        .reduce((sum, t) => sum + (t.prizeAmount || 0), 0);
      const monthlyWinnings = monthlyTickets
        .filter(t => t.isWinner)
        .reduce((sum, t) => sum + (t.prizeAmount || 0), 0);
      const quarterlyWinnings = quarterlyTickets
        .filter(t => t.isWinner)
        .reduce((sum, t) => sum + (t.prizeAmount || 0), 0);

      // Performance trends
      const monthlyWinRate =
        monthlyTickets.length > 0
          ? (monthlyTickets.filter(t => t.isWinner).length /
              monthlyTickets.length) *
            100
          : 0;
      const quarterlyWinRate =
        quarterlyTickets.length > 0
          ? (quarterlyTickets.filter(t => t.isWinner).length /
              quarterlyTickets.length) *
            100
          : 0;

      // Category analysis
      const categoryStats: Record<
        string,
        { tickets: number; wins: number; spent: number; winnings: number }
      > = {};
      userTickets.forEach(ticket => {
        const game = userGames.find(g => g.id === ticket.gameId);
        const category = game?.category?.name || 'Unknown';

        if (!categoryStats[category]) {
          categoryStats[category] = {
            tickets: 0,
            wins: 0,
            spent: 0,
            winnings: 0,
          };
        }

        categoryStats[category].tickets++;
        categoryStats[category].spent += ticket.price;

        if (ticket.isWinner) {
          categoryStats[category].wins++;
          categoryStats[category].winnings += ticket.prizeAmount || 0;
        }
      });

      const topCategories = Object.entries(categoryStats)
        .sort((a, b) => b[1].tickets - a[1].tickets)
        .slice(0, 3);

      // Monthly breakdown
      const monthlyBreakdown: Record<
        string,
        { tickets: number; spent: number; winnings: number }
      > = {};
      userTickets.forEach(ticket => {
        const month = new Date(ticket.purchaseDate).toLocaleDateString(
          undefined,
          {
            year: 'numeric',
            month: 'long',
          }
        );

        if (!monthlyBreakdown[month]) {
          monthlyBreakdown[month] = { tickets: 0, spent: 0, winnings: 0 };
        }

        monthlyBreakdown[month].tickets++;
        monthlyBreakdown[month].spent += ticket.price;

        if (ticket.isWinner) {
          monthlyBreakdown[month].winnings += ticket.prizeAmount || 0;
        }
      });

      const recentMonths = Object.entries(monthlyBreakdown)
        .sort((a, b) => new Date(a[0]).getTime() - new Date(b[0]).getTime())
        .slice(-6);

      return {
        weeklyTickets: weeklyTickets.length,
        monthlyTickets: monthlyTickets.length,
        quarterlyTickets: quarterlyTickets.length,
        weeklySpent,
        monthlySpent,
        quarterlySpent,
        weeklyWinnings,
        monthlyWinnings,
        quarterlyWinnings,
        monthlyWinRate,
        quarterlyWinRate,
        topCategories,
        recentMonths,
        avgDaysBetweenPlays:
          userTickets.length > 1
            ? (userTickets[0].purchaseDate -
                userTickets[userTickets.length - 1].purchaseDate) /
              (userTickets.length - 1) /
              (24 * 60 * 60 * 1000)
            : 0,
      };
    }, [userTickets, userGames]);

    return (
      <div className='space-y-6'>
        {/* Performance Overview */}
        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6'>
          <Card className='hover:shadow-lg transition-shadow'>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium'>
                {t('profile.monthlyActivity')}
              </CardTitle>
              <Activity className='h-4 w-4 text-blue-500' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold'>
                {advancedStats.monthlyTickets}
              </div>
              <p className='text-xs text-muted-foreground'>
                {formatCurrency(advancedStats.monthlySpent)}{' '}
                {t('profile.spent')}
              </p>
            </CardContent>
          </Card>

          <Card className='hover:shadow-lg transition-shadow'>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium'>
                {t('profile.monthlyWinRate')}
              </CardTitle>
              <Target className='h-4 w-4 text-green-500' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold'>
                {advancedStats.monthlyWinRate.toFixed(1)}%
              </div>
              <p className='text-xs text-muted-foreground'>
                {formatCurrency(advancedStats.monthlyWinnings)}{' '}
                {t('profile.won')}
              </p>
            </CardContent>
          </Card>

          <Card className='hover:shadow-lg transition-shadow'>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium'>
                {t('profile.playingFrequency')}
              </CardTitle>
              <Calendar className='h-4 w-4 text-purple-500' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold'>
                {advancedStats.avgDaysBetweenPlays.toFixed(1)}
              </div>
              <p className='text-xs text-muted-foreground'>
                {t('profile.daysBetweenPlays')}
              </p>
            </CardContent>
          </Card>

          <Card className='hover:shadow-lg transition-shadow'>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium'>
                {t('profile.quarterlyROI')}
              </CardTitle>
              <TrendingUp
                className={`h-4 w-4 ${advancedStats.quarterlyWinnings >= advancedStats.quarterlySpent ? 'text-green-500' : 'text-red-500'}`}
              />
            </CardHeader>
            <CardContent>
              <div
                className={`text-2xl font-bold ${advancedStats.quarterlyWinnings >= advancedStats.quarterlySpent ? 'text-green-600' : 'text-red-600'}`}
              >
                {(
                  (advancedStats.quarterlyWinnings /
                    Math.max(advancedStats.quarterlySpent, 1) -
                    1) *
                  100
                ).toFixed(1)}
                %
              </div>
              <p className='text-xs text-muted-foreground'>
                {t('profile.returnOnInvestment')}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Detailed Analytics Grid */}
        <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
          {/* Playing Trends */}
          <Card>
            <CardHeader>
              <CardTitle className='flex items-center space-x-2'>
                <TrendingUp className='h-5 w-5' />
                <span>{t('profile.playingTrends')}</span>
              </CardTitle>
              <CardDescription>
                {t('profile.yourGamingPatterns')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className='space-y-4'>
                <div className='grid grid-cols-2 gap-4'>
                  <div className='text-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg'>
                    <div className='text-lg font-bold text-blue-600'>
                      {advancedStats.weeklyTickets}
                    </div>
                    <div className='text-sm text-gray-600 dark:text-gray-400'>
                      {t('profile.thisWeek')}
                    </div>
                  </div>
                  <div className='text-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg'>
                    <div className='text-lg font-bold text-green-600'>
                      {advancedStats.monthlyTickets}
                    </div>
                    <div className='text-sm text-gray-600 dark:text-gray-400'>
                      {t('profile.thisMonth')}
                    </div>
                  </div>
                </div>

                <div className='space-y-2'>
                  <div className='flex justify-between items-center'>
                    <span className='text-sm text-gray-600 dark:text-gray-400'>
                      {t('profile.bestMonth')}:
                    </span>
                    <span className='font-semibold'>
                      {statistics.bestMonth}
                    </span>
                  </div>
                  <div className='flex justify-between items-center'>
                    <span className='text-sm text-gray-600 dark:text-gray-400'>
                      {t('profile.currentStreak')}:
                    </span>
                    <span className='font-semibold'>
                      {statistics.currentStreak} {t('profile.days')}
                    </span>
                  </div>
                  <div className='flex justify-between items-center'>
                    <span className='text-sm text-gray-600 dark:text-gray-400'>
                      {t('profile.avgFrequency')}:
                    </span>
                    <span className='font-semibold'>
                      {advancedStats.avgDaysBetweenPlays.toFixed(1)}{' '}
                      {t('profile.days')}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Financial Summary */}
          <Card>
            <CardHeader>
              <CardTitle className='flex items-center space-x-2'>
                <DollarSign className='h-5 w-5' />
                <span>{t('profile.financialSummary')}</span>
              </CardTitle>
              <CardDescription>
                {t('profile.comprehensiveFinancialOverview')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className='space-y-4'>
                <div className='grid grid-cols-1 gap-3'>
                  <div className='flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-lg'>
                    <div>
                      <p className='font-medium text-green-800 dark:text-green-300'>
                        {t('profile.quarterlyWinnings')}
                      </p>
                      <p className='text-xs text-green-600 dark:text-green-400'>
                        {t('profile.last90Days')}
                      </p>
                    </div>
                    <div className='text-right'>
                      <p className='text-lg font-bold text-green-600'>
                        {formatCurrency(advancedStats.quarterlyWinnings)}
                      </p>
                    </div>
                  </div>

                  <div className='flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/20 rounded-lg'>
                    <div>
                      <p className='font-medium text-red-800 dark:text-red-300'>
                        {t('profile.quarterlySpent')}
                      </p>
                      <p className='text-xs text-red-600 dark:text-red-400'>
                        {t('profile.last90Days')}
                      </p>
                    </div>
                    <div className='text-right'>
                      <p className='text-lg font-bold text-red-600'>
                        {formatCurrency(advancedStats.quarterlySpent)}
                      </p>
                    </div>
                  </div>

                  <div className='flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg'>
                    <div>
                      <p className='font-medium text-blue-800 dark:text-blue-300'>
                        {t('profile.netQuarterly')}
                      </p>
                      <p className='text-xs text-blue-600 dark:text-blue-400'>
                        {advancedStats.quarterlyWinnings >=
                        advancedStats.quarterlySpent
                          ? t('profile.profit')
                          : t('profile.loss')}
                      </p>
                    </div>
                    <div className='text-right'>
                      <p
                        className={`text-lg font-bold ${advancedStats.quarterlyWinnings >= advancedStats.quarterlySpent ? 'text-green-600' : 'text-red-600'}`}
                      >
                        {formatCurrency(
                          advancedStats.quarterlyWinnings -
                            advancedStats.quarterlySpent
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Top Categories */}
          <Card>
            <CardHeader>
              <CardTitle className='flex items-center space-x-2'>
                <Star className='h-5 w-5' />
                <span>{t('profile.topCategories')}</span>
              </CardTitle>
              <CardDescription>
                {t('profile.mostPlayedCategories')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className='space-y-4'>
                {advancedStats.topCategories.map(([category, stats], index) => (
                  <div
                    key={category}
                    className='flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg'
                  >
                    <div className='flex items-center space-x-3'>
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm
                      ${index === 0 ? 'bg-yellow-500' : index === 1 ? 'bg-gray-400' : 'bg-orange-500'}
                    `}
                      >
                        {index + 1}
                      </div>
                      <div>
                        <p className='font-medium'>{category}</p>
                        <p className='text-xs text-gray-600 dark:text-gray-400'>
                          {stats.tickets} {t('profile.tickets')} •{' '}
                          {((stats.wins / stats.tickets) * 100).toFixed(1)}%{' '}
                          {t('profile.winRate')}
                        </p>
                      </div>
                    </div>
                    <div className='text-right'>
                      <p className='font-semibold'>
                        {formatCurrency(stats.spent)}
                      </p>
                      <p className='text-xs text-green-600'>
                        +{formatCurrency(stats.winnings)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Recent Performance */}
          <Card>
            <CardHeader>
              <CardTitle className='flex items-center space-x-2'>
                <Calendar className='h-5 w-5' />
                <span>{t('profile.recentPerformance')}</span>
              </CardTitle>
              <CardDescription>{t('profile.lastSixMonths')}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className='space-y-3'>
                {advancedStats.recentMonths.slice(-3).map(([month, stats]) => (
                  <div
                    key={month}
                    className='flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg'
                  >
                    <div>
                      <p className='font-medium'>{month}</p>
                      <p className='text-xs text-gray-600 dark:text-gray-400'>
                        {stats.tickets} {t('profile.tickets')}
                      </p>
                    </div>
                    <div className='text-right'>
                      <p className='font-semibold'>
                        {formatCurrency(stats.spent)}
                      </p>
                      <p
                        className={`text-xs ${stats.winnings > 0 ? 'text-green-600' : 'text-gray-400'}`}
                      >
                        {stats.winnings > 0
                          ? `+${formatCurrency(stats.winnings)}`
                          : t('profile.noWinnings')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }
);

AdvancedAnalytics.displayName = 'AdvancedAnalytics';

export default AdvancedAnalytics;
