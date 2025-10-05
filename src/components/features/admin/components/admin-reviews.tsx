'use client';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/lib/contexts/AuthContext';
import { Review } from '@/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Calendar,
  CheckCircle,
  Eye,
  MessageCircle,
  Shield,
  Star,
  Trash2,
  User,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

interface AdminReviewsProps {
  className?: string;
}

interface ReviewModerationData {
  data: Review[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
    totalPages: number;
  };
}

export function AdminReviews({ className }: AdminReviewsProps) {
  const { t } = useTranslation();
  const { user, firebaseUser } = useAuth();
  const queryClient = useQueryClient();
  const [selectedStatus, setSelectedStatus] = useState<
    'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL'
  >('PENDING');
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

  // Get auth token for API calls
  const [authToken, setAuthToken] = useState<string | null>(null);

  useEffect(() => {
    if (firebaseUser) {
      firebaseUser.getIdToken().then(token => setAuthToken(token));
    }
  }, [firebaseUser]);

  // Fetch reviews for moderation
  const {
    data: reviewsData,
    isLoading,
    error,
  } = useQuery<ReviewModerationData>({
    queryKey: ['admin-reviews', selectedStatus],
    queryFn: async () => {
      if (!authToken) throw new Error('No auth token');

      const response = await fetch(
        `/api/admin/reviews?status=${selectedStatus}&limit=20`,
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch reviews');
      }

      return response.json();
    },
    enabled: !!authToken,
  });

  // Approve review mutation
  const approveReviewMutation = useMutation({
    mutationFn: async (reviewId: string) => {
      if (!authToken) throw new Error('No auth token');

      const response = await fetch(`/api/admin/reviews/${reviewId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ status: 'APPROVED' }),
      });

      if (!response.ok) {
        throw new Error('Failed to approve review');
      }

      return response.json();
    },
    onSuccess: () => {
      toast.success('Review approved successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
      setShowReviewModal(false);
      setSelectedReview(null);
    },
    onError: error => {
      toast.error(error.message || 'Failed to approve review');
    },
  });

  // Reject review mutation
  const rejectReviewMutation = useMutation({
    mutationFn: async ({
      reviewId,
      reason,
    }: {
      reviewId: string;
      reason: string;
    }) => {
      if (!authToken) throw new Error('No auth token');

      const response = await fetch(`/api/admin/reviews/${reviewId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ status: 'REJECTED', reason }),
      });

      if (!response.ok) {
        throw new Error('Failed to reject review');
      }

      return response.json();
    },
    onSuccess: () => {
      toast.success('Review rejected successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
      setShowReviewModal(false);
      setSelectedReview(null);
      setRejectionReason('');
    },
    onError: error => {
      toast.error(error.message || 'Failed to reject review');
    },
  });

  // Delete review mutation
  const deleteReviewMutation = useMutation({
    mutationFn: async (reviewId: string) => {
      if (!authToken) throw new Error('No auth token');

      const response = await fetch(`/api/admin/reviews/${reviewId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to delete review');
      }

      return response.json();
    },
    onSuccess: () => {
      toast.success('Review deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
      setShowReviewModal(false);
      setSelectedReview(null);
    },
    onError: error => {
      toast.error(error.message || 'Failed to delete review');
    },
  });

  const handleApproveReview = useCallback(
    (reviewId: string) => {
      approveReviewMutation.mutate(reviewId);
    },
    [approveReviewMutation]
  );

  const handleRejectReview = useCallback(
    (reviewId: string) => {
      if (!rejectionReason.trim()) {
        toast.error('Please provide a reason for rejection');
        return;
      }
      rejectReviewMutation.mutate({ reviewId, reason: rejectionReason });
    },
    [rejectReviewMutation, rejectionReason]
  );

  const handleDeleteReview = useCallback(
    (reviewId: string) => {
      if (
        confirm(
          'Are you sure you want to delete this review? This action cannot be undone.'
        )
      ) {
        deleteReviewMutation.mutate(reviewId);
      }
    },
    [deleteReviewMutation]
  );

  const openReviewModal = useCallback((review: Review) => {
    setSelectedReview(review);
    setShowReviewModal(true);
  }, []);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING':
        return (
          <span className='inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800'>
            <AlertTriangle className='w-3 h-3 mr-1' />
            Pending
          </span>
        );
      case 'APPROVED':
        return (
          <span className='inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800'>
            <CheckCircle className='w-3 h-3 mr-1' />
            Approved
          </span>
        );
      case 'REJECTED':
        return (
          <span className='inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800'>
            <XCircle className='w-3 h-3 mr-1' />
            Rejected
          </span>
        );
      default:
        return null;
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (error) {
    return (
      <div className='p-6'>
        <div className='text-center'>
          <AlertTriangle className='w-12 h-12 text-red-500 mx-auto mb-4' />
          <h3 className='text-lg font-semibold text-gray-900 dark:text-white mb-2'>
            Error Loading Reviews
          </h3>
          <p className='text-gray-600 dark:text-gray-400'>
            Failed to load reviews. Please try again.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className='flex items-center justify-between'>
        <div>
          <h2 className='text-2xl font-bold text-gray-900 dark:text-white'>
            Review Moderation
          </h2>
          <p className='text-gray-600 dark:text-gray-400'>
            Manage and moderate user reviews and replies
          </p>
        </div>
        <div className='flex items-center gap-2'>
          <Shield className='w-5 h-5 text-blue-600' />
          <span className='text-sm text-gray-600 dark:text-gray-400'>
            Admin Panel
          </span>
        </div>
      </div>

      {/* Status Filter */}
      <div className='flex items-center gap-4'>
        <label className='text-sm font-medium text-gray-700 dark:text-gray-300'>
          Filter by Status:
        </label>
        <div className='flex gap-2'>
          {(['PENDING', 'APPROVED', 'REJECTED', 'ALL'] as const).map(status => (
            <Button
              key={status}
              variant={selectedStatus === status ? 'default' : 'outline'}
              size='sm'
              onClick={() => setSelectedStatus(status)}
            >
              {status}
            </Button>
          ))}
        </div>
      </div>

      {/* Reviews List */}
      <div className='space-y-4'>
        {isLoading ? (
          <div className='space-y-4'>
            {[...Array(5)].map((_, i) => (
              <Card key={i} className='p-6'>
                <div className='flex items-start gap-4'>
                  <Skeleton className='w-12 h-12 rounded-full' />
                  <div className='flex-1 space-y-2'>
                    <Skeleton className='h-4 w-1/4' />
                    <Skeleton className='h-4 w-1/2' />
                    <Skeleton className='h-20 w-full' />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : reviewsData?.data.length === 0 ? (
          <Card className='p-8 text-center'>
            <MessageCircle className='w-12 h-12 text-gray-400 mx-auto mb-4' />
            <h3 className='text-lg font-semibold text-gray-900 dark:text-white mb-2'>
              No Reviews Found
            </h3>
            <p className='text-gray-600 dark:text-gray-400'>
              {selectedStatus === 'PENDING'
                ? 'No pending reviews to moderate'
                : `No ${selectedStatus.toLowerCase()} reviews found`}
            </p>
          </Card>
        ) : (
          reviewsData?.data.map(review => (
            <Card
              key={review.id}
              className='p-6 hover:shadow-md transition-shadow'
            >
              <div className='flex items-start gap-4'>
                {/* User Avatar */}
                <div className='flex-shrink-0'>
                  <img
                    src={
                      review.userAvatar ||
                      `https://api.dicebear.com/6.x/initials/svg?seed=${review.userName}`
                    }
                    alt={review.userName}
                    className='w-12 h-12 rounded-full border-2 border-gray-200 dark:border-gray-700'
                  />
                </div>

                {/* Review Content */}
                <div className='flex-1 min-w-0'>
                  <div className='flex items-center justify-between mb-2'>
                    <div className='flex items-center gap-2'>
                      <h4 className='font-semibold text-gray-900 dark:text-white'>
                        {review.userName}
                      </h4>
                      {review.isVerified && (
                        <span className='inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800'>
                          Verified
                        </span>
                      )}
                      {review.orderVerified && (
                        <span className='inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800'>
                          Verified Purchase
                        </span>
                      )}
                    </div>
                    {getStatusBadge(review.moderationStatus || '')}
                  </div>

                  <div className='flex items-center gap-4 mb-3 text-sm text-gray-600 dark:text-gray-400'>
                    <div className='flex items-center gap-1'>
                      <Star className='w-4 h-4 text-yellow-500 fill-current' />
                      <span>{review.rating}/5</span>
                    </div>
                    <div className='flex items-center gap-1'>
                      <Calendar className='w-4 h-4' />
                      <span>{formatDate(review.createdAt)}</span>
                    </div>
                    {review.shopId && (
                      <div className='flex items-center gap-1'>
                        <User className='w-4 h-4' />
                        <span>Shop Review</span>
                      </div>
                    )}
                    {review.productId && (
                      <div className='flex items-center gap-1'>
                        <User className='w-4 h-4' />
                        <span>Product Review</span>
                      </div>
                    )}
                  </div>

                  <p className='text-gray-700 dark:text-gray-300 mb-4 line-clamp-3'>
                    {review.comment}
                  </p>

                  {/* Review Images */}
                  {review.images && review.images.length > 0 && (
                    <div className='flex gap-2 mb-4'>
                      {review.images.slice(0, 3).map((image, index) => (
                        <img
                          key={index}
                          src={image}
                          alt={`Review image ${index + 1}`}
                          className='w-16 h-16 object-cover rounded-lg border border-gray-200 dark:border-gray-700'
                        />
                      ))}
                      {review.images.length > 3 && (
                        <div className='w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center text-xs text-gray-500'>
                          +{review.images.length - 3}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Replies Count */}
                  {review.replies && review.replies.length > 0 && (
                    <div className='flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400 mb-4'>
                      <MessageCircle className='w-4 h-4' />
                      <span>{review.replies.length} replies</span>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className='flex items-center gap-2'>
                    <Button
                      variant='outline'
                      size='sm'
                      onClick={() => openReviewModal(review)}
                    >
                      <Eye className='w-4 h-4 mr-1' />
                      View Details
                    </Button>

                    {review.moderationStatus === 'PENDING' && (
                      <>
                        <Button
                          variant='default'
                          size='sm'
                          onClick={() => handleApproveReview(review.id)}
                          disabled={approveReviewMutation.isPending}
                          className='bg-green-600 hover:bg-green-700'
                        >
                          <CheckCircle className='w-4 h-4 mr-1' />
                          Approve
                        </Button>
                        <Button
                          variant='destructive'
                          size='sm'
                          onClick={() => {
                            setSelectedReview(review);
                            setShowReviewModal(true);
                          }}
                        >
                          <XCircle className='w-4 h-4 mr-1' />
                          Reject
                        </Button>
                      </>
                    )}

                    <Button
                      variant='outline'
                      size='sm'
                      onClick={() => handleDeleteReview(review.id)}
                      disabled={deleteReviewMutation.isPending}
                      className='text-red-600 hover:text-red-700 hover:bg-red-50'
                    >
                      <Trash2 className='w-4 h-4 mr-1' />
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Review Detail Modal */}
      {showReviewModal && selectedReview && (
        <div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4'>
          <div className='bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto'>
            <div className='p-6'>
              <div className='flex items-center justify-between mb-4'>
                <h3 className='text-lg font-semibold text-gray-900 dark:text-white'>
                  Review Details
                </h3>
                <Button
                  variant='ghost'
                  size='sm'
                  onClick={() => {
                    setShowReviewModal(false);
                    setSelectedReview(null);
                    setRejectionReason('');
                  }}
                >
                  ×
                </Button>
              </div>

              <div className='space-y-4'>
                {/* User Info */}
                <div className='flex items-center gap-3'>
                  <img
                    src={
                      selectedReview.userAvatar ||
                      `https://api.dicebear.com/6.x/initials/svg?seed=${selectedReview.userName}`
                    }
                    alt={selectedReview.userName}
                    className='w-12 h-12 rounded-full border-2 border-gray-200 dark:border-gray-700'
                  />
                  <div>
                    <h4 className='font-semibold text-gray-900 dark:text-white'>
                      {selectedReview.userName}
                    </h4>
                    <div className='flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400'>
                      <Star className='w-4 h-4 text-yellow-500 fill-current' />
                      <span>{selectedReview.rating}/5</span>
                      <span>•</span>
                      <span>{formatDate(selectedReview.createdAt)}</span>
                    </div>
                  </div>
                </div>

                {/* Review Content */}
                <div>
                  <p className='text-gray-700 dark:text-gray-300 whitespace-pre-wrap'>
                    {selectedReview.comment}
                  </p>
                </div>

                {/* Review Images */}
                {selectedReview.images && selectedReview.images.length > 0 && (
                  <div className='grid grid-cols-2 gap-2'>
                    {selectedReview.images.map((image, index) => (
                      <img
                        key={index}
                        src={image}
                        alt={`Review image ${index + 1}`}
                        className='w-full h-32 object-cover rounded-lg border border-gray-200 dark:border-gray-700'
                      />
                    ))}
                  </div>
                )}

                {/* Rejection Reason Input */}
                {selectedReview.moderationStatus === 'PENDING' && (
                  <div>
                    <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                      Rejection Reason (if rejecting):
                    </label>
                    <textarea
                      value={rejectionReason}
                      onChange={e => setRejectionReason(e.target.value)}
                      placeholder='Enter reason for rejection...'
                      className='w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white'
                      rows={3}
                    />
                  </div>
                )}

                {/* Action Buttons */}
                <div className='flex items-center gap-2 pt-4 border-t border-gray-200 dark:border-gray-700'>
                  {selectedReview.moderationStatus === 'PENDING' && (
                    <>
                      <Button
                        variant='default'
                        onClick={() => handleApproveReview(selectedReview.id)}
                        disabled={approveReviewMutation.isPending}
                        className='bg-green-600 hover:bg-green-700'
                      >
                        <CheckCircle className='w-4 h-4 mr-1' />
                        Approve Review
                      </Button>
                      <Button
                        variant='destructive'
                        onClick={() => handleRejectReview(selectedReview.id)}
                        disabled={
                          rejectReviewMutation.isPending ||
                          !rejectionReason.trim()
                        }
                      >
                        <XCircle className='w-4 h-4 mr-1' />
                        Reject Review
                      </Button>
                    </>
                  )}

                  <Button
                    variant='outline'
                    onClick={() => {
                      setShowReviewModal(false);
                      setSelectedReview(null);
                      setRejectionReason('');
                    }}
                  >
                    Close
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
