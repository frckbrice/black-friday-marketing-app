import { withSecurity } from '@/lib/security/middleware';
import { gamificationService } from '@/lib/services/gamificationService';
import { apiLogger } from '@/lib/utils/api-logger';
import { requireAuth } from '@/lib/utils/auth-helpers';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  return withSecurity(
    async (req: NextRequest, context: unknown) => {
      try {
        const user = await requireAuth(req);

        const referralProfile =
          await gamificationService.getUserReferralProfile(user.id);

        // Get monthly referral stats for limit warnings
        const monthlyStats = await gamificationService.getMonthlyReferralStats(
          user.id
        );

        return NextResponse.json({
          success: true,
          profile: referralProfile,
          monthlyStats,
        });
      } catch (error) {
        apiLogger.error('Error fetching referral profile:', error);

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
    },
    {
      methods: ['GET'],
      requireAuth: true,
      rateLimit: {
        windowMs: 15 * 60 * 1000, // 15 minutes
        maxRequests: 30, // 30 requests per window
      },
    }
  )(request, {});
}

export async function POST(request: NextRequest) {
  return withSecurity(
    async (req: NextRequest, context: unknown) => {
      try {
        const user = await requireAuth(req);
        const body = await req.json();
        const { action, referralCode } = body;

        if (action === 'generate_code') {
          const code = await gamificationService.generateReferralCode(user.id);
          return NextResponse.json({
            success: true,
            referralCode: code,
          });
        }

        if (action === 'apply_referral') {
          if (!referralCode) {
            return NextResponse.json(
              { error: 'Referral code is required' },
              { status: 400 }
            );
          }

          // Extract IP and User-Agent for anti-fraud validation
          const ipAddress =
            req.headers.get('x-forwarded-for') ||
            req.headers.get('x-real-ip') ||
            'unknown';
          const userAgent = req.headers.get('user-agent') || 'unknown';

          const result = await gamificationService.processReferral(
            referralCode,
            user.id,
            ipAddress,
            userAgent
          );

          if (result.success) {
            return NextResponse.json({
              success: true,
              message: 'Referral applied successfully',
            });
          } else {
            // Return specific error message from the service
            const errorMessage =
              result.error || 'Invalid or expired referral code';

            // Return 400 for validation errors, 403 for limit/security errors
            const statusCode =
              errorMessage.includes('limit') ||
              errorMessage.includes('blocked') ||
              errorMessage.includes('security')
                ? 403
                : 400;

            return NextResponse.json(
              { error: errorMessage },
              { status: statusCode }
            );
          }
        }

        if (action === 'update_progress') {
          await gamificationService.updateReferralProgress(user.id);
          return NextResponse.json({
            success: true,
            message: 'Referral progress updated',
          });
        }

        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
      } catch (error) {
        apiLogger.error('Error in referrals POST:', error);

        if (
          error instanceof Error &&
          error.message.includes('Daily referral code limit reached')
        ) {
          return NextResponse.json({ error: error.message }, { status: 429 });
        }

        return NextResponse.json(
          { error: 'Internal server error' },
          { status: 500 }
        );
      }
    },
    {
      methods: ['POST'],
      requireAuth: true,
      validateBody: true,
      rateLimit: {
        windowMs: 15 * 60 * 1000, // 15 minutes
        maxRequests: 10, // 10 requests per window (more restrictive for POST)
      },
    }
  )(request, {});
}
