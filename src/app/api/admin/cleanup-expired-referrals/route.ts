import { adminFirestore } from '@/lib/firebase/admin';
import { withSecurity } from '@/lib/security/middleware';
import { antiFraudService } from '@/lib/services/antiFraudService';
import { gamificationService } from '@/lib/services/gamificationService';
import { logger } from '@/lib/utils/logger';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  return withSecurity(
    async (req: NextRequest, context: unknown) => {
      try {
        logger.info('Starting expired referrals cleanup process');

        // Cleanup expired referrals (7 days)
        const referralCleanup =
          await gamificationService.cleanupExpiredReferrals();

        // Cleanup old anti-fraud attempts (30 days)
        const fraudCleanup = await antiFraudService.cleanupOldAttempts(30);

        const totalDeleted = referralCleanup.deleted;
        const totalErrors = referralCleanup.errors;
        const fraudAttemptsCleaned = fraudCleanup;

        logger.info('Cleanup process completed', {
          expiredReferralsDeleted: totalDeleted,
          errors: totalErrors,
          fraudAttemptsCleaned,
        });

        return NextResponse.json({
          success: true,
          message: 'Cleanup process completed successfully',
          results: {
            expiredReferralsDeleted: totalDeleted,
            errors: totalErrors,
            fraudAttemptsCleaned,
            timestamp: new Date().toISOString(),
          },
        });
      } catch (error) {
        logger.error('Error during cleanup process:', error);
        return NextResponse.json(
          {
            success: false,
            error: 'Cleanup process failed',
            details: error instanceof Error ? error.message : 'Unknown error',
          },
          { status: 500 }
        );
      }
    },
    {
      methods: ['POST'],
      requireAuth: true,
      rateLimit: {
        windowMs: 60 * 60 * 1000, // 1 hour
        maxRequests: 5, // 5 cleanup requests per hour
      },
    }
  )(request, {});
}

// GET endpoint to check cleanup status
export async function GET(request: NextRequest) {
  return withSecurity(
    async (req: NextRequest, context: unknown) => {
      try {
        const now = Date.now();
        const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
        const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;

        // Count expired referrals
        const expiredReferralsQuery = await adminFirestore
          .collection('referrals')
          .where('expiresAt', '<', now)
          .where('status', '==', 'PENDING')
          .get();
        const expiredReferrals = expiredReferralsQuery.size;

        // Count old fraud attempts
        const oldFraudAttempts = await antiFraudService.getOldAttemptsCount(30);

        return NextResponse.json({
          success: true,
          status: {
            expiredReferrals,
            oldFraudAttempts,
            lastChecked: new Date().toISOString(),
            recommendations: {
              shouldCleanup: expiredReferrals > 0 || oldFraudAttempts > 0,
              expiredReferrals:
                expiredReferrals > 0
                  ? `${expiredReferrals} expired referrals need cleanup`
                  : 'No expired referrals',
              fraudAttempts:
                oldFraudAttempts > 0
                  ? `${oldFraudAttempts} old fraud attempts need cleanup`
                  : 'No old fraud attempts',
            },
          },
        });
      } catch (error) {
        logger.error('Error checking cleanup status:', error);
        return NextResponse.json(
          {
            success: false,
            error: 'Failed to check cleanup status',
            details: error instanceof Error ? error.message : 'Unknown error',
          },
          { status: 500 }
        );
      }
    },
    {
      methods: ['GET'],
      requireAuth: true,
      rateLimit: {
        windowMs: 15 * 60 * 1000, // 15 minutes
        maxRequests: 20, // 20 status checks per 15 minutes
      },
    }
  )(request, {});
}
