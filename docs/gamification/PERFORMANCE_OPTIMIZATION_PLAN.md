# Gamification Performance Optimization Implementation Plan

## Infrastructure
- **Hosting**: VPS with 4GB+ RAM, 40GB+ storage
- **Database**: Firebase Firestore
- **Runtime**: Node.js (Next.js API routes)

## Implementation Priority

### Phase 1: Quick Wins (Immediate - 1-2 hours) ✅ IN PROGRESS

#### 1.1 Firestore Indexes ✅ DONE
- Added composite indexes for:
  - `gamificationNotifications` (userId + createdAt, userId + isRead + createdAt)
  - `referrals` (referrerId + createdAt)
  - `loyaltyPointTransactions` (userId + expiresAt, userId + createdAt)

**Status**: Indexes added to `firestore.indexes.json`
**Next Step**: Deploy with `firebase deploy --only firestore:indexes`

#### 1.2 Cursor-Based Pagination for Notifications
- Replace offset pagination with cursor-based (startAfter)
- Reduces query time as offset increases
- **Impact**: High - Notifications are frequently accessed

#### 1.3 Monthly Referral Counter
- Replace COUNT query with atomic counter doc
- Update counter on referral creation
- **Impact**: High - Eliminates expensive query on every referral check

#### 1.4 Bulk Mark-as-Read Endpoint
- Single endpoint to mark multiple notifications as read
- Batch update in Firestore
- **Impact**: Medium - Reduces N individual writes

### Phase 2: Background Jobs (Next 2-3 days)

#### 2.1 Background Job System (BullMQ)
- Install BullMQ for job queue management
- Redis for job storage (can use in-memory for small scale)
- Job types:
  - Points expiration cleanup
  - Badge awarding (batch)
  - Anti-fraud analytics
  - Monthly summary precomputation

#### 2.2 Worker Threads for CPU-Intensive Tasks
- Node.js worker threads for:
  - Points expiration calculation
  - Badge checking (batch processing)
  - Analytics aggregation
- Use Piscina for worker pool management

### Phase 3: Client-Side Optimizations (Optional)

#### 3.1 Web Workers
- Heavy list operations (sorting, filtering)
- Only if profiling shows >16ms main thread blocking

---

## Implementation Details

### Monthly Referral Counter Structure

```typescript
// Collection: monthlyReferralCounters
{
  id: `${userId}_${year}_${month}`, // e.g., "user123_2025_1"
  userId: string,
  year: number,
  month: number, // 0-11
  count: number, // Atomic counter
  updatedAt: number
}
```

### Cursor-Based Pagination

```typescript
// API: GET /api/gamification/notifications?limit=20&cursor=<lastDocId>
// Returns: { notifications, nextCursor, hasMore }
```

### Background Job Structure

```typescript
// Jobs directory structure
jobs/
  ├── points-cleanup.ts      // Daily points expiration
  ├── badge-check.ts         // Batch badge checking
  ├── referral-analytics.ts  // Monthly referral stats
  └── worker-pool.ts         // Worker thread pool
```

---

## Performance Targets

- **Notification Pagination**: <100ms for any page (currently degrades with offset)
- **Referral Processing**: <200ms (currently ~300-500ms with COUNT query)
- **Points Expiration**: <5s for 1000 users (currently blocks on large datasets)
- **Badge Checking**: Background only, no user-facing delays

---

## Monitoring

- Track query execution times
- Monitor background job queue depth
- Alert on worker thread pool exhaustion
- Log slow operations (>500ms)

---

**Last Updated**: 2025-01-11
**Status**: Phase 1 in progress

