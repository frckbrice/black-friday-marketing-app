import {
  adminAuth as auth,
  adminFirestore as firestore,
} from '@/lib/firebase/admin';
import { NextRequest, NextResponse } from 'next/server';
import { apiLogger } from '@/lib/utils/logger';

// POST /api/reviews/[reviewId]/helpful - Mark review as helpful
export async function POST(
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
    const { helpful } = body; // true for helpful, false for not helpful

    // Check if review exists
    const reviewDoc = await firestore.collection('reviews').doc(reviewId).get();
    if (!reviewDoc.exists) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 });
    }

    // Check if user already marked this review
    const helpfulDoc = await firestore
      .collection('reviewHelpful')
      .where('reviewId', '==', reviewId)
      .where('userId', '==', userId)
      .get();

    const batch = firestore.batch();

    if (!helpfulDoc.empty) {
      // Update existing record
      const existingDoc = helpfulDoc.docs[0];
      const existingData = existingDoc.data();

      if (existingData.helpful === helpful) {
        // Remove the vote if clicking the same button
        batch.delete(existingDoc.ref);

        // Update review count
        const reviewData = reviewDoc.data();
        const currentCount = reviewData?.helpfulCount || 0;
        const newCount = Math.max(0, helpful ? currentCount - 1 : currentCount);

        batch.update(reviewDoc.ref, {
          helpfulCount: newCount,
          updatedAt: Date.now(),
        });
      } else {
        // Change the vote
        batch.update(existingDoc.ref, {
          helpful,
          updatedAt: Date.now(),
        });

        // Update review count (no change in total, just switching)
      }
    } else {
      // Create new record
      const helpfulRef = firestore.collection('reviewHelpful').doc();
      batch.set(helpfulRef, {
        reviewId,
        userId,
        helpful,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });

      // Update review count
      const reviewData = reviewDoc.data();
      const currentCount = reviewData?.helpfulCount || 0;
      const newCount = helpful ? currentCount + 1 : currentCount;

      batch.update(reviewDoc.ref, {
        helpfulCount: newCount,
        updatedAt: Date.now(),
      });
    }

    await batch.commit();

    return NextResponse.json({ success: true });
  } catch (error) {
    apiLogger.error('Error marking review as helpful:', error);
    return NextResponse.json(
      { error: 'Failed to update review' },
      { status: 500 }
    );
  }
}
