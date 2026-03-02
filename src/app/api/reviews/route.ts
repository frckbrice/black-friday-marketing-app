import {
  adminAuth as auth,
  adminFirestore as firestore,
} from '@/lib/firebase/admin';
import { logger } from '@/lib/utils/logger';
import { Review } from '@/types';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/reviews - Get reviews for a shop or product
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const shopId = searchParams.get('shopId');
  const productId = searchParams.get('productId');
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '10');
  const sortBy = searchParams.get('sortBy') || 'newest'; // newest, oldest, rating-high, rating-low, helpful
  const rating = searchParams.get('rating'); // Filter by specific rating

  try {
    // Get userId from auth header if present (to show user's pending reviews)
    let currentUserId: string | null = null;
    try {
      const authHeader = request.headers.get('authorization');
      if (authHeader?.startsWith('Bearer ')) {
        const token = authHeader.split('Bearer ')[1];
        const decodedToken = await auth.verifyIdToken(token);
        currentUserId = decodedToken.uid;
      }
    } catch {
      // No auth or invalid token - will only show approved reviews
    }

    if (!shopId && !productId) {
      return NextResponse.json(
        { error: 'Shop ID or Product ID is required' },
        { status: 400 }
      );
    }

    // Build query for approved reviews
    let query: FirebaseFirestore.Query = firestore.collection('reviews');

    if (shopId) {
      query = query.where('shopId', '==', shopId).where('type', '==', 'SHOP');
    } else if (productId) {
      query = query
        .where('productId', '==', productId)
        .where('type', '==', 'PRODUCT');
    }

    // Filter by rating if specified
    if (rating) {
      query = query.where('rating', '==', parseInt(rating));
    }

    // Show approved reviews (pending reviews will be fetched separately)
    query = query.where('moderationStatus', '==', 'APPROVED');

    // Apply sorting
    switch (sortBy) {
      case 'oldest':
        query = query.orderBy('createdAt', 'asc');
        break;
      case 'rating-high':
        query = query.orderBy('rating', 'desc').orderBy('createdAt', 'desc');
        break;
      case 'rating-low':
        query = query.orderBy('rating', 'asc').orderBy('createdAt', 'desc');
        break;
      case 'helpful':
        query = query
          .orderBy('helpfulCount', 'desc')
          .orderBy('createdAt', 'desc');
        break;
      case 'newest':
      default:
        query = query.orderBy('createdAt', 'desc');
        break;
    }

    // Pagination
    const offset = (page - 1) * limit;
    if (offset > 0) {
      const startAfterSnapshot = await query.limit(offset).get();
      if (!startAfterSnapshot.empty) {
        const lastDoc =
          startAfterSnapshot.docs[startAfterSnapshot.docs.length - 1];
        query = query.startAfter(lastDoc);
      }
    }

    query = query.limit(limit);

    const snapshot = await query.get();
    const reviews: Review[] = [];

    for (const doc of snapshot.docs) {
      const data = doc.data();

      // Get replies for each review
      const repliesSnapshot = await firestore
        .collection('reviewReplies')
        .where('reviewId', '==', doc.id)
        .orderBy('createdAt', 'asc')
        .get();

      const replies = repliesSnapshot.docs.map(
        (replyDoc: FirebaseFirestore.QueryDocumentSnapshot) => ({
          id: replyDoc.id,
          ...replyDoc.data(),
        })
      );

      reviews.push({
        id: doc.id,
        ...data,
        replies,
      } as Review);
    }

    // If user is authenticated and on first page, fetch their pending reviews
    let userPendingReviews: Review[] = [];
    if (currentUserId && page === 1) {
      let pendingQuery: FirebaseFirestore.Query =
        firestore.collection('reviews');

      if (shopId) {
        pendingQuery = pendingQuery
          .where('shopId', '==', shopId)
          .where('type', '==', 'SHOP');
      } else if (productId) {
        pendingQuery = pendingQuery
          .where('productId', '==', productId)
          .where('type', '==', 'PRODUCT');
      }

      pendingQuery = pendingQuery
        .where('userId', '==', currentUserId)
        .where('moderationStatus', '==', 'PENDING')
        .orderBy('createdAt', 'desc');

      const pendingSnapshot = await pendingQuery.get();

      for (const doc of pendingSnapshot.docs) {
        const data = doc.data();

        // Get replies
        const repliesSnapshot = await firestore
          .collection('reviewReplies')
          .where('reviewId', '==', doc.id)
          .orderBy('createdAt', 'asc')
          .get();

        const replies = repliesSnapshot.docs.map(
          (replyDoc: FirebaseFirestore.QueryDocumentSnapshot) => ({
            id: replyDoc.id,
            ...replyDoc.data(),
          })
        );

        userPendingReviews.push({
          id: doc.id,
          ...data,
          replies,
          isPending: true, // Flag for UI to show pending badge
        } as unknown as Review);
      }
    }

    // Merge user's pending reviews at the beginning
    const allReviews = [...userPendingReviews, ...reviews];

    // Get total count for pagination
    const totalSnapshot = await firestore
      .collection('reviews')
      .where(shopId ? 'shopId' : 'productId', '==', shopId || productId)
      .where('type', '==', shopId ? 'SHOP' : 'PRODUCT')
      .where('moderationStatus', '==', 'APPROVED')
      .get();

    const total = totalSnapshot.size;
    const hasMore = page * limit < total;

    return NextResponse.json({
      data: allReviews,
      pagination: {
        page,
        limit,
        total,
        hasMore,
        totalPages: Math.ceil(total / limit),
        userPendingCount: userPendingReviews.length,
      },
    });
  } catch (error) {
    logger.error('Error fetching reviews', { error, shopId, productId });
    return NextResponse.json(
      { error: 'Failed to fetch reviews' },
      { status: 500 }
    );
  }
}

// POST /api/reviews - Create a new review
export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await auth.verifyIdToken(token);
    const userId = decodedToken.uid;

    const body = await request.json();
    const { shopId, productId, rating, comment, images = [], type } = body;

    // Validation
    if (!shopId && !productId) {
      return NextResponse.json(
        { error: 'Shop ID or Product ID is required' },
        { status: 400 }
      );
    }

    if (!rating || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: 'Rating must be between 1 and 5' },
        { status: 400 }
      );
    }

    if (!comment || comment.trim().length < 10) {
      return NextResponse.json(
        { error: 'Comment must be at least 10 characters' },
        { status: 400 }
      );
    }

    if (!type || !['SHOP', 'PRODUCT'].includes(type)) {
      return NextResponse.json(
        { error: 'Invalid review type' },
        { status: 400 }
      );
    }

    // disable multiple reviews
    //   const existingReview = await firestore
    //   .collection('reviews')
    //   .where('userId', '==', userId)
    //   .where(shopId ? 'shopId' : 'productId', '==', shopId || productId)
    //   .where('type', '==', type)
    //   .get();

    // if (!existingReview.empty) {
    //   return NextResponse.json(
    //     { error: 'You have already reviewed this item' },
    //     { status: 400 }
    //   );
    // }
    // Note: Users can now submit multiple reviews for the same shop/product
    // This allows customers to review at different times/purchases

    // Get user info
    const userDoc = await firestore.collection('users').doc(userId).get();
    const userData = userDoc.data();

    if (!userData) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Check if user has purchased from this shop (for order verification)
    let orderVerified = false;
    if (shopId) {
      const orderSnapshot = await firestore
        .collection('orders')
        .where('userId', '==', userId)
        .where('shopId', '==', shopId)
        .where('status', '==', 'completed')
        .limit(1)
        .get();

      orderVerified = !orderSnapshot.empty;
    } else if (productId) {
      const orderSnapshot = await firestore
        .collection('orders')
        .where('userId', '==', userId)
        .where('items.productId', 'array-contains', productId)
        .where('status', '==', 'completed')
        .limit(1)
        .get();

      orderVerified = !orderSnapshot.empty;
    }

    const reviewData = {
      userId,
      userName: userData.name || userData.email?.split('@')[0] || 'Anonymous',
      userAvatar:
        userData.photoURL ||
        `https://api.dicebear.com/6.x/initials/svg?seed=${userData.name || 'User'}`,
      rating,
      comment: comment.trim(),
      type,
      ...(shopId && { shopId }),
      ...(productId && { productId }),
      images: images.filter((img: string) => img.trim() !== ''),
      likes: 0,
      dislikes: 0,
      helpfulCount: 0,
      isVerified: userData.isVerified || false,
      orderVerified,
      isReported: false,
      moderationStatus: 'PENDING', // All reviews need admin approval
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const docRef = await firestore.collection('reviews').add(reviewData);

    // Update shop/product rating
    if (shopId) {
      await updateShopRating(shopId);
    } else if (productId) {
      await updateProductRating(productId);
    }

    return NextResponse.json(
      {
        success: true,
        review: {
          id: docRef.id,
          ...reviewData,
          replies: [],
        },
      },
      { status: 201 }
    );
  } catch (error) {
    logger.error('Error creating review:', error);
    return NextResponse.json(
      { error: 'Failed to create review' },
      { status: 500 }
    );
  }
}

// Helper function to update shop rating
async function updateShopRating(shopId: string) {
  try {
    const reviewsSnapshot = await firestore
      .collection('reviews')
      .where('shopId', '==', shopId)
      .where('type', '==', 'SHOP')
      .where('moderationStatus', '==', 'APPROVED')
      .get();

    if (reviewsSnapshot.empty) return;

    const reviews = reviewsSnapshot.docs.map(
      (doc: FirebaseFirestore.QueryDocumentSnapshot) => doc.data()
    );
    const totalRating = reviews.reduce(
      (sum: number, review: any) => sum + review.rating,
      0
    );
    const averageRating = totalRating / reviews.length;
    const reviewsCount = reviews.length;

    await firestore.collection('shops').doc(shopId).update({
      rating: averageRating,
      reviewsCount,
      updatedAt: Date.now(),
    });
  } catch (error) {
    logger.error('Error updating shop rating:', error);
  }
}

// Helper function to update product rating
async function updateProductRating(productId: string) {
  try {
    const reviewsSnapshot = await firestore
      .collection('reviews')
      .where('productId', '==', productId)
      .where('type', '==', 'PRODUCT')
      .where('moderationStatus', '==', 'APPROVED')
      .get();

    if (reviewsSnapshot.empty) return;

    const reviews = reviewsSnapshot.docs.map(
      (doc: FirebaseFirestore.QueryDocumentSnapshot) => doc.data()
    );
    const totalRating = reviews.reduce(
      (sum: number, review: any) => sum + review.rating,
      0
    );
    const averageRating = totalRating / reviews.length;
    const reviewsCount = reviews.length;

    await firestore.collection('products').doc(productId).update({
      rating: averageRating,
      reviewsCount,
      updatedAt: Date.now(),
    });
  } catch (error) {
    logger.error('Error updating product rating:', error);
  }
}
