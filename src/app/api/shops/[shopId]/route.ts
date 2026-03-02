import { firestoreService } from '@/lib/firebase/client-services';
import { db } from '@/lib/firebase/config';
import { deleteDoc, doc } from 'firebase/firestore';
import { NextRequest, NextResponse } from 'next/server';
import { apiLogger } from '@/lib/utils/logger';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ shopId: string }> }
) {
  try {
    const { shopId } = await params;

    if (!shopId) {
      return NextResponse.json(
        {
          success: false,
          error: 'Shop ID is required',
          message: 'Please provide a valid shop ID',
        },
        { status: 400 }
      );
    }

    // Fetch shop from Firebase
    const shop = await firestoreService.getShop(shopId);

    if (!shop) {
      return NextResponse.json(
        {
          success: false,
          error: 'Shop not found',
          message: 'The requested shop does not exist',
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: shop,
    });
  } catch (error) {
    apiLogger.error('Error fetching shop:', error);

    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch shop',
        message: 'Unable to retrieve shop data',
      },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ shopId: string }> }
) {
  try {
    const { shopId } = await params;
    const body = await request.json();

    if (!shopId) {
      return NextResponse.json(
        {
          success: false,
          error: 'Shop ID is required',
          message: 'Please provide a valid shop ID',
        },
        { status: 400 }
      );
    }

    // Update shop in Firebase
    await firestoreService.updateShop(shopId, body);

    return NextResponse.json({
      success: true,
      data: { id: shopId, ...body },
      message: 'Shop updated successfully',
    });
  } catch (error) {
    apiLogger.error('Error updating shop:', error);

    return NextResponse.json(
      {
        success: false,
        error: 'Failed to update shop',
        message: 'Unable to update shop',
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ shopId: string }> }
) {
  try {
    const { shopId } = await params;

    if (!shopId) {
      return NextResponse.json(
        {
          success: false,
          error: 'Shop ID is required',
          message: 'Please provide a valid shop ID',
        },
        { status: 400 }
      );
    }

    // Delete shop from Firebase
    await deleteDoc(doc(db, 'shops', shopId));

    return NextResponse.json({
      success: true,
      message: 'Shop deleted successfully',
    });
  } catch (error) {
    apiLogger.error('Error deleting shop:', error);

    return NextResponse.json(
      {
        success: false,
        error: 'Failed to delete shop',
        message: 'Unable to delete shop',
      },
      { status: 500 }
    );
  }
}
