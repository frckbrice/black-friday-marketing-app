import {
  adminAuth as auth,
  adminFirestore as firestore,
} from '@/lib/firebase/admin';
import { NextRequest, NextResponse } from 'next/server';
import { apiLogger } from '@/lib/utils/logger';

// GET /api/reviews/user - Get current user's review for a shop or product
export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await auth.verifyIdToken(token);
    const userId = decodedToken.uid;

    const searchParams = request.nextUrl.searchParams;
    const shopId = searchParams.get('shopId');
    const productId = searchParams.get('productId');

    if (!shopId && !productId) {
      return NextResponse.json(
        { error: 'Shop ID or Product ID is required' },
        { status: 400 }
      );
    }

    // Find user's review
    let query = firestore.collection('reviews').where('userId', '==', userId);

    if (shopId) {
      query = query.where('shopId', '==', shopId).where('type', '==', 'SHOP');
    } else if (productId) {
      query = query
        .where('productId', '==', productId)
        .where('type', '==', 'PRODUCT');
    }

    const snapshot = await query.limit(1).get();

    if (snapshot.empty) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 });
    }

    const reviewDoc = snapshot.docs[0];
    const reviewData = reviewDoc.data();

    // Get replies for the review
    const repliesSnapshot = await firestore
      .collection('reviewReplies')
      .where('reviewId', '==', reviewDoc.id)
      .orderBy('createdAt', 'asc')
      .get();

    const replies = repliesSnapshot.docs.map(replyDoc => ({
      id: replyDoc.id,
      ...replyDoc.data(),
    }));

    return NextResponse.json({
      id: reviewDoc.id,
      ...reviewData,
      replies,
    });
  } catch (error) {
    apiLogger.error('Error fetching user review:', error);
    return NextResponse.json(
      { error: 'Failed to fetch user review' },
      { status: 500 }
    );
  }
}
