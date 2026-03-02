'use client';

import OptimizedImage from '@/components/performance/OptimizedImage';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/lib/contexts/AuthContext';
import { Review, ReviewReply } from '@/types';
import {
  ChevronDown,
  ChevronUp,
  Edit,
  Flag,
  MessageCircle,
  MoreHorizontal,
  Reply,
  Shield,
  Star,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Verified,
} from 'lucide-react';
import { memo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

interface ReviewItemProps {
  review: Review;
  onLike?: (reviewId: string, helpful: boolean) => void;
  onReply?: (reviewId: string, comment: string) => void;
  onEdit?: (
    reviewId: string,
    data: { rating: number; comment: string; images: string[] }
  ) => void;
  onDelete?: (reviewId: string) => void;
  onReport?: (reviewId: string) => void;
  isLoading?: boolean;
  showReplies?: boolean;
  canReply?: boolean;
  isShopOwner?: boolean;
}

export const ReviewItem = memo(function ReviewItem({
  review,
  onLike,
  onReply,
  onEdit,
  onDelete,
  onReport,
  isLoading = false,
  showReplies = true,
  canReply = true,
  isShopOwner = false,
}: ReviewItemProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [showFullComment, setShowFullComment] = useState(false);
  const [showReplyForm, setShowReplyForm] = useState(false);
  const [replyComment, setReplyComment] = useState('');
  const [showRepliesState, setShowRepliesState] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    rating: review.rating,
    comment: review.comment,
    images: review.images || [],
  });
  const [submittingReply, setSubmittingReply] = useState(false);

  const isOwner = user?.id === review.userId;
  const canEdit = isOwner;
  const canDelete = isOwner || user?.role === 'ADMIN';
  const isPending = review.moderationStatus === 'PENDING';
  const isRejected = review.moderationStatus === 'REJECTED';

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const handleLike = (helpful: boolean) => {
    if (!user) {
      toast.error(t('auth.loginRequired'));
      return;
    }
    onLike?.(review.id, helpful);
  };

  const handleReply = async () => {
    if (!replyComment.trim()) {
      toast.error(t('reviews.replyRequired'));
      return;
    }

    if (!user) {
      toast.error(t('auth.loginRequired'));
      return;
    }

    setSubmittingReply(true);
    try {
      await onReply?.(review.id, replyComment.trim());
      setReplyComment('');
      setShowReplyForm(false);
      setShowRepliesState(true);
      toast.success(t('reviews.replyAdded'));
    } catch (error) {
      toast.error(t('reviews.replyError'));
    } finally {
      setSubmittingReply(false);
    }
  };

  const handleEdit = () => {
    if (!editData.comment.trim() || editData.rating === 0) {
      toast.error(t('reviews.invalidData'));
      return;
    }

    onEdit?.(review.id, editData);
    setIsEditing(false);
    toast.success(t('reviews.reviewUpdated'));
  };

  const handleDelete = () => {
    if (window.confirm(t('reviews.confirmDelete'))) {
      onDelete?.(review.id);
      toast.success(t('reviews.reviewDeleted'));
    }
  };

  const handleReport = () => {
    if (window.confirm(t('reviews.confirmReport'))) {
      onReport?.(review.id);
      toast.success(t('reviews.reviewReported'));
    }
  };

  if (isLoading) {
    return (
      <div className='p-6 space-y-4'>
        <div className='flex items-start gap-4'>
          <Skeleton className='w-12 h-12 rounded-full' />
          <div className='flex-1 space-y-2'>
            <Skeleton className='h-4 w-32' />
            <Skeleton className='h-4 w-24' />
            <Skeleton className='h-16 w-full' />
          </div>
        </div>
      </div>
    );
  }

  const truncatedComment =
    review.comment.length > 200
      ? review.comment.slice(0, 200) + '...'
      : review.comment;

  return (
    <div className='bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6'>
      {/* Header */}
      <div className='flex items-start justify-between mb-4'>
        <div className='flex items-start gap-3'>
          <OptimizedImage
            src={
              review.userAvatar ||
              `https://api.dicebear.com/6.x/initials/svg?seed=${encodeURIComponent(review.userName || 'User')}`
            }
            alt={review.userName}
            width={48}
            height={48}
            className='rounded-full border border-gray-200 dark:border-gray-700'
            unoptimized
          />

          <div className='flex-1 min-w-0'>
            <div className='flex items-center gap-2 mb-1 flex-wrap'>
              <h4 className='font-semibold text-gray-900 dark:text-white truncate'>
                {review.userName}
              </h4>
              {review.isVerified && (
                <Verified className='w-4 h-4 text-blue-500 flex-shrink-0' />
              )}
              {review.orderVerified && (
                <div className='flex items-center gap-1 bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-400 px-2 py-0.5 rounded text-xs font-medium'>
                  <Shield className='w-3 h-3' />
                  {t('reviews.verifiedPurchase')}
                </div>
              )}
            </div>

            <div className='flex items-center gap-3 text-sm text-gray-500 dark:text-gray-400'>
              <div className='flex items-center gap-1'>
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i < review.rating
                        ? 'text-yellow-500 fill-yellow-500'
                        : 'text-gray-300 dark:text-gray-600'
                    }`}
                  />
                ))}
              </div>
              <span>{formatDate(review.createdAt)}</span>
              {review.updatedAt > review.createdAt && (
                <span className='text-xs'>({t('reviews.edited')})</span>
              )}
            </div>
          </div>
        </div>

        {/* Actions Menu */}
        <div className='flex items-center gap-2'>
          {(canEdit || canDelete || !isOwner) && (
            <Dialog>
              <DialogTrigger asChild>
                <Button variant='ghost' size='sm' className='p-2'>
                  <MoreHorizontal className='w-4 h-4' />
                </Button>
              </DialogTrigger>
              <DialogContent className='sm:max-w-md'>
                <div className='space-y-2'>
                  {canEdit && (
                    <Button
                      variant='ghost'
                      onClick={() => setIsEditing(true)}
                      className='w-full justify-start'
                    >
                      <Edit className='w-4 h-4 mr-2' />
                      {t('reviews.edit')}
                    </Button>
                  )}
                  {canDelete && (
                    <Button
                      variant='ghost'
                      onClick={handleDelete}
                      className='w-full justify-start text-red-600 hover:text-red-700'
                    >
                      <Trash2 className='w-4 h-4 mr-2' />
                      {t('reviews.delete')}
                    </Button>
                  )}
                  {!isOwner && (
                    <Button
                      variant='ghost'
                      onClick={handleReport}
                      className='w-full justify-start text-red-600 hover:text-red-700'
                    >
                      <Flag className='w-4 h-4 mr-2' />
                      {t('reviews.report')}
                    </Button>
                  )}
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      {/* Content */}
      {isEditing ? (
        <div className='space-y-4'>
          {/* Edit Rating */}
          <div className='flex items-center gap-2'>
            <span className='text-sm font-medium'>{t('reviews.rating')}:</span>
            <div className='flex items-center gap-1'>
              {[1, 2, 3, 4, 5].map(star => (
                <button
                  key={star}
                  type='button'
                  onClick={() =>
                    setEditData(prev => ({ ...prev, rating: star }))
                  }
                  className='p-1'
                >
                  <Star
                    className={`w-5 h-5 ${
                      star <= editData.rating
                        ? 'text-yellow-500 fill-yellow-500'
                        : 'text-gray-300 dark:text-gray-600'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Edit Comment */}
          <Textarea
            value={editData.comment}
            onChange={e =>
              setEditData(prev => ({ ...prev, comment: e.target.value }))
            }
            rows={4}
            maxLength={1000}
          />

          {/* Edit Actions */}
          <div className='flex gap-2'>
            <Button onClick={handleEdit} size='sm'>
              {t('reviews.save')}
            </Button>
            <Button
              variant='outline'
              onClick={() => setIsEditing(false)}
              size='sm'
            >
              {t('common.cancel')}
            </Button>
          </div>
        </div>
      ) : (
        <>
          {/* Review Text */}
          <div className='mb-4'>
            <p className='text-gray-700 dark:text-gray-300 leading-relaxed'>
              {showFullComment ? review.comment : truncatedComment}
            </p>
            {review.comment.length > 200 && (
              <button
                onClick={() => setShowFullComment(!showFullComment)}
                className='text-orange-600 hover:text-orange-700 dark:text-orange-400 text-sm font-medium mt-1'
              >
                {showFullComment
                  ? t('reviews.showLess')
                  : t('reviews.showMore')}
              </button>
            )}
          </div>

          {/* Review Images */}
          {review.images && review.images.length > 0 && (
            <div className='mb-4'>
              <div className='grid grid-cols-2 sm:grid-cols-3 gap-2'>
                {review.images.slice(0, 6).map((image, index) => (
                  <Dialog key={index}>
                    <DialogTrigger asChild>
                      <div className='relative cursor-pointer group'>
                        <OptimizedImage
                          src={image}
                          alt={`Review image ${index + 1}`}
                          width={120}
                          height={120}
                          className='w-full h-24 object-cover rounded-lg border border-gray-200 dark:border-gray-700 group-hover:opacity-90 transition-opacity'
                        />
                        {index === 5 &&
                          review?.images &&
                          review?.images?.length > 6 && (
                            <div className='absolute inset-0 bg-black/50 rounded-lg flex items-center justify-center'>
                              <span className='text-white font-medium'>
                                +{review?.images?.length - 6}
                              </span>
                            </div>
                          )}
                      </div>
                    </DialogTrigger>
                    <DialogContent className='max-w-4xl'>
                      <OptimizedImage
                        src={image}
                        alt={`Review image ${index + 1}`}
                        width={800}
                        height={600}
                        className='w-full h-auto max-h-[80vh] object-contain'
                      />
                    </DialogContent>
                  </Dialog>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className='flex items-center justify-between pt-4 border-t border-gray-200 dark:border-gray-700'>
            <div className='flex items-center gap-4'>
              {/* Helpful */}
              <div className='flex items-center gap-2'>
                <Button
                  variant='ghost'
                  size='sm'
                  onClick={() => handleLike(true)}
                  className='flex items-center gap-1 text-gray-600 dark:text-gray-400 hover:text-green-600 dark:hover:text-green-400'
                >
                  <ThumbsUp className='w-4 h-4' />
                  <span className='text-sm'>{review.helpfulCount || 0}</span>
                </Button>

                <Button
                  variant='ghost'
                  size='sm'
                  onClick={() => handleLike(false)}
                  className='text-gray-600 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400'
                >
                  <ThumbsDown className='w-4 h-4' />
                </Button>
              </div>

              {/* Reply */}
              {canReply && !isOwner && (
                <Button
                  variant='ghost'
                  size='sm'
                  onClick={() => setShowReplyForm(!showReplyForm)}
                  className='flex items-center gap-1 text-gray-600 dark:text-gray-400 hover:text-orange-600 dark:hover:text-orange-400'
                >
                  <Reply className='w-4 h-4' />
                  <span className='text-sm'>{t('reviews.reply')}</span>
                </Button>
              )}
            </div>

            {/* Show/Hide Replies */}
            {showReplies && review.replies && review.replies.length > 0 && (
              <Button
                variant='ghost'
                size='sm'
                onClick={() => setShowRepliesState(!showRepliesState)}
                className='flex items-center gap-1 text-gray-600 dark:text-gray-400'
              >
                <MessageCircle className='w-4 h-4' />
                <span className='text-sm'>
                  {review.replies.length} {t('reviews.replies')}
                </span>
                {showRepliesState ? (
                  <ChevronUp className='w-4 h-4' />
                ) : (
                  <ChevronDown className='w-4 h-4' />
                )}
              </Button>
            )}
          </div>

          {/* Reply Form */}
          {showReplyForm && (
            <div className='mt-4 p-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg'>
              <Textarea
                value={replyComment}
                onChange={e => setReplyComment(e.target.value)}
                placeholder={t('reviews.replyPlaceholder')}
                rows={3}
                maxLength={500}
              />
              <div className='flex justify-end gap-2 mt-3'>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={() => {
                    setShowReplyForm(false);
                    setReplyComment('');
                  }}
                >
                  {t('common.cancel')}
                </Button>
                <Button
                  size='sm'
                  onClick={handleReply}
                  disabled={!replyComment.trim() || submittingReply}
                >
                  {submittingReply
                    ? t('reviews.submitting')
                    : t('reviews.reply')}
                </Button>
              </div>
            </div>
          )}

          {/* Replies */}
          {showRepliesState && review.replies && review.replies.length > 0 && (
            <div className='mt-4 space-y-3'>
              {review.replies.map((reply: ReviewReply) => (
                <div
                  key={reply.id}
                  className='ml-8 p-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg'
                >
                  <div className='flex items-start gap-3'>
                    <OptimizedImage
                      src={
                        reply.userAvatar ||
                        `https://api.dicebear.com/6.x/initials/svg?seed=${encodeURIComponent(reply.userName || 'User')}`
                      }
                      alt={reply.userName}
                      width={32}
                      height={32}
                      className='rounded-full'
                      unoptimized
                    />
                    <div className='flex-1 min-w-0'>
                      <div className='flex items-center gap-2 mb-1'>
                        <h5 className='font-medium text-gray-900 dark:text-white text-sm'>
                          {reply.userName}
                        </h5>
                        {reply.isShopOwner && (
                          <span className='bg-orange-100 dark:bg-orange-900/20 text-orange-800 dark:text-orange-400 px-2 py-0.5 rounded text-xs font-medium'>
                            {t('reviews.shopOwner')}
                          </span>
                        )}
                        {reply.isVerified && (
                          <Verified className='w-3 h-3 text-blue-500' />
                        )}
                      </div>
                      <p className='text-gray-700 dark:text-gray-300 text-sm leading-relaxed'>
                        {reply.comment}
                      </p>
                      <div className='text-xs text-gray-500 dark:text-gray-400 mt-1'>
                        {formatDate(reply.createdAt)}
                        {reply.updatedAt > reply.createdAt && (
                          <span className='ml-1'>({t('reviews.edited')})</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
});
