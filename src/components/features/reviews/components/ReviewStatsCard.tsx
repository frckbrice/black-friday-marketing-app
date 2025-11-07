'use client';

import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { ReviewStats } from '@/types';
import { Star } from 'lucide-react';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';

interface ReviewStatsCardProps {
  stats: ReviewStats;
  onRatingFilter?: (rating: number) => void;
  activeRatingFilter?: number;
}

export const ReviewStatsCard = memo(function ReviewStatsCard({
  stats,
  onRatingFilter,
  activeRatingFilter,
}: ReviewStatsCardProps) {
  const { t } = useTranslation();

  // Safety check for undefined or incomplete stats
  if (!stats || !stats.ratingDistribution) {
    return null;
  }

  const getRatingPercentage = (rating: number) => {
    if (!stats || stats.totalReviews === 0) return 0;
    return (
      (stats.ratingDistribution[
        rating as keyof typeof stats.ratingDistribution
      ] /
        stats.totalReviews) *
      100
    );
  };

  const formatPercentage = (percentage: number) => {
    return Math.round(percentage);
  };

  return (
    <Card className='p-6'>
      <div className='grid grid-cols-1 lg:grid-cols-12 gap-6'>
        {/* Overall Rating */}
        <div className='lg:col-span-3 text-center lg:text-left'>
          <div className='flex flex-col lg:flex-row lg:items-center gap-4'>
            <div>
              <div className='text-4xl font-bold text-gray-900 dark:text-white'>
                {stats.averageRating.toFixed(1)}
              </div>
              <div className='flex items-center justify-center lg:justify-start gap-1 my-2'>
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-5 h-5 ${
                      i < Math.round(stats.averageRating)
                        ? 'text-yellow-500 fill-yellow-500'
                        : 'text-gray-300 dark:text-gray-600'
                    }`}
                  />
                ))}
              </div>
              <div className='text-sm text-gray-600 dark:text-gray-400'>
                {t('reviews.basedOn')} {stats.totalReviews.toLocaleString()}{' '}
                {t('reviews.reviews')}
              </div>
            </div>
          </div>
        </div>

        {/* Rating Distribution */}
        <div className='lg:col-span-6'>
          <h4 className='font-semibold text-gray-900 dark:text-white mb-4'>
            {t('reviews.ratingDistribution')}
          </h4>
          <div className='space-y-3'>
            {[5, 4, 3, 2, 1].map(rating => {
              const count =
                stats.ratingDistribution[
                  rating as keyof typeof stats.ratingDistribution
                ];
              const percentage = getRatingPercentage(rating);
              const isActive = activeRatingFilter === rating;

              return (
                <button
                  key={rating}
                  onClick={() => onRatingFilter?.(rating)}
                  className={`w-full flex items-center gap-3 p-2 rounded-lg transition-colors ${
                    onRatingFilter
                      ? isActive
                        ? 'bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800'
                        : 'hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer'
                      : 'cursor-default'
                  }`}
                  type='button'
                  disabled={!onRatingFilter}
                >
                  <div className='flex items-center gap-1 min-w-[60px]'>
                    <span className='text-sm font-medium text-gray-700 dark:text-gray-300'>
                      {rating}
                    </span>
                    <Star className='w-4 h-4 text-yellow-500 fill-yellow-500' />
                  </div>

                  <div className='flex-1 mx-3'>
                    <Progress
                      value={percentage}
                      className='h-2'
                      indicatorClassName={
                        isActive ? 'bg-orange-500' : undefined
                      }
                    />
                  </div>

                  <div className='flex items-center gap-2 min-w-[80px] justify-end'>
                    <span className='text-sm text-gray-600 dark:text-gray-400'>
                      {formatPercentage(percentage)}%
                    </span>
                    <span className='text-xs text-gray-500 dark:text-gray-500'>
                      ({count})
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Stats */}
        <div className='lg:col-span-3'>
          <h4 className='font-semibold text-gray-900 dark:text-white mb-4'>
            {t('reviews.highlights')}
          </h4>
          <div className='space-y-3'>
            <div className='flex justify-between items-center'>
              <span className='text-sm text-gray-600 dark:text-gray-400'>
                {t('reviews.totalReviews')}
              </span>
              <span className='font-semibold text-gray-900 dark:text-white'>
                {stats.totalReviews.toLocaleString()}
              </span>
            </div>

            <div className='flex justify-between items-center'>
              <span className='text-sm text-gray-600 dark:text-gray-400'>
                {t('reviews.fiveStarReviews')}
              </span>
              <span className='font-semibold text-gray-900 dark:text-white'>
                {formatPercentage(getRatingPercentage(5))}%
              </span>
            </div>

            <div className='flex justify-between items-center'>
              <span className='text-sm text-gray-600 dark:text-gray-400'>
                {t('reviews.recommendationRate')}
              </span>
              <span className='font-semibold text-gray-900 dark:text-white'>
                {formatPercentage(
                  getRatingPercentage(4) + getRatingPercentage(5)
                )}
                %
              </span>
            </div>

            {stats.topReviews && stats.topReviews.length > 0 && (
              <div className='pt-2 border-t border-gray-200 dark:border-gray-700'>
                <span className='text-sm text-gray-600 dark:text-gray-400'>
                  {t('reviews.mostHelpful')}
                </span>
                <div className='mt-2 p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg'>
                  <div className='flex items-center gap-2 mb-1'>
                    <div className='flex items-center gap-1'>
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3 h-3 ${
                            i < stats.topReviews[0].rating
                              ? 'text-yellow-500 fill-yellow-500'
                              : 'text-gray-300 dark:text-gray-600'
                          }`}
                        />
                      ))}
                    </div>
                    <span className='text-xs font-medium text-gray-700 dark:text-gray-300'>
                      {stats.topReviews[0].userName}
                    </span>
                  </div>
                  <p className='text-xs text-gray-600 dark:text-gray-400 line-clamp-2'>
                    {stats.topReviews[0].comment}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
});
