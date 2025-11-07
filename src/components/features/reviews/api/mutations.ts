import { useAuth } from '@/lib/contexts/AuthContext';
import { db } from '@/lib/firebase/config';
import { sanitizeErrorMessage } from '@/lib/utils/error-sanitizer';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { addDoc, collection } from 'firebase/firestore';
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

// Create a new review using Firebase directly for realtime response
export function useCreateReview() {
  const { firebaseUser, user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateReviewData) => {
      if (!firebaseUser || !user) {
        throw new Error('Authentication required');
      }

      // Validate data
      if (!data.shopId && !data.productId) {
        throw new Error('Shop ID or Product ID is required');
      }

      if (!data.rating || data.rating < 1 || data.rating > 5) {
        throw new Error('Rating must be between 1 and 5');
      }

      if (!data.comment || data.comment.trim().length < 10) {
        throw new Error('Comment must be at least 10 characters');
      }

      // Create review data
      const userName =
        user.firstName || user.email?.split('@')[0] || 'Anonymous';
      const initials =
        user.firstName && user.lastName
          ? `${user.firstName} ${user.lastName}`
          : userName;

      const reviewData = {
        userId: firebaseUser.uid,
        userName,
        userAvatar:
          user.avatar ||
          `https://api.dicebear.com/6.x/initials/svg?seed=${encodeURIComponent(initials)}`,
        rating: data.rating,
        comment: data.comment.trim(),
        type: data.type,
        ...(data.shopId && { shopId: data.shopId }),
        ...(data.productId && { productId: data.productId }),
        images: (data.images || []).filter((img: string) => img.trim() !== ''),
        likes: 0,
        dislikes: 0,
        helpfulCount: 0,
        isVerified: true, // Authenticated users are verified
        orderVerified: false, // Can be updated later by backend
        isReported: false,
        moderationStatus: 'PENDING', // All reviews need admin approval
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      // Add review directly to Firestore
      const docRef = await addDoc(collection(db, 'reviews'), reviewData);

      // Return the review with its ID
      return {
        success: true,
        review: {
          id: docRef.id,
          ...reviewData,
          replies: [],
          isOwnReview: true,
        },
      };
    },
    onMutate: async newReview => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['reviews'] });

      // Build query key to match all possible query variants
      // We'll update ALL matching queries to ensure optimistic update is visible
      const previousData: any[] = [];

      // Get all queries that match this shop/product
      const queries = queryClient.getQueriesData({
        queryKey: ['reviews'],
        exact: false,
      });

      // Create optimistic review once (performance optimization)
      const userName = user?.firstName || 'You';
      const initials =
        user?.firstName && user?.lastName
          ? `${user.firstName} ${user.lastName}`
          : userName;

      const optimisticReview = {
        id: `temp-${Date.now()}`,
        userId: firebaseUser?.uid,
        userName,
        userAvatar:
          user?.avatar ||
          `https://api.dicebear.com/6.x/initials/svg?seed=${encodeURIComponent(initials)}`,
        rating: newReview.rating,
        comment: newReview.comment,
        images: newReview.images || [],
        shopId: newReview.shopId,
        productId: newReview.productId,
        type: newReview.type,
        moderationStatus: 'PENDING',
        isOptimistic: true,
        isOwnReview: true,
        helpfulCount: 0,
        likes: 0,
        dislikes: 0,
        isVerified: true,
        orderVerified: false,
        isReported: false,
        replies: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      // Update ALL matching queries in one pass (performance optimization)
      queries.forEach(([queryKey, data]) => {
        previousData.push({ key: queryKey, data });

        const key = queryKey as any[];
        const params = key[1];
        const matchesShop =
          newReview.shopId && params?.shopId === newReview.shopId;
        const matchesProduct =
          newReview.productId && params?.productId === newReview.productId;

        if (!matchesShop && !matchesProduct) return;

        queryClient.setQueryData(queryKey, (old: any) => {
          if (!old) {
            return {
              pages: [
                {
                  data: [optimisticReview],
                  pagination: {
                    page: 1,
                    limit: 10,
                    total: 1,
                    hasMore: false,
                    totalPages: 1,
                  },
                },
              ],
              pageParams: [1],
            };
          }

          // Update first page with new review
          const newPages = old.pages ? [...old.pages] : [];
          if (newPages[0]) {
            newPages[0] = {
              ...newPages[0],
              data: [optimisticReview, ...(newPages[0].data || [])],
            };
          }

          return {
            ...old,
            pages: newPages,
          };
        });
      });

      return { previousData };
    },
    onSuccess: (result, variables) => {
      // Replace optimistic review with real data in ALL matching queries (performance optimized)
      const queries = queryClient.getQueriesData({
        queryKey: ['reviews'],
        exact: false,
      });

      queries.forEach(([queryKey, data]) => {
        const key = queryKey as any[];
        const params = key[1];
        const matchesShop =
          variables.shopId && params?.shopId === variables.shopId;
        const matchesProduct =
          variables.productId && params?.productId === variables.productId;

        if (!matchesShop && !matchesProduct) return;

        queryClient.setQueryData(queryKey, (old: any) => {
          if (!old || !old.pages) return old;

          // Replace optimistic review with real review in all pages
          const newPages = old.pages.map((page: any) => ({
            ...page,
            data: page.data.map((review: any) =>
              review.isOptimistic
                ? { ...result.review, isOwnReview: true }
                : review
            ),
          }));

          return {
            ...old,
            pages: newPages,
          };
        });
      });

      // Invalidate review stats only (minimal refetch)
      queryClient.invalidateQueries({
        queryKey: ['reviewStats'],
      });

      toast.success('Review submitted successfully!');
    },
    onError: (error: Error, variables, context: any) => {
      // Rollback all queries on error (performance optimized - single pass)
      if (context?.previousData) {
        context.previousData.forEach(({ key, data }: any) => {
          queryClient.setQueryData(key, data);
        });
      }
      toast.error(sanitizeErrorMessage(error));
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
      toast.error(sanitizeErrorMessage(error));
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
      toast.error(sanitizeErrorMessage(error));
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
      toast.error(sanitizeErrorMessage(error));
    },
  });
}

// Reply to a review using Firebase directly
export function useReplyToReview() {
  const { firebaseUser, user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      reviewId,
      comment,
    }: {
      reviewId: string;
      comment: string;
    }) => {
      if (!firebaseUser || !user) {
        throw new Error('Authentication required');
      }

      if (!comment || comment.trim().length < 3) {
        throw new Error('Reply must be at least 3 characters');
      }

      // Create reply data
      const userName =
        user.firstName || user.email?.split('@')[0] || 'Anonymous';
      const initials =
        user.firstName && user.lastName
          ? `${user.firstName} ${user.lastName}`
          : userName;

      const replyData = {
        reviewId,
        userId: firebaseUser.uid,
        userName,
        userAvatar:
          user.avatar ||
          `https://api.dicebear.com/6.x/initials/svg?seed=${encodeURIComponent(initials)}`,
        comment: comment.trim(),
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      // Add reply directly to Firestore
      const docRef = await addDoc(collection(db, 'reviewReplies'), replyData);

      return {
        success: true,
        reply: {
          id: docRef.id,
          ...replyData,
        },
      };
    },
    onSuccess: () => {
      // Invalidate reviews to refetch with new replies
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      toast.success('Reply added successfully!');
    },
    onError: (error: Error) => {
      toast.error(sanitizeErrorMessage(error));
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
      toast.error(sanitizeErrorMessage(error));
    },
  });
}
