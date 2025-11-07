/**
 * Admin API: Background Job Management
 * Endpoints to trigger and monitor background jobs
 */

import { withSecurity } from '@/lib/security/middleware';
import { addJob, getQueueStatus, QUEUE_NAMES } from '@/lib/jobs/queue';
import { apiLogger } from '@/lib/utils/api-logger';
import { requireAuth } from '@/lib/utils/auth-helpers';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  return withSecurity(
    async (req: NextRequest, context: unknown) => {
      try {
        const user = await requireAuth(req);

        // Only admins can trigger background jobs
        if (user.role !== 'ADMIN') {
          return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        const body = await req.json();
        const { jobType, jobData, options } = body;

        if (!jobType || !Object.values(QUEUE_NAMES).includes(jobType)) {
          return NextResponse.json(
            { error: 'Invalid job type' },
            { status: 400 }
          );
        }

        const job = await addJob(jobType, jobData || {}, options);

        return NextResponse.json({
          success: true,
          jobId: job.id,
          message: `Job ${job.id} queued successfully`,
        });
      } catch (error) {
        apiLogger.error('Error queuing background job:', error);
        return NextResponse.json(
          { error: 'Internal server error' },
          { status: 500 }
        );
      }
    },
    {
      methods: ['POST'],
      requireAuth: true,
      rateLimit: {
        windowMs: 60 * 1000, // 1 minute
        maxRequests: 10, // 10 requests per minute
      },
    }
  )(request, {});
}

export async function GET(request: NextRequest) {
  return withSecurity(
    async (req: NextRequest, context: unknown) => {
      try {
        const user = await requireAuth(req);

        // Only admins can view queue status
        if (user.role !== 'ADMIN') {
          return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        const { searchParams } = new URL(req.url);
        const queueName = searchParams.get('queue');

        // Type guard to ensure queueName is a valid queue name
        type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];
        const validQueueNames = Object.values(
          QUEUE_NAMES
        ) as readonly QueueName[];
        if (queueName && validQueueNames.includes(queueName as QueueName)) {
          // Get specific queue status (type-safe after validation)
          const status = await getQueueStatus(queueName as QueueName);
          return NextResponse.json({
            success: true,
            queue: queueName,
            status,
          });
        }

        // Get all queue statuses
        const allStatuses: Record<string, any> = {};
        for (const queueName of Object.values(QUEUE_NAMES)) {
          allStatuses[queueName] = await getQueueStatus(queueName);
        }

        return NextResponse.json({
          success: true,
          queues: allStatuses,
        });
      } catch (error) {
        apiLogger.error('Error fetching queue status:', error);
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
        maxRequests: 30,
      },
    }
  )(request, {});
}
