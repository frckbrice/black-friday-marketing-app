import { COMMERCE_CONFIG } from '@/lib/constants';
import { adminFirestore } from '@/lib/firebase/admin';
import { logger } from '@/lib/utils/logger';

export interface DiscountCoupon {
  id: string;
  userId: string;
  gameId: string;
  shopId: string;
  couponCode: string;
  discountAmount: number; // From config
  minimumPurchase: number; // From config
  isUsed: boolean;
  usedAt?: number;
  expiresAt: number; // 7 days from creation
  createdAt: number;
  shopName: string;
  gameTitle: string;
}

export interface CouponUsage {
  couponId: string;
  orderId: string;
  usedAt: number;
  discountApplied: number;
}

class DiscountCouponService {
  /**
   * Generate a discount coupon when user plays a game
   * Includes duplicate prevention - checks if coupon already exists for this game+user
   */
  async generateGameCoupon(
    userId: string,
    gameId: string,
    shopId: string,
    shopName: string,
    gameTitle: string,
    minimumPurchase: number = COMMERCE_CONFIG.coupon.minimumPurchase
  ): Promise<DiscountCoupon> {
    try {
      // Prevent duplicate coupon generation from the same payment/participation event
      // Check if a coupon was generated for this game+user in the last 5 minutes
      // This prevents duplicates from multiple payment callbacks or retries
      const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;
      const recentCouponQuery = await adminFirestore
        .collection('discountCoupons')
        .where('userId', '==', userId)
        .where('gameId', '==', gameId)
        .where('createdAt', '>', fiveMinutesAgo)
        .limit(1)
        .get();

      if (!recentCouponQuery.empty) {
        const existingCoupon = recentCouponQuery.docs[0];
        const couponData = existingCoupon.data();
        // Exclude 'id' from couponData if it exists, then add the document ID
        const { id: _, ...couponDataWithoutId } = couponData as any;
        logger.info(
          'Coupon recently generated for this game participation (duplicate prevented)',
          {
            userId,
            gameId,
            couponId: existingCoupon.id,
            couponCode: couponData.couponCode,
            createdAt: new Date(couponData.createdAt).toISOString(),
          }
        );
        return {
          ...couponDataWithoutId,
          id: existingCoupon.id,
        } as DiscountCoupon;
      }

      const couponCode = this.generateCouponCode();
      const expiresAt =
        Date.now() +
        COMMERCE_CONFIG.coupon.expirationDays * 24 * 60 * 60 * 1000;

      const coupon: Omit<DiscountCoupon, 'id'> = {
        userId,
        gameId,
        shopId,
        couponCode,
        discountAmount: COMMERCE_CONFIG.coupon.discountAmount,
        minimumPurchase,
        isUsed: false,
        expiresAt,
        createdAt: Date.now(),
        shopName,
        gameTitle,
      };

      const couponRef = await adminFirestore
        .collection('discountCoupons')
        .add(coupon);

      logger.info('Discount coupon generated successfully', {
        userId,
        gameId,
        shopId,
        couponCode,
        expiresAt: new Date(expiresAt).toISOString(),
      });

      return { id: couponRef.id, ...coupon };
    } catch (error) {
      logger.error('Error generating discount coupon:', error);
      throw error;
    }
  }

  /**
   * Get user's active coupons
   * @param userId - User ID
   * @param shopId - Optional shop ID to filter coupons by shop
   */
  async getUserActiveCoupons(
    userId: string,
    shopId?: string
  ): Promise<DiscountCoupon[]> {
    try {
      const now = Date.now();

      // Build query with shop filter if provided
      let query = adminFirestore
        .collection('discountCoupons')
        .where('userId', '==', userId)
        .where('isUsed', '==', false)
        .where('expiresAt', '>', now);

      // Add shop filter if shopId is provided
      if (shopId) {
        query = query.where('shopId', '==', shopId) as any;
      }

      // Order by expiration date
      const snapshot = await query.orderBy('expiresAt', 'asc').get();

      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })) as DiscountCoupon[];
    } catch (error) {
      logger.error('Error fetching user active coupons:', error);
      return [];
    }
  }

  /**
   * Use a discount coupon
   */
  async useCoupon(
    couponId: string,
    orderId: string,
    purchaseAmount: number
  ): Promise<{ success: boolean; discountApplied: number; error?: string }> {
    try {
      const couponRef = adminFirestore
        .collection('discountCoupons')
        .doc(couponId);
      const couponDoc = await couponRef.get();

      if (!couponDoc.exists) {
        return {
          success: false,
          discountApplied: 0,
          error: 'Coupon not found',
        };
      }

      const coupon = couponDoc.data() as DiscountCoupon;

      // Check if coupon is already used
      if (coupon.isUsed) {
        return {
          success: false,
          discountApplied: 0,
          error: 'Coupon already used',
        };
      }

      // Check if coupon is expired
      if (Date.now() > coupon.expiresAt) {
        return { success: false, discountApplied: 0, error: 'Coupon expired' };
      }

      // Check minimum purchase requirement
      if (purchaseAmount < coupon.minimumPurchase) {
        return {
          success: false,
          discountApplied: 0,
          error: `Minimum purchase of ${coupon.minimumPurchase} FCFA required`,
        };
      }

      // Apply the discount
      const discountApplied = Math.min(coupon.discountAmount, purchaseAmount);

      // Mark coupon as used
      await couponRef.update({
        isUsed: true,
        usedAt: Date.now(),
      });

      // Record coupon usage
      await adminFirestore.collection('couponUsages').add({
        couponId,
        orderId,
        usedAt: Date.now(),
        discountApplied,
      });

      logger.info('Coupon used successfully', {
        couponId,
        orderId,
        discountApplied,
        userId: coupon.userId,
      });

      return { success: true, discountApplied };
    } catch (error) {
      logger.error('Error using coupon:', error);
      return {
        success: false,
        discountApplied: 0,
        error: 'Internal server error',
      };
    }
  }

  /**
   * Clean up expired coupons (should be run periodically)
   */
  async cleanupExpiredCoupons(): Promise<number> {
    try {
      const now = Date.now();
      const expiredCoupons = await adminFirestore
        .collection('discountCoupons')
        .where('isUsed', '==', false)
        .where('expiresAt', '<=', now)
        .get();

      const batch = adminFirestore.batch();
      expiredCoupons.docs.forEach(doc => {
        batch.update(doc.ref, { isUsed: true, usedAt: now });
      });

      await batch.commit();

      logger.info('Expired coupons cleaned up', { count: expiredCoupons.size });
      return expiredCoupons.size;
    } catch (error) {
      logger.error('Error cleaning up expired coupons:', error);
      return 0;
    }
  }

  /**
   * Get coupon statistics for a user
   */
  async getUserCouponStats(userId: string): Promise<{
    totalGenerated: number;
    totalUsed: number;
    totalExpired: number;
    activeCoupons: number;
    totalSavings: number;
  }> {
    try {
      const [generated, used, expired, active] = await Promise.all([
        adminFirestore
          .collection('discountCoupons')
          .where('userId', '==', userId)
          .get(),
        adminFirestore
          .collection('discountCoupons')
          .where('userId', '==', userId)
          .where('isUsed', '==', true)
          .get(),
        adminFirestore
          .collection('discountCoupons')
          .where('userId', '==', userId)
          .where('isUsed', '==', true)
          .where('usedAt', '>', 0)
          .get(),
        adminFirestore
          .collection('discountCoupons')
          .where('userId', '==', userId)
          .where('isUsed', '==', false)
          .where('expiresAt', '>', Date.now())
          .get(),
      ]);

      const totalSavings = used.docs.reduce((sum, doc) => {
        const data = doc.data();
        return sum + (data.discountAmount || 0);
      }, 0);

      return {
        totalGenerated: generated.size,
        totalUsed: used.size,
        totalExpired: expired.size,
        activeCoupons: active.size,
        totalSavings,
      };
    } catch (error) {
      logger.error('Error getting user coupon stats:', error);
      return {
        totalGenerated: 0,
        totalUsed: 0,
        totalExpired: 0,
        activeCoupons: 0,
        totalSavings: 0,
      };
    }
  }

  /**
   * Generate a unique coupon code
   */
  private generateCouponCode(): string {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 8);
    return `GAME${timestamp}${random}`.toUpperCase();
  }
}

export const discountCouponService = new DiscountCouponService();
