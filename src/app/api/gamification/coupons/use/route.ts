import { discountCouponService } from '@/lib/services/discountCouponService';
import { requireAuth } from '@/lib/utils/auth-helpers';
import { apiLogger } from '@/lib/utils/logger';
import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/gamification/coupons/use
 * Use a discount coupon
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const { couponId, orderId, purchaseAmount } = await request.json();

    if (!couponId || !orderId || !purchaseAmount) {
      return NextResponse.json(
        { error: 'Missing required fields: couponId, orderId, purchaseAmount' },
        { status: 400 }
      );
    }

    if (typeof purchaseAmount !== 'number' || purchaseAmount <= 0) {
      return NextResponse.json(
        { error: 'Purchase amount must be a positive number' },
        { status: 400 }
      );
    }

    const result = await discountCouponService.useCoupon(
      couponId,
      orderId,
      purchaseAmount
    );

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: 'Coupon used successfully',
        discountApplied: result.discountApplied,
        finalAmount: purchaseAmount - result.discountApplied,
      });
    } else {
      return NextResponse.json(
        {
          error: result.error || 'Failed to use coupon',
          success: false,
        },
        { status: 400 }
      );
    }
  } catch (error) {
    apiLogger.error('Error using coupon:', error);

    if (
      error instanceof Error &&
      error.message.includes('Authentication required')
    ) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
