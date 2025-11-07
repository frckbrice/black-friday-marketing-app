import {
  adminAuth as auth,
  adminFirestore as firestore,
} from '@/lib/firebase/admin';
import { Review } from '@/types';
import { NextRequest, NextResponse } from 'next/server';
import { apiLogger } from '@/lib/utils/api-logger';

// GET /api/admin/reviews - Get all reviews for moderation
export async function GET(request: NextRequest) {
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

    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get('status') || 'PENDING'; // PENDING, APPROVED, REJECTED
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    // Build query
    let query: FirebaseFirestore.Query = firestore.collection('reviews');

    if (status !== 'ALL') {
      query = query.where('moderationStatus', '==', status);
    }

    // Sort by creation date (newest first)
    query = query.orderBy('createdAt', 'desc');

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

    // Get total count for pagination
    const totalSnapshot = await firestore
      .collection('reviews')
      .where('moderationStatus', '==', status)
      .get();

    const total = totalSnapshot.size;
    const hasMore = page * limit < total;

    return NextResponse.json({
      data: reviews,
      pagination: {
        page,
        limit,
        total,
        hasMore,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    apiLogger.error('Error fetching reviews for moderation:', error);
    return NextResponse.json(
      { error: 'Failed to fetch reviews' },
      { status: 500 }
    );
  }
}
