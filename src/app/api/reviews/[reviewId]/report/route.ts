import {
  adminAuth as auth,
  adminFirestore as firestore,
} from '@/lib/firebase/admin';
import { NextRequest, NextResponse } from 'next/server';
import { apiLogger } from '@/lib/utils/logger';

// POST /api/reviews/[reviewId]/report - Report a review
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

    // Check if review exists
    const reviewDoc = await firestore.collection('reviews').doc(reviewId).get();
    if (!reviewDoc.exists) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 });
    }

    // Check if user already reported this review
    const existingReport = await firestore
      .collection('reviewReports')
      .where('reviewId', '==', reviewId)
      .where('reporterId', '==', userId)
      .get();

    if (!existingReport.empty) {
      return NextResponse.json(
        { error: 'You have already reported this review' },
        { status: 400 }
      );
    }

    // Create report record
    const reportData = {
      reviewId,
      reporterId: userId,
      reason: 'inappropriate', // Can be extended with specific reasons
      createdAt: Date.now(),
      status: 'pending', // pending, reviewed, resolved
    };

    await firestore.collection('reviewReports').add(reportData);

    // Update review to mark as reported
    await firestore.collection('reviews').doc(reviewId).update({
      isReported: true,
      updatedAt: Date.now(),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    apiLogger.error('Error reporting review:', error);
    return NextResponse.json(
      { error: 'Failed to report review' },
      { status: 500 }
    );
  }
}
