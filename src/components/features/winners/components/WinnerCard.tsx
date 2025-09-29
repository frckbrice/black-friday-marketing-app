'use client';

import OptimizedImage from '@/components/performance/OptimizedImage';
import { Crown, Gift, MapPin, Trophy } from 'lucide-react';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import type { WinnerWithDetails } from '../api/types';

interface WinnerCardProps {
  winner: WinnerWithDetails;
  variant?: 'home' | 'winners-page' | 'compact';
  onClick?: () => void;
  showDetails?: boolean;
  className?: string;
}

const WinnerCard = memo<WinnerCardProps>(
  ({
    winner,
    variant = 'winners-page',
    onClick,
    showDetails = true,
    className = '',
  }) => {
    const { t } = useTranslation();

    const formatAmount = (amount: number) => {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(amount);
    };

    const formatDate = (timestamp: number) => {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        year: 'numeric',
      }).format(new Date(timestamp));
    };

    const getStatusColor = (status: string) => {
      switch (status) {
        case 'DELIVERED':
          return 'bg-green-100 text-green-800 border-green-200';
        case 'CLAIMED':
          return 'bg-blue-100 text-blue-800 border-blue-200';
        case 'PENDING':
          return 'bg-yellow-100 text-yellow-800 border-yellow-200';
        default:
          return 'bg-gray-100 text-gray-800 border-gray-200';
      }
    };

    const getVariantStyles = () => {
      switch (variant) {
        case 'home':
          return {
            container:
              'group cursor-pointer transform hover:scale-105 transition-all duration-300',
            card: 'bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl border border-gray-200 dark:border-gray-700 p-6',
            image: 'w-16 h-16',
            name: 'text-gray-900 dark:text-white font-bold text-lg',
            country: 'text-gray-600 dark:text-gray-300 text-sm',
            prize: 'text-orange-600 dark:text-orange-400 font-bold text-sm',
            amount: 'text-green-600 dark:text-green-400 text-2xl font-black',
            date: 'text-gray-500 dark:text-gray-400 text-xs',
          };
        case 'compact':
          return {
            container:
              'group cursor-pointer transform hover:scale-102 transition-all duration-200',
            card: 'bg-white dark:bg-gray-800 rounded-lg shadow-md hover:shadow-lg border border-gray-200 dark:border-gray-700 p-4',
            image: 'w-12 h-12',
            name: 'text-gray-900 dark:text-white font-semibold text-base',
            country: 'text-gray-600 dark:text-gray-300 text-xs',
            prize: 'text-orange-600 dark:text-orange-400 font-semibold text-xs',
            amount: 'text-green-600 dark:text-green-400 text-lg font-bold',
            date: 'text-gray-500 dark:text-gray-400 text-xs',
          };
        default: // winners-page
          return {
            container:
              'group cursor-pointer transform hover:scale-102 transition-all duration-300',
            card: 'bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl border border-gray-200 dark:border-gray-700 p-6',
            image: 'w-20 h-20',
            name: 'text-gray-900 dark:text-white font-bold text-xl',
            country: 'text-gray-600 dark:text-gray-300 text-sm',
            prize: 'text-orange-600 dark:text-orange-400 font-bold text-base',
            amount: 'text-green-600 dark:text-green-400 text-3xl font-black',
            date: 'text-gray-500 dark:text-gray-400 text-sm',
          };
      }
    };

    const styles = getVariantStyles();

    return (
      <div className={`${styles.container} ${className}`} onClick={onClick}>
        <div className={styles.card}>
          <div className='text-center'>
            {/* Winner Avatar */}
            <div
              className={`${styles.image} mx-auto mb-4 rounded-full overflow-hidden group-hover:scale-110 transition-transform duration-300 border-2 border-orange-500/30 relative`}
            >
              <OptimizedImage
                src={winner.user?.avatar || '/images/default-avatar.png'}
                alt={winner.user?.firstName || 'Winner'}
                width={
                  variant === 'compact' ? 48 : variant === 'home' ? 64 : 80
                }
                height={
                  variant === 'compact' ? 48 : variant === 'home' ? 64 : 80
                }
                className='w-full h-full object-cover'
                priority={variant === 'home'}
              />
              {/* Crown Icon */}
              <div className='absolute -top-1 -right-1 w-6 h-6 bg-yellow-400 rounded-full flex items-center justify-center'>
                <Crown className='w-3 h-3 text-yellow-800' />
              </div>
            </div>

            {/* Winner Info */}
            <h4
              className={`${styles.name} mb-1 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors`}
            >
              {winner.user?.firstName} {winner.user?.lastName}
            </h4>

            <p
              className={`${styles.country} mb-3 flex items-center justify-center gap-1`}
            >
              <MapPin className='w-3 h-3' />
              <span className='w-2 h-2 bg-green-500 rounded-full'></span>
              {winner.game?.category || 'Unknown Category'}
            </p>

            {/* Prize Details */}
            <div className='space-y-2 mb-4'>
              <div
                className={`${styles.prize} px-3 py-1 bg-orange-100/50 dark:bg-orange-900/20 rounded-full border border-orange-300/30 dark:border-orange-700/30`}
              >
                {winner.prizeName}
              </div>
              <div
                className={`${styles.amount} mb-2 group-hover:text-green-700 dark:group-hover:text-green-300 transition-colors`}
              >
                {formatAmount(winner.prizeValue)}
              </div>
              <div className={styles.date}>
                {t('home.winners.wonIn')} {formatDate(winner.createdAt)}
              </div>
            </div>

            {/* Status Badge */}
            {showDetails && (
              <div
                className={`inline-flex items-center gap-1 px-2 py-1 ${getStatusColor(winner.status)} border rounded-full text-xs font-medium`}
              >
                <Trophy className='w-3 h-3' />
                {t(`winners.status.${winner.status.toLowerCase()}`)}
              </div>
            )}

            {/* Game Info */}
            {showDetails && variant !== 'compact' && (
              <div className='mt-3 pt-3 border-t border-gray-200 dark:border-gray-700'>
                <div className='flex items-center justify-center gap-2 text-xs text-gray-500 dark:text-gray-400'>
                  <Gift className='w-3 h-3' />
                  <span>{winner.game?.title || 'Unknown Game'}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
);

WinnerCard.displayName = 'WinnerCard';

export default WinnerCard;
