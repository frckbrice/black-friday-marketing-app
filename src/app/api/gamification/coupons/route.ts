import { discountCouponService } from '@/lib/services/discountCouponService';
import { requireAuth } from '@/lib/utils/auth-helpers';
import { apiLogger } from '@/lib/utils/logger';
import { NextRequest, NextResponse } from 'next/server';

/**
 * GET /api/gamification/coupons
 * Get user's active discount coupons
 * Query params:
 *   - shopId (optional): Filter coupons by shop ID
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const { searchParams } = new URL(request.url);
    const shopId = searchParams.get('shopId') || undefined;

    const coupons = await discountCouponService.getUserActiveCoupons(
      user.id,
      shopId
    );

    return NextResponse.json({
      success: true,
      coupons,
      count: coupons.length,
    });
  } catch (error) {
    apiLogger.error('Error fetching user coupons:', error);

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

/**
 * POST /api/gamification/coupons
 * Get coupon statistics for user
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const { action } = await request.json();

    if (action === 'stats') {
      const stats = await discountCouponService.getUserCouponStats(user.id);
      return NextResponse.json({
        success: true,
        stats,
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    apiLogger.error('Error getting coupon stats:', error);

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
