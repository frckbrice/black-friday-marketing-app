# Background Jobs Setup Guide

This guide explains how to set up and use the background job system for gamification performance optimization.

## Overview

The background job system uses:
- **BullMQ**: Job queue management
- **Node.js Worker Threads**: CPU-intensive task processing
- **Web Workers**: Client-side heavy list operations

## Installation

### 1. Install Dependencies

```bash
npm install bullmq ioredis
# or
yarn add bullmq ioredis
```

### 2. Redis Setup (Recommended for Production)

For production VPS deployment, install Redis:

```bash
# Ubuntu/Debian
sudo apt-get update
sudo apt-get install redis-server

# Start Redis
sudo systemctl start redis-server
sudo systemctl enable redis-server
```

**Note**: For small scale (< 1000 users), BullMQ can work with an in-memory queue (no Redis required). The system will automatically fall back to in-memory if Redis is not available.

### 3. Environment Variables

Add to your `.env` file (optional - defaults work for in-memory):

```env
# Redis Configuration (optional)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=  # Optional
```

## Usage

### Starting Background Workers

Workers are automatically initialized when the Next.js server starts. For VPS deployment, ensure workers are running:

```bash
# Workers start automatically with Next.js
npm run start
```

### Manual Job Triggering

#### Via API (Admin Only)

```bash
# Trigger points cleanup
curl -X POST http://localhost:3000/api/admin/cleanup-expired-points \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"useBackground": true, "batchSize": 500}'

# Check queue status
curl http://localhost:3000/api/admin/background-jobs \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"

# Trigger badge check
curl -X POST http://localhost:3000/api/admin/background-jobs \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "jobType": "badge-check",
    "jobData": {
      "checkAll": true,
      "batchSize": 100
    }
  }'
```

#### Programmatically

```typescript
import { addJob, QUEUE_NAMES } from '@/lib/jobs/queue';

// Queue a points cleanup job
await addJob(QUEUE_NAMES.POINTS_CLEANUP, {
  batchSize: 500,
});

// Queue a badge check job
await addJob(QUEUE_NAMES.BADGE_CHECK, {
  userIds: ['user1', 'user2'],
  batchSize: 50,
});
```

## Scheduled Jobs

For scheduled jobs (cron), install `node-cron`:

```bash
npm install node-cron
npm install --save-dev @types/node-cron
```

Then update `src/lib/jobs/scheduler.ts` to use actual cron scheduling:

```typescript
import * as cron from 'node-cron';

// Daily points cleanup at 2 AM
cron.schedule('0 2 * * *', async () => {
  await addJob(QUEUE_NAMES.POINTS_CLEANUP, { batchSize: 500 });
});

// Monthly badge check on 1st at 3 AM
cron.schedule('0 3 1 * *', async () => {
  await addJob(QUEUE_NAMES.BADGE_CHECK, { checkAll: true });
});
```

Initialize schedulers in your Next.js startup (e.g., in `src/app/api/health/route.ts` or a startup script):

```typescript
import { initializeSchedulers } from '@/lib/jobs/scheduler';

// Initialize on server start
if (process.env.NODE_ENV === 'production') {
  initializeSchedulers();
}
```

## Worker Threads

Worker threads are automatically managed by the worker pool. They handle:

- **Points Expiration Cleanup**: CPU-intensive calculation and batch updates
- **Badge Checking**: Batch processing of user badge eligibility

The worker pool size is automatically set based on CPU cores (max 4 workers).

## Web Workers (Client-Side)

Web Workers are used for heavy client-side list operations:

```typescript
import { GamificationListWorker } from '@/lib/utils/web-worker';

const worker = new GamificationListWorker();

// Sort notifications (for lists > 100 items)
const sorted = await worker.sortNotifications(notifications, 'createdAt', 'desc');

// Filter notifications (for lists > 100 items)
const filtered = await worker.filterNotifications(notifications, {
  type: 'POINTS_EARNED',
  isRead: false,
});

// Calculate stats (for lists > 500 items)
const stats = await worker.calculateStats(transactions);
```

**Note**: Web Workers automatically fall back to main thread for small lists (< 100 items).

## Monitoring

### Queue Status

Check queue status via API:

```bash
GET /api/admin/background-jobs?queue=points-cleanup
```

Returns:
```json
{
  "success": true,
  "queue": "points-cleanup",
  "status": {
    "waiting": 0,
    "active": 1,
    "completed": 150,
    "failed": 2,
    "total": 153
  }
}
```

### Worker Pool Status

Check worker pool status programmatically:

```typescript
import { workerPool } from '@/lib/jobs/worker-pool';

const status = workerPool.getStatus();
console.log(status);
// {
//   "src/lib/jobs/workers/points-cleanup-worker.ts": {
//     "total": 2,
//     "available": 1
//   }
// }
```

## Performance Benefits

### Before Optimization
- **Points Cleanup**: ~5-10 seconds for 1000 users (blocking)
- **Badge Checking**: ~2-3 seconds per user (blocking)
- **Notification Pagination**: Degrades with offset (O(n))
- **Monthly Referral Count**: COUNT query on every check (~300ms)

### After Optimization
- **Points Cleanup**: Background job, non-blocking (< 100ms to queue)
- **Badge Checking**: Background job, batch processing
- **Notification Pagination**: Cursor-based, consistent ~100ms
- **Monthly Referral Count**: Atomic counter, ~10ms

## Troubleshooting

### Redis Connection Issues

If Redis is not available, BullMQ will use an in-memory queue (fine for development/small scale).

### Worker Thread Errors

Check server logs for worker thread errors. Workers automatically retry failed jobs with exponential backoff.

### Queue Backlog

If queue backlog grows:
1. Increase worker concurrency (in `src/lib/jobs/workers.ts`)
2. Increase worker pool size (in `src/lib/jobs/worker-pool.ts`)
3. Consider scaling horizontally (multiple VPS instances)

## Production Recommendations

1. **Use Redis**: For production, use Redis for job persistence
2. **Monitor Queues**: Set up alerts for queue depth > 1000
3. **Worker Health**: Monitor worker thread pool status
4. **Scheduled Jobs**: Use proper cron scheduling for daily/monthly tasks
5. **Error Handling**: Monitor failed jobs and set up alerts

## File Structure

```
src/lib/jobs/
├── queue.ts                    # BullMQ queue setup
├── worker-pool.ts              # Worker thread pool manager
├── workers.ts                  # BullMQ workers
├── scheduler.ts                # Job schedulers (cron)
├── processors/
│   ├── points-cleanup-processor.ts
│   └── badge-check-processor.ts
└── workers/
    ├── points-cleanup-worker.ts  # Worker thread for points cleanup
    └── badge-check-worker.ts     # Worker thread for badge checking

public/workers/
└── gamification-list-worker.js  # Web Worker for client-side

src/lib/utils/
└── web-worker.ts                # Web Worker utility class
```

## Next Steps

1. Install BullMQ and Redis (optional)
2. Deploy Firestore indexes: `firebase deploy --only firestore:indexes`
3. Test background jobs via API
4. Set up cron scheduling for production
5. Monitor queue health

