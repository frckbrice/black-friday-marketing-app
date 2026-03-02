import { adminFirestore as firestore } from '@/lib/firebase/admin';
import { Review, ReviewStats } from '@/types';
import { NextRequest, NextResponse } from 'next/server';
import { apiLogger } from '@/lib/utils/logger';

// GET /api/reviews/stats - Get review statistics for a shop or product
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const shopId = searchParams.get('shopId');
    const productId = searchParams.get('productId');

    if (!shopId && !productId) {
      return NextResponse.json(
        { error: 'Shop ID or Product ID is required' },
        { status: 400 }
      );
    }

    // Build query
    let query: FirebaseFirestore.Query = firestore.collection('reviews');

    if (shopId) {
      query = query.where('shopId', '==', shopId).where('type', '==', 'SHOP');
    } else if (productId) {
      query = query
        .where('productId', '==', productId)
        .where('type', '==', 'PRODUCT');
    }

    // Only include approved reviews
    query = query.where('moderationStatus', '==', 'APPROVED');

    const snapshot = await query.get();
    const reviews = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    }));

    if (reviews.length === 0) {
      const emptyStats: ReviewStats = {
        totalReviews: 0,
        averageRating: 0,
        ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        recentReviews: [],
        topReviews: [],
      };
      return NextResponse.json(emptyStats);
    }

    // Calculate statistics
    const totalReviews = reviews.length;
    const totalRating = reviews.reduce(
      (sum, review: any) => sum + review.rating,
      0
    );
    const averageRating = totalRating / totalReviews;

    // Rating distribution
    const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    reviews.forEach((review: any) => {
      if (review.rating >= 1 && review.rating <= 5) {
        ratingDistribution[review.rating as keyof typeof ratingDistribution]++;
      }
    });

    // Recent reviews (last 10, sorted by date)
    const recentReviews = reviews
      .sort((a: any, b: any) => b.createdAt - a.createdAt)
      .slice(0, 10) as Review[];

    // Top reviews (highest rated + most helpful, limited to 5)
    const topReviews = reviews
      .filter((review: any) => review.rating >= 4) // 4+ stars
      .sort((a: any, b: any) => {
        // Sort by rating first, then by helpful count
        const ratingDiff = b.rating - a.rating;
        if (ratingDiff !== 0) return ratingDiff;
        return (b.helpfulCount || 0) - (a.helpfulCount || 0);
      })
      .slice(0, 5) as Review[];

    const stats: ReviewStats = {
      totalReviews,
      averageRating: Math.round(averageRating * 10) / 10, // Round to 1 decimal
      ratingDistribution,
      recentReviews,
      topReviews,
    };

    return NextResponse.json(stats);
  } catch (error) {
    apiLogger.error('Error fetching review stats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch review statistics' },
      { status: 500 }
    );
  }
}
