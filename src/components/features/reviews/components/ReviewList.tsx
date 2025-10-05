'use client';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Review, ReviewStats } from '@/types';
import { ChevronDown, Filter, MessageCircle, Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ReviewForm } from './ReviewForm';
import { ReviewItem } from './ReviewItem';
import { ReviewStatsCard } from './ReviewStatsCard';

interface ReviewListProps {
  shopId?: string;
  productId?: string;
  reviews: Review[];
  stats?: ReviewStats;
  isLoading?: boolean;
  hasMore?: boolean;
  onLoadMore?: () => void;
  onCreateReview?: (data: {
    rating: number;
    comment: string;
    images: string[];
  }) => void;
  onUpdateReview?: (
    reviewId: string,
    data: { rating: number; comment: string; images: string[] }
  ) => void;
  onDeleteReview?: (reviewId: string) => void;
  onLikeReview?: (reviewId: string, helpful: boolean) => void;
  onReplyToReview?: (reviewId: string, comment: string) => void;
  onReportReview?: (reviewId: string) => void;
  onFilterChange?: (filters: { sortBy: string; rating?: number }) => void;
  canCreateReview?: boolean;
  isShopOwner?: boolean;
}

export function ReviewList({
  shopId,
  productId,
  reviews,
  stats,
  isLoading = false,
  hasMore = false,
  onLoadMore,
  onCreateReview,
  onUpdateReview,
  onDeleteReview,
  onLikeReview,
  onReplyToReview,
  onReportReview,
  onFilterChange,
  canCreateReview = true,
  isShopOwner = false,
}: ReviewListProps) {
  const { t } = useTranslation();
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [sortBy, setSortBy] = useState('newest');
  const [filterRating, setFilterRating] = useState<number | undefined>();
  const [showFilters, setShowFilters] = useState(false);

  // Handle filter changes
  useEffect(() => {
    onFilterChange?.({
      sortBy,
      rating: filterRating,
    });
  }, [sortBy, filterRating, onFilterChange]);

  const handleCreateReview = useCallback(
    async (data: { rating: number; comment: string; images: string[] }) => {
      setSubmittingReview(true);
      try {
        await onCreateReview?.(data);
        setShowReviewForm(false);
      } finally {
        setSubmittingReview(false);
      }
    },
    [onCreateReview]
  );

  const handleUpdateReview = useCallback(
    async (
      reviewId: string,
      data: {
        rating: number;
        comment: string;
        images: string[];
      }
    ) => {
      try {
        await onUpdateReview?.(reviewId, data);
      } catch (error) {
        console.error('Error updating review:', error);
      }
    },
    [onUpdateReview]
  );

  if (isLoading && reviews.length === 0) {
    return (
      <div className='space-y-6'>
        {/* Stats Skeleton */}
        <Card className='p-6'>
          <div className='grid grid-cols-1 md:grid-cols-4 gap-6'>
            <div className='space-y-2'>
              <Skeleton className='h-4 w-20' />
              <Skeleton className='h-8 w-16' />
            </div>
            <div className='space-y-2'>
              <Skeleton className='h-4 w-24' />
              <Skeleton className='h-6 w-32' />
            </div>
            <div className='col-span-2 space-y-2'>
              {[...Array(5)].map((_, i) => (
                <div key={i} className='flex items-center gap-2'>
                  <Skeleton className='h-4 w-4' />
                  <Skeleton className='h-2 flex-1' />
                  <Skeleton className='h-4 w-8' />
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* Reviews Skeleton */}
        <div className='space-y-4'>
          {[...Array(3)].map((_, i) => (
            <Card key={i} className='p-6'>
              <div className='flex items-start gap-4'>
                <Skeleton className='w-12 h-12 rounded-full' />
                <div className='flex-1 space-y-3'>
                  <div className='flex items-center gap-2'>
                    <Skeleton className='h-4 w-24' />
                    <Skeleton className='h-4 w-16' />
                  </div>
                  <Skeleton className='h-4 w-32' />
                  <Skeleton className='h-20 w-full' />
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className='space-y-6'>
      {/* Review Statistics */}
      {stats && (
        <ReviewStatsCard
          stats={stats}
          onRatingFilter={rating =>
            setFilterRating(rating === filterRating ? undefined : rating)
          }
          activeRatingFilter={filterRating}
        />
      )}

      {/* Header with Actions */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
        <div className='flex items-center gap-4'>
          <h3 className='text-lg font-semibold text-gray-900 dark:text-white'>
            {t('reviews.customerReviews')}
          </h3>
          {stats && (
            <span className='text-sm text-gray-500 dark:text-gray-400'>
              ({stats.totalReviews} {t('reviews.total')})
            </span>
          )}
        </div>

        <div className='flex items-center gap-3'>
          {/* Filters Toggle */}
          <Button
            variant='outline'
            size='sm'
            onClick={() => setShowFilters(!showFilters)}
            className='flex items-center gap-2'
          >
            <Filter className='w-4 h-4' />
            {t('reviews.filters')}
            <ChevronDown
              className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`}
            />
          </Button>

          {/* Write Review Button */}
          {canCreateReview && (
            <Button
              onClick={() => setShowReviewForm(!showReviewForm)}
              className='flex items-center gap-2'
            >
              <Plus className='w-4 h-4' />
              {t('reviews.writeReview')}
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <Card className='p-4'>
          <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
            {/* Sort By */}
            <div>
              <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                {t('reviews.sortBy.label')}
              </label>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='newest'>
                    {t('reviews.sortBy.newest')}
                  </SelectItem>
                  <SelectItem value='oldest'>
                    {t('reviews.sortBy.oldest')}
                  </SelectItem>
                  <SelectItem value='rating-high'>
                    {t('reviews.sortBy.ratingHigh')}
                  </SelectItem>
                  <SelectItem value='rating-low'>
                    {t('reviews.sortBy.ratingLow')}
                  </SelectItem>
                  <SelectItem value='helpful'>
                    {t('reviews.sortBy.helpful')}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Filter by Rating */}
            <div>
              <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                {t('reviews.filterByRating')}
              </label>
              <Select
                value={filterRating?.toString() || 'all'}
                onValueChange={value =>
                  setFilterRating(value === 'all' ? undefined : parseInt(value))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>{t('reviews.allRatings')}</SelectItem>
                  <SelectItem value='5'>5 {t('reviews.stars')}</SelectItem>
                  <SelectItem value='4'>4 {t('reviews.stars')}</SelectItem>
                  <SelectItem value='3'>3 {t('reviews.stars')}</SelectItem>
                  <SelectItem value='2'>2 {t('reviews.stars')}</SelectItem>
                  <SelectItem value='1'>1 {t('reviews.star')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Clear Filters */}
            <div className='flex items-end'>
              <Button
                variant='outline'
                onClick={() => {
                  setSortBy('newest');
                  setFilterRating(undefined);
                }}
                className='w-full'
              >
                {t('reviews.clearFilters')}
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Review Form */}
      {showReviewForm && (
        <ReviewForm
          shopId={shopId}
          productId={productId}
          onSubmit={handleCreateReview}
          isSubmitting={submittingReview}
          onCancel={() => setShowReviewForm(false)}
        />
      )}

      {/* Reviews List */}
      {reviews.length === 0 && !isLoading ? (
        <Card className='p-12 text-center'>
          <MessageCircle className='w-16 h-16 text-gray-400 mx-auto mb-4' />
          <h3 className='text-lg font-semibold text-gray-900 dark:text-white mb-2'>
            {t('reviews.noReviews')}
          </h3>
          <p className='text-gray-600 dark:text-gray-400 mb-6'>
            {t('reviews.noReviewsDescription')}
          </p>
          {canCreateReview && (
            <Button onClick={() => setShowReviewForm(true)}>
              {t('reviews.writeFirstReview')}
            </Button>
          )}
        </Card>
      ) : (
        <div className='space-y-4'>
          {reviews.map(review => (
            <ReviewItem
              key={review.id}
              review={review}
              onLike={onLikeReview}
              onReply={onReplyToReview}
              onEdit={handleUpdateReview}
              onDelete={onDeleteReview}
              onReport={onReportReview}
              isShopOwner={isShopOwner}
              canReply={true}
              showReplies={true}
            />
          ))}

          {/* Load More */}
          {hasMore && (
            <div className='text-center pt-6'>
              <Button
                variant='outline'
                onClick={onLoadMore}
                disabled={isLoading}
                className='min-w-32'
              >
                {isLoading ? t('common.loading') : t('reviews.loadMore')}
              </Button>
            </div>
          )}

          {/* Loading More */}
          {isLoading && reviews.length > 0 && (
            <div className='space-y-4'>
              {[...Array(2)].map((_, i) => (
                <Card key={`loading-${i}`} className='p-6'>
                  <div className='flex items-start gap-4'>
                    <Skeleton className='w-12 h-12 rounded-full' />
                    <div className='flex-1 space-y-3'>
                      <div className='flex items-center gap-2'>
                        <Skeleton className='h-4 w-24' />
                        <Skeleton className='h-4 w-16' />
                      </div>
                      <Skeleton className='h-4 w-32' />
                      <Skeleton className='h-20 w-full' />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
