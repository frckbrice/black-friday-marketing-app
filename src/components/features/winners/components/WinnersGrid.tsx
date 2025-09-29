'use client';

import { Button } from '@/components/ui/Button';
import { Loader2, Trophy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { memo, useMemo } from 'react';
import WinnerCard from './WinnerCard';
import type { WinnerWithDetails } from '../api/types';

interface WinnersGridProps {
  winners: WinnerWithDetails[];
  variant?: 'home' | 'winners-page';
  loading?: boolean;
  error?: Error | null;
  onLoadMore?: () => void;
  hasMore?: boolean;
  onWinnerClick?: (winner: WinnerWithDetails) => void;
  className?: string;
}

const WinnersGrid = memo<WinnersGridProps>(
  ({
    winners,
    variant = 'winners-page',
    loading = false,
    error = null,
    onLoadMore,
    hasMore = false,
    onWinnerClick,
    className = '',
  }) => {
    const { t } = useTranslation();

    // Memoize the grid configuration based on variant
    const gridConfig = useMemo(() => {
      switch (variant) {
        case 'home':
          return {
            container:
              'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6',
            showLoadMore: false,
            maxItems: 4,
          };
        case 'winners-page':
          return {
            container:
              'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6',
            showLoadMore: true,
            maxItems: Infinity,
          };
        default:
          return {
            container:
              'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6',
            showLoadMore: false,
            maxItems: Infinity,
          };
      }
    }, [variant]);

    // Memoize the displayed winners based on variant
    const displayedWinners = useMemo(() => {
      return winners.slice(0, gridConfig.maxItems);
    }, [winners, gridConfig.maxItems]);

    if (error) {
      return (
        <div className={`text-center py-12 ${className}`}>
          <div className='w-16 h-16 mx-auto mb-4 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center'>
            <Trophy className='w-8 h-8 text-red-500' />
          </div>
          <h3 className='text-lg font-semibold text-gray-900 dark:text-white mb-2'>
            {t('winners.error.title')}
          </h3>
          <p className='text-gray-600 dark:text-gray-300 mb-4'>
            {error.message || t('winners.error.message')}
          </p>
          <Button
            onClick={() => window.location.reload()}
            variant='outline'
            className='border-orange-600 text-orange-600 hover:bg-orange-600 hover:text-white'
          >
            {t('common.retry')}
          </Button>
        </div>
      );
    }

    if (loading && winners.length === 0) {
      return (
        <div className={`text-center py-12 ${className}`}>
          <Loader2 className='w-8 h-8 animate-spin mx-auto mb-4 text-orange-600' />
          <p className='text-gray-600 dark:text-gray-300'>
            {t('winners.loading')}
          </p>
        </div>
      );
    }

    if (displayedWinners.length === 0) {
      return (
        <div className={`text-center py-12 ${className}`}>
          <div className='w-16 h-16 mx-auto mb-4 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center'>
            <Trophy className='w-8 h-8 text-gray-400' />
          </div>
          <h3 className='text-lg font-semibold text-gray-900 dark:text-white mb-2'>
            {t('winners.empty.title')}
          </h3>
          <p className='text-gray-600 dark:text-gray-300'>
            {t('winners.empty.message')}
          </p>
        </div>
      );
    }

    return (
      <div className={className}>
        {/* Winners Grid */}
        <div className={gridConfig.container}>
          {displayedWinners.map(winner => (
            <WinnerCard
              key={`${winner.id}-${winner.userId}-${winner.gameId}`}
              winner={winner}
              variant={variant}
              onClick={() => onWinnerClick?.(winner)}
              showDetails={variant === 'winners-page'}
            />
          ))}
        </div>

        {/* Load More Button */}
        {gridConfig.showLoadMore && hasMore && (
          <div className='text-center mt-8'>
            <Button
              onClick={onLoadMore}
              disabled={loading}
              className='bg-orange-600 hover:bg-orange-700 text-white px-8 py-3'
            >
              {loading ? (
                <>
                  <Loader2 className='w-4 h-4 mr-2 animate-spin' />
                  {t('winners.loadingMore')}
                </>
              ) : (
                t('winners.loadMore')
              )}
            </Button>
          </div>
        )}

        {/* Loading indicator for load more */}
        {loading && winners.length > 0 && (
          <div className='text-center mt-4'>
            <Loader2 className='w-6 h-6 animate-spin mx-auto text-orange-600' />
          </div>
        )}
      </div>
    );
  }
);

WinnersGrid.displayName = 'WinnersGrid';

export default WinnersGrid;
