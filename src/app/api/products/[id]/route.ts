import { db } from '@/lib/firebase/config';
import { doc, getDoc } from 'firebase/firestore';
import { NextRequest, NextResponse } from 'next/server';
import { apiLogger } from '@/lib/utils/logger';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: productId } = await params;

    if (!productId) {
      return NextResponse.json(
        { success: false, error: 'Product ID is required' },
        { status: 400 }
      );
    }

    // Fetch product directly from Firebase
    const productDoc = await getDoc(doc(db, 'products', productId));

    if (!productDoc.exists()) {
      return NextResponse.json(
        { success: false, error: 'Product not found' },
        { status: 404 }
      );
    }

    const productData = {
      id: productDoc.id,
      ...productDoc.data(),
    };

    return NextResponse.json(productData);
  } catch (error) {
    apiLogger.error('Error fetching product:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
