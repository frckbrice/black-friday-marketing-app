import { useAuth } from '@/lib/contexts/AuthContext';
import { db } from '@/lib/firebase/config';
import { apiLogger } from '@/lib/utils/logger';
import { Review, ReviewStats } from '@/types';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import {
  collection,
  limit as firestoreLimit,
  getDocs,
  orderBy,
  query,
  QueryConstraint,
  where,
} from 'firebase/firestore';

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

// Fetch reviews with pagination using Firebase directly for realtime updates
export function useReviews(params: ReviewsParams) {
  const { user, firebaseUser } = useAuth();

  return useInfiniteQuery({
    queryKey: ['reviews', { ...params }, user?.id, firebaseUser?.uid], // Include both user ID and firebase UID
    initialPageParam: 1,
    queryFn: async ({ pageParam = 1 }) => {
      const limitCount = params.limit || 10;
      const constraints: QueryConstraint[] = [];

      // Add filters
      if (params.shopId) {
        constraints.push(where('shopId', '==', params.shopId));
        constraints.push(where('type', '==', 'SHOP'));
      } else if (params.productId) {
        constraints.push(where('productId', '==', params.productId));
        constraints.push(where('type', '==', 'PRODUCT'));
      }

      if (params.rating) {
        constraints.push(where('rating', '==', params.rating));
      }

      // Fetch APPROVED reviews for everyone
      const approvedConstraints = [
        ...constraints,
        where('moderationStatus', '==', 'APPROVED'),
      ];

      // Apply sorting
      switch (params.sortBy) {
        case 'oldest':
          approvedConstraints.push(orderBy('createdAt', 'asc'));
          break;
        case 'rating-high':
          approvedConstraints.push(orderBy('rating', 'desc'));
          approvedConstraints.push(orderBy('createdAt', 'desc'));
          break;
        case 'rating-low':
          approvedConstraints.push(orderBy('rating', 'asc'));
          approvedConstraints.push(orderBy('createdAt', 'desc'));
          break;
        case 'helpful':
          approvedConstraints.push(orderBy('helpfulCount', 'desc'));
          approvedConstraints.push(orderBy('createdAt', 'desc'));
          break;
        case 'newest':
        default:
          approvedConstraints.push(orderBy('createdAt', 'desc'));
          break;
      }

      approvedConstraints.push(firestoreLimit(limitCount));

      const approvedQuery = query(
        collection(db, 'reviews'),
        ...approvedConstraints
      );
      const approvedSnapshot = await getDocs(approvedQuery);

      // Fetch replies for each review
      const approvedReviews: Review[] = await Promise.all(
        approvedSnapshot.docs.map(async doc => {
          const reviewData = doc.data();
          const repliesQuery = query(
            collection(db, 'reviewReplies'),
            where('reviewId', '==', doc.id),
            orderBy('createdAt', 'asc')
          );
          const repliesSnapshot = await getDocs(repliesQuery);
          const replies = repliesSnapshot.docs.map(replyDoc => {
            const replyData = replyDoc.data();
            return {
              id: replyDoc.id,
              ...replyData,
              // Ensure avatar fallback for replies
              userAvatar:
                replyData.userAvatar ||
                `https://api.dicebear.com/6.x/initials/svg?seed=${encodeURIComponent(replyData.userName || 'User')}`,
            };
          });

          return {
            id: doc.id,
            ...reviewData,
            replies,
            // Ensure avatar fallback for reviews
            userAvatar:
              reviewData.userAvatar ||
              `https://api.dicebear.com/6.x/initials/svg?seed=${encodeURIComponent(reviewData.userName || 'User')}`,
          } as Review;
        })
      );

      // Fetch user's OWN reviews (including pending ones) if authenticated
      let userReviews: Review[] = [];

      // Fetch user reviews - use user.id if firebaseUser isn't available yet
      if ((firebaseUser || user) && pageParam === 1) {
        const userId = firebaseUser?.uid || user?.id;

        if (!userId) {
          const allReviews = approvedReviews;
          const result = {
            data: allReviews,
            pagination: {
              page: pageParam,
              limit: limitCount,
              total: allReviews.length,
              hasMore: allReviews.length === limitCount,
              totalPages: 1,
            },
          };
          return result as ReviewsResponse;
        }

        // Simplified query - avoid composite index requirement (better performance!)
        // Fetch ALL user reviews, then filter in JavaScript
        const userQuery = query(
          collection(db, 'reviews'),
          where('userId', '==', userId),
          orderBy('createdAt', 'desc')
        );

        try {
          const userSnapshot = await getDocs(userQuery);

          // Filter in JavaScript for this specific shop/product
          const relevantDocs = userSnapshot.docs.filter(doc => {
            const data = doc.data();
            if (params.shopId) {
              return data.shopId === params.shopId && data.type === 'SHOP';
            } else if (params.productId) {
              return (
                data.productId === params.productId && data.type === 'PRODUCT'
              );
            }
            return false;
          });

          // Fetch replies for user's reviews too
          const userReviewsWithReplies = await Promise.all(
            relevantDocs.map(async doc => {
              const reviewData = doc.data();
              const repliesQuery = query(
                collection(db, 'reviewReplies'),
                where('reviewId', '==', doc.id),
                orderBy('createdAt', 'asc')
              );
              const repliesSnapshot = await getDocs(repliesQuery);
              const replies = repliesSnapshot.docs.map(replyDoc => {
                const replyData = replyDoc.data();
                return {
                  id: replyDoc.id,
                  ...replyData,
                  // Ensure avatar fallback for replies
                  userAvatar:
                    replyData.userAvatar ||
                    `https://api.dicebear.com/6.x/initials/svg?seed=${encodeURIComponent(replyData.userName || 'User')}`,
                };
              });

              return {
                id: doc.id,
                ...reviewData,
                replies,
                isOwnReview: true,
                // Ensure avatar fallback for user's reviews
                userAvatar:
                  reviewData.userAvatar ||
                  `https://api.dicebear.com/6.x/initials/svg?seed=${encodeURIComponent(reviewData.userName || 'User')}`,
              } as unknown as Review;
            })
          );

          // Include ALL user reviews (don't filter out approved ones)
          userReviews = userReviewsWithReplies;
        } catch (error) {
          apiLogger.error('Error fetching user reviews:', error);
          // Continue with approved reviews only
        }
      }

      // Merge user's reviews at the beginning (approved reviews already filtered to avoid duplicates)
      const approvedReviewsFiltered = approvedReviews.filter(
        approved => !userReviews.some(userRev => userRev.id === approved.id)
      );

      const allReviews = [...userReviews, ...approvedReviewsFiltered];

      const result = {
        data: allReviews,
        pagination: {
          page: pageParam,
          limit: limitCount,
          total: allReviews.length,
          hasMore: approvedReviewsFiltered.length === limitCount,
          totalPages: 1,
        },
      };

      return result as ReviewsResponse;
    },
    getNextPageParam: lastPage => {
      return lastPage.pagination.hasMore
        ? lastPage.pagination.page + 1
        : undefined;
    },
    enabled: !!(params.shopId || params.productId), // Don't wait for auth - fetch approved reviews immediately
    staleTime: 0, // Always fetch fresh data for realtime updates
    gcTime: 1000 * 60 * 30, // 30 minutes
    refetchOnMount: 'always', // Refetch when component mounts
  });
}

// Fetch review statistics using Firebase directly for realtime counts
export function useReviewStats(shopId?: string, productId?: string) {
  const { firebaseUser } = useAuth();

  return useQuery({
    queryKey: ['reviewStats', shopId, productId, firebaseUser?.uid],
    queryFn: async () => {
      const constraints: QueryConstraint[] = [];

      // Add filters
      if (shopId) {
        constraints.push(where('shopId', '==', shopId));
        constraints.push(where('type', '==', 'SHOP'));
      } else if (productId) {
        constraints.push(where('productId', '==', productId));
        constraints.push(where('type', '==', 'PRODUCT'));
      }

      // Fetch APPROVED reviews
      const approvedQuery = query(
        collection(db, 'reviews'),
        ...constraints,
        where('moderationStatus', '==', 'APPROVED')
      );
      const approvedSnapshot = await getDocs(approvedQuery);
      const approvedReviews = approvedSnapshot.docs.map(doc => doc.data());

      // Fetch user's own reviews (if authenticated)
      let userReviews: any[] = [];
      if (firebaseUser) {
        const userQuery = query(
          collection(db, 'reviews'),
          ...constraints,
          where('userId', '==', firebaseUser.uid)
        );
        const userSnapshot = await getDocs(userQuery);
        userReviews = userSnapshot.docs
          .map(doc => doc.data())
          .filter(
            review =>
              // Only add if not already in approved reviews
              !approvedReviews.some(
                (approved: any) =>
                  approved.userId === review.userId &&
                  approved.createdAt === review.createdAt
              )
          );
      }

      // Combine all reviews for stats calculation
      const allReviews = [...approvedReviews, ...userReviews];

      // Calculate stats
      const totalReviews = allReviews.length;
      const averageRating =
        totalReviews > 0
          ? allReviews.reduce(
              (sum: number, review: any) => sum + review.rating,
              0
            ) / totalReviews
          : 0;

      // Count ratings by star
      const ratingCounts = {
        1: allReviews.filter((r: any) => r.rating === 1).length,
        2: allReviews.filter((r: any) => r.rating === 2).length,
        3: allReviews.filter((r: any) => r.rating === 3).length,
        4: allReviews.filter((r: any) => r.rating === 4).length,
        5: allReviews.filter((r: any) => r.rating === 5).length,
      };

      // Get top reviews (most helpful, up to 3)
      const topReviews = allReviews
        .sort((a: any, b: any) => (b.helpfulCount || 0) - (a.helpfulCount || 0))
        .slice(0, 3);

      return {
        averageRating,
        totalReviews,
        ratingDistribution: ratingCounts,
        topReviews: topReviews || [],
      } as ReviewStats;
    },
    enabled: !!(shopId || productId),
    staleTime: 0, // Always fresh for realtime updates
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
