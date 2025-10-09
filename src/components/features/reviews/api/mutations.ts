import { useAuth } from '@/lib/contexts/AuthContext';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

interface CreateReviewData {
  shopId?: string;
  productId?: string;
  rating: number;
  comment: string;
  images?: string[];
  type: 'SHOP' | 'PRODUCT';
}

interface UpdateReviewData {
  rating?: number;
  comment?: string;
  images?: string[];
}

// Create a new review
export function useCreateReview() {
  const { firebaseUser, user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateReviewData) => {
      if (!firebaseUser) {
        throw new Error('Authentication required');
      }

      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${await firebaseUser.getIdToken()}`,
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create review');
      }

      return response.json();
    },
    onMutate: async newReview => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['reviews'] });

      // Snapshot the previous reviews
      const queryKey = [
        'reviews',
        { shopId: newReview.shopId, productId: newReview.productId },
      ];
      const previousReviews = queryClient.getQueryData(queryKey);

      // Optimistically update to the new value
      queryClient.setQueryData(queryKey, (old: any) => {
        if (!old) return old;

        // Create optimistic review
        const optimisticReview = {
          id: `temp-${Date.now()}`,
          userId: firebaseUser?.uid,
          userName: user?.firstName || 'You',
          userAvatar: user?.avatar || '',
          rating: newReview.rating,
          comment: newReview.comment,
          images: newReview.images || [],
          shopId: newReview.shopId,
          productId: newReview.productId,
          status: 'PENDING',
          helpful: 0,
          notHelpful: 0,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          isOptimistic: true, // Flag for UI
        };

        // Add to the beginning of the list
        return {
          ...old,
          reviews: [optimisticReview, ...(old.reviews || [])],
        };
      });

      return { previousReviews, queryKey };
    },
    onSuccess: (result, variables) => {
      // Invalidate all review queries - broader invalidation to catch all variants
      queryClient.invalidateQueries({
        queryKey: ['reviews'],
        refetchType: 'active',
      });

      // Invalidate review stats
      queryClient.invalidateQueries({
        queryKey: ['reviewStats'],
        refetchType: 'active',
      });

      // Update user review cache
      queryClient.setQueryData(
        [
          'userReview',
          firebaseUser?.uid,
          variables.shopId,
          variables.productId,
        ],
        result.review
      );

      toast.success(
        'Review submitted successfully! It will be visible after admin approval.'
      );
    },
    onError: (error: Error, variables, context: any) => {
      // Rollback on error
      if (context?.previousReviews && context?.queryKey) {
        queryClient.setQueryData(context.queryKey, context.previousReviews);
      }
      toast.error(error.message || 'Failed to create review');
    },
  });
}

// Update an existing review
export function useUpdateReview() {
  const { firebaseUser } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      reviewId,
      data,
    }: {
      reviewId: string;
      data: UpdateReviewData;
    }) => {
      if (!firebaseUser) {
        throw new Error('Authentication required');
      }

      const response = await fetch(`/api/reviews/${reviewId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${await firebaseUser.getIdToken()}`,
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update review');
      }

      return response.json();
    },
    onSuccess: (_, variables) => {
      // Invalidate all review-related queries
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      queryClient.invalidateQueries({ queryKey: ['reviewStats'] });
      queryClient.invalidateQueries({ queryKey: ['userReview'] });

      toast.success('Review updated successfully!');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to update review');
    },
  });
}

// Delete a review
export function useDeleteReview() {
  const { firebaseUser } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (reviewId: string) => {
      if (!firebaseUser) {
        throw new Error('Authentication required');
      }

      const response = await fetch(`/api/reviews/${reviewId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${await firebaseUser.getIdToken()}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete review');
      }

      return response.json();
    },
    onSuccess: () => {
      // Invalidate all review-related queries
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      queryClient.invalidateQueries({ queryKey: ['reviewStats'] });
      queryClient.invalidateQueries({ queryKey: ['userReview'] });

      toast.success('Review deleted successfully!');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to delete review');
    },
  });
}

// Mark review as helpful/not helpful
export function useMarkReviewHelpful() {
  const { firebaseUser } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      reviewId,
      helpful,
    }: {
      reviewId: string;
      helpful: boolean;
    }) => {
      if (!firebaseUser) {
        throw new Error('Authentication required');
      }

      const response = await fetch(`/api/reviews/${reviewId}/helpful`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${await firebaseUser.getIdToken()}`,
        },
        body: JSON.stringify({ helpful }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to mark review');
      }

      return response.json();
    },
    onSuccess: () => {
      // Invalidate reviews to refetch updated helpful counts
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to update review');
    },
  });
}

// Reply to a review
export function useReplyToReview() {
  const { firebaseUser } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      reviewId,
      comment,
    }: {
      reviewId: string;
      comment: string;
    }) => {
      if (!firebaseUser) {
        throw new Error('Authentication required');
      }

      const response = await fetch(`/api/reviews/${reviewId}/replies`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${await firebaseUser.getIdToken()}`,
        },
        body: JSON.stringify({ comment }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to reply to review');
      }

      return response.json();
    },
    onSuccess: () => {
      // Invalidate reviews to refetch with new replies
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      toast.success('Reply added successfully!');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to add reply');
    },
  });
}

// Report a review
export function useReportReview() {
  const { firebaseUser } = useAuth();

  return useMutation({
    mutationFn: async (reviewId: string) => {
      if (!firebaseUser) {
        throw new Error('Authentication required');
      }

      const response = await fetch(`/api/reviews/${reviewId}/report`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${await firebaseUser.getIdToken()}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to report review');
      }

      return response.json();
    },
    onSuccess: () => {
      toast.success(
        'Review reported successfully. Thank you for helping us maintain quality!'
      );
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to report review');
    },
  });
}
