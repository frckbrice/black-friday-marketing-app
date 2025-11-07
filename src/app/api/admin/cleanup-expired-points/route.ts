import { addJob, QUEUE_NAMES } from '@/lib/jobs/queue';
import { gamificationService } from '@/lib/services/gamificationService';
import { requireAuth } from '@/lib/utils/auth-helpers';
import { apiLogger } from '@/lib/utils/api-logger';
import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/admin/cleanup-expired-points
 * Cleanup expired loyalty points (admin only)
 * Now uses background job queue for better performance
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    // Only admins can run cleanup
    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Forbidden - Admin access required' },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { useBackground = true, batchSize = 500 } = body;

    // Use background job for better performance (recommended)
    if (useBackground) {
      const job = await addJob(
        QUEUE_NAMES.POINTS_CLEANUP,
        {
          batchSize,
        },
        {
          priority: 1, // High priority
        }
      );

      return NextResponse.json({
        success: true,
        message: 'Points cleanup job queued',
        jobId: job.id,
        note: 'Cleanup is processing in background. Check job status via /api/admin/background-jobs',
      });
    }

    // Fallback: synchronous processing (for small datasets)
    const result = await gamificationService.cleanupExpiredPoints();

    return NextResponse.json({
      success: true,
      message: `Cleanup completed: ${result.expired} points expired, ${result.errors} errors`,
      ...result,
    });
  } catch (error) {
    apiLogger.error('Error cleaning up expired points:', error);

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
