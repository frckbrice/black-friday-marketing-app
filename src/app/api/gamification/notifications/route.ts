import { gamificationService } from '@/lib/services/gamificationService';
import { apiLogger } from '@/lib/utils/api-logger';
import { requireAuth } from '@/lib/utils/auth-helpers';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '20');
    const cursor = searchParams.get('cursor') || undefined; // Cursor-based pagination

    // Use cursor-based pagination (much faster than offset for large datasets)
    const result = await gamificationService.getUserNotifications(
      user.id,
      limit,
      cursor
    );

    return NextResponse.json({
      success: true,
      notifications: result.notifications,
      hasMore: result.hasMore,
      nextCursor: result.nextCursor,
    });
  } catch (error) {
    apiLogger.error('Error fetching gamification notifications:', error);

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

export async function PATCH(request: NextRequest) {
  try {
    await requireAuth(request);
    const body = await request.json();
    const { notificationId, notificationIds } = body;

    // Support both single and bulk mark-as-read
    if (notificationIds && Array.isArray(notificationIds)) {
      // Bulk mark as read
      const result =
        await gamificationService.markNotificationsAsRead(notificationIds);

      return NextResponse.json({
        success: true,
        message: `Marked ${result.success} notifications as read`,
        successCount: result.success,
        failedCount: result.failed,
      });
    }

    // Single mark as read
    if (!notificationId) {
      return NextResponse.json(
        { error: 'Notification ID or IDs are required' },
        { status: 400 }
      );
    }

    const success =
      await gamificationService.markNotificationAsRead(notificationId);

    if (success) {
      return NextResponse.json({
        success: true,
        message: 'Notification marked as read',
      });
    } else {
      return NextResponse.json(
        { error: 'Failed to mark notification as read' },
        { status: 500 }
      );
    }
  } catch (error) {
    apiLogger.error('Error updating notification:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
