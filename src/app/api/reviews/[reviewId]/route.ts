import {
  adminAuth as auth,
  adminFirestore as firestore,
} from '@/lib/firebase/admin';
import { NextRequest, NextResponse } from 'next/server';
import { apiLogger } from '@/lib/utils/logger';

// PUT /api/reviews/[reviewId] - Update a review
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ reviewId: string }> }
) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await auth.verifyIdToken(token);
    const userId = decodedToken.uid;

    const { reviewId } = await params;
    const body = await request.json();
    const { rating, comment, images } = body;

    // Get existing review
    const reviewDoc = await firestore.collection('reviews').doc(reviewId).get();
    if (!reviewDoc.exists) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 });
    }

    const reviewData = reviewDoc.data();

    // Check if user owns this review
    if (reviewData?.userId !== userId) {
      return NextResponse.json(
        { error: 'Not authorized to update this review' },
        { status: 403 }
      );
    }

    // Validation
    if (rating && (rating < 1 || rating > 5)) {
      return NextResponse.json(
        { error: 'Rating must be between 1 and 5' },
        { status: 400 }
      );
    }

    if (comment && comment.trim().length < 10) {
      return NextResponse.json(
        { error: 'Comment must be at least 10 characters' },
        { status: 400 }
      );
    }

    // Update review
    const updateData: any = {
      updatedAt: Date.now(),
    };

    if (rating) updateData.rating = rating;
    if (comment) updateData.comment = comment.trim();
    if (images)
      updateData.images = images.filter((img: string) => img.trim() !== '');

    await firestore.collection('reviews').doc(reviewId).update(updateData);

    // Update shop/product rating if rating changed
    if (rating) {
      if (reviewData?.shopId) {
        await updateShopRating(reviewData.shopId);
      } else if (reviewData?.productId) {
        await updateProductRating(reviewData.productId);
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    apiLogger.error('Error updating review:', error);
    return NextResponse.json(
      { error: 'Failed to update review' },
      { status: 500 }
    );
  }
}

// DELETE /api/reviews/[reviewId] - Delete a review
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ reviewId: string }> }
) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await auth.verifyIdToken(token);
    const userId = decodedToken.uid;

    const { reviewId } = await params;

    // Get existing review
    const reviewDoc = await firestore.collection('reviews').doc(reviewId).get();
    if (!reviewDoc.exists) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 });
    }

    const reviewData = reviewDoc.data();

    // Check if user owns this review or is admin
    const userDoc = await firestore.collection('users').doc(userId).get();
    const userData = userDoc.data();

    if (reviewData?.userId !== userId && userData?.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Not authorized to delete this review' },
        { status: 403 }
      );
    }

    // Delete review and its replies
    const batch = firestore.batch();

    // Delete the review
    batch.delete(firestore.collection('reviews').doc(reviewId));

    // Delete all replies
    const repliesSnapshot = await firestore
      .collection('reviewReplies')
      .where('reviewId', '==', reviewId)
      .get();

    repliesSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
    });

    await batch.commit();

    // Update shop/product rating
    if (reviewData?.shopId) {
      await updateShopRating(reviewData.shopId);
    } else if (reviewData?.productId) {
      await updateProductRating(reviewData.productId);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    apiLogger.error('Error deleting review:', error);
    return NextResponse.json(
      { error: 'Failed to delete review' },
      { status: 500 }
    );
  }
}

// Helper functions (same as in route.ts)
async function updateShopRating(shopId: string) {
  try {
    const reviewsSnapshot = await firestore
      .collection('reviews')
      .where('shopId', '==', shopId)
      .where('type', '==', 'SHOP')
      .where('moderationStatus', '==', 'APPROVED')
      .get();

    if (reviewsSnapshot.empty) {
      await firestore.collection('shops').doc(shopId).update({
        rating: 0,
        reviewsCount: 0,
        updatedAt: Date.now(),
      });
      return;
    }

    const reviews = reviewsSnapshot.docs.map(doc => doc.data());
    const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
    const averageRating = totalRating / reviews.length;
    const reviewsCount = reviews.length;

    await firestore.collection('shops').doc(shopId).update({
      rating: averageRating,
      reviewsCount,
      updatedAt: Date.now(),
    });
  } catch (error) {
    apiLogger.error('Error updating shop rating:', error);
  }
}

async function updateProductRating(productId: string) {
  try {
    const reviewsSnapshot = await firestore
      .collection('reviews')
      .where('productId', '==', productId)
      .where('type', '==', 'PRODUCT')
      .where('moderationStatus', '==', 'APPROVED')
      .get();

    if (reviewsSnapshot.empty) {
      await firestore.collection('products').doc(productId).update({
        rating: 0,
        reviewsCount: 0,
        updatedAt: Date.now(),
      });
      return;
    }

    const reviews = reviewsSnapshot.docs.map(doc => doc.data());
    const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
    const averageRating = totalRating / reviews.length;
    const reviewsCount = reviews.length;

    await firestore.collection('products').doc(productId).update({
      rating: averageRating,
      reviewsCount,
      updatedAt: Date.now(),
    });
  } catch (error) {
    apiLogger.error('Error updating product rating:', error);
  }
}
