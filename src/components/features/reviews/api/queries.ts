import { useAuth } from '@/lib/contexts/AuthContext';
import { Review, ReviewStats } from '@/types';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

interface ReviewsResponse {
  data: Review[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
    totalPages: number;
  };
}

interface ReviewsParams {
  shopId?: string;
  productId?: string;
  page?: number;
  limit?: number;
  sortBy?: 'newest' | 'oldest' | 'rating-high' | 'rating-low' | 'helpful';
  rating?: number;
}

// Fetch reviews with pagination
export function useReviews(params: ReviewsParams) {
  const { user, firebaseUser } = useAuth();

  return useInfiniteQuery({
    queryKey: ['reviews', params, user?.id], // Include user ID in key
    initialPageParam: 1,
    queryFn: async ({ pageParam = 1 }) => {
      const searchParams = new URLSearchParams({
        page: pageParam.toString(),
        limit: (params.limit || 10).toString(),
        ...(params.sortBy && { sortBy: params.sortBy }),
        ...(params.rating && { rating: params.rating.toString() }),
        ...(params.shopId && { shopId: params.shopId }),
        ...(params.productId && { productId: params.productId }),
      });

      // Add auth token to fetch user's pending reviews
      const headers: HeadersInit = {};
      if (firebaseUser) {
        try {
          const token = await firebaseUser.getIdToken();
          headers['Authorization'] = `Bearer ${token}`;
        } catch {
          // Continue without auth
        }
      }

      const response = await fetch(`/api/reviews?${searchParams}`, { headers });

      if (!response.ok) {
        throw new Error('Failed to fetch reviews');
      }

      return response.json() as Promise<ReviewsResponse>;
    },
    getNextPageParam: lastPage => {
      return lastPage.pagination.hasMore
        ? lastPage.pagination.page + 1
        : undefined;
    },
    enabled: !!(params.shopId || params.productId),
    gcTime: 1000 * 60 * 30, // 30 minutes
  });
}

// Fetch review statistics
export function useReviewStats(shopId?: string, productId?: string) {
  return useQuery({
    queryKey: ['reviewStats', shopId, productId],
    queryFn: async () => {
      const searchParams = new URLSearchParams({
        ...(shopId && { shopId }),
        ...(productId && { productId }),
      });

      const response = await fetch(`/api/reviews/stats?${searchParams}`);

      if (!response.ok) {
        throw new Error('Failed to fetch review stats');
      }

      return response.json() as Promise<ReviewStats>;
    },
    enabled: !!(shopId || productId),
    staleTime: 1000 * 60 * 10, // 10 minutes
    gcTime: 1000 * 60 * 30, // 30 minutes
  });
}

// Fetch user's review for a specific shop/product
export function useUserReview(shopId?: string, productId?: string) {
  const { firebaseUser } = useAuth();

  return useQuery({
    queryKey: ['userReview', firebaseUser?.uid, shopId, productId],
    queryFn: async () => {
      const searchParams = new URLSearchParams({
        ...(shopId && { shopId }),
        ...(productId && { productId }),
      });

      const response = await fetch(`/api/reviews/user?${searchParams}`, {
        headers: {
          Authorization: `Bearer ${await firebaseUser?.getIdToken()}`,
        },
      });

      if (!response.ok) {
        if (response.status === 404) {
          return null; // User hasn't reviewed yet
        }
        throw new Error('Failed to fetch user review');
      }

      return response.json() as Promise<Review>;
    },
    enabled: !!(firebaseUser && (shopId || productId)),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}
