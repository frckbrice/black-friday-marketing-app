import {
  adminAuth as auth,
  adminFirestore as firestore,
} from '@/lib/firebase/admin';
import { NextRequest, NextResponse } from 'next/server';

// PUT /api/admin/reviews/[reviewId] - Approve/reject a review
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

    // Get user role from users collection
    const userDoc = await firestore
      .collection('users')
      .doc(decodedToken.uid)
      .get();
    const userData = userDoc.data();

    if (!userData || userData.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    const { reviewId } = await params;
    const body = await request.json();
    const { status, reason } = body; // status: 'APPROVED' | 'REJECTED', reason: optional rejection reason

    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    // Update review status
    const updateData: {
      moderationStatus: string;
      moderatedAt: number;
      moderatedBy: string;
      updatedAt: number;
      rejectionReason?: string;
    } = {
      moderationStatus: status,
      moderatedAt: Date.now(),
      moderatedBy: decodedToken.uid,
      updatedAt: Date.now(),
    };

    if (status === 'REJECTED' && reason) {
      updateData.rejectionReason = reason;
    }

    await firestore.collection('reviews').doc(reviewId).update(updateData);

    // If approved, update shop/product rating
    if (status === 'APPROVED') {
      const reviewDoc = await firestore
        .collection('reviews')
        .doc(reviewId)
        .get();
      const reviewData = reviewDoc.data();

      if (reviewData) {
        if (reviewData.shopId) {
          await updateShopRating(reviewData.shopId);
        } else if (reviewData.productId) {
          await updateProductRating(reviewData.productId);
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: `Review ${status.toLowerCase()} successfully`,
    });
  } catch (error) {
    // Log error for monitoring
    return NextResponse.json(
      { error: 'Failed to moderate review' },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/reviews/[reviewId] - Delete a review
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

    // Get user role from users collection
    const userDoc = await firestore
      .collection('users')
      .doc(decodedToken.uid)
      .get();
    const userData = userDoc.data();

    if (!userData || userData.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    const { reviewId } = await params;

    // Delete the review
    await firestore.collection('reviews').doc(reviewId).delete();

    // Delete all replies to this review
    const repliesSnapshot = await firestore
      .collection('reviewReplies')
      .where('reviewId', '==', reviewId)
      .get();

    const batch = firestore.batch();
    repliesSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
    });

    if (!repliesSnapshot.empty) {
      await batch.commit();
    }

    return NextResponse.json({
      success: true,
      message: 'Review deleted successfully',
    });
  } catch (error) {
    // Log error for monitoring
    return NextResponse.json(
      { error: 'Failed to delete review' },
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
      (sum: number, review) => sum + ((review.rating as number) || 0),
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
    // Log error for monitoring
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
      (sum: number, review) => sum + ((review.rating as number) || 0),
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
    // Log error for monitoring
  }
}
