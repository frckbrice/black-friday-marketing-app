import {
  adminAuth as auth,
  adminFirestore as firestore,
} from '@/lib/firebase/admin';
import { NextRequest, NextResponse } from 'next/server';
import { apiLogger } from '@/lib/utils/logger';

// GET /api/reviews/[reviewId]/replies - Get replies for a review
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ reviewId: string }> }
) {
  try {
    const { reviewId } = await params;

    const repliesSnapshot = await firestore
      .collection('reviewReplies')
      .where('reviewId', '==', reviewId)
      .where('moderationStatus', '==', 'APPROVED')
      .orderBy('createdAt', 'asc')
      .get();

    const replies = repliesSnapshot.docs.map(
      (doc: FirebaseFirestore.QueryDocumentSnapshot) => ({
        id: doc.id,
        ...doc.data(),
      })
    );

    return NextResponse.json({ data: replies });
  } catch (error) {
    apiLogger.error('Error fetching review replies:', error);
    return NextResponse.json(
      { error: 'Failed to fetch replies' },
      { status: 500 }
    );
  }
}

// POST /api/reviews/[reviewId]/replies - Create a reply to a review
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
    const { comment } = body;

    // Validation
    if (!comment || comment.trim().length < 5) {
      return NextResponse.json(
        { error: 'Reply must be at least 5 characters' },
        { status: 400 }
      );
    }

    // Check if review exists
    const reviewDoc = await firestore.collection('reviews').doc(reviewId).get();
    if (!reviewDoc.exists) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 });
    }

    // Get user info
    const userDoc = await firestore.collection('users').doc(userId).get();
    const userData = userDoc.data();

    if (!userData) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Check if user is shop owner (for the review's shop)
    const reviewData = reviewDoc.data();
    let isShopOwner = false;

    if (reviewData?.shopId) {
      const shopDoc = await firestore
        .collection('shops')
        .doc(reviewData.shopId)
        .get();
      const shopData = shopDoc.data();
      isShopOwner =
        shopData?.ownerId === userId || shopData?.vendorId === userId;
    }

    const replyData = {
      reviewId,
      userId,
      userName: userData.name || userData.email?.split('@')[0] || 'Anonymous',
      userAvatar:
        userData.photoURL ||
        `https://api.dicebear.com/6.x/initials/svg?seed=${userData.name || 'User'}`,
      comment: comment.trim(),
      isShopOwner,
      isVerified: userData.isVerified || false,
      moderationStatus: 'PENDING', // All replies need admin approval
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const docRef = await firestore.collection('reviewReplies').add(replyData);

    return NextResponse.json(
      {
        success: true,
        reply: {
          id: docRef.id,
          ...replyData,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    apiLogger.error('Error creating review reply:', error);
    return NextResponse.json(
      { error: 'Failed to create reply' },
      { status: 500 }
    );
  }
}
