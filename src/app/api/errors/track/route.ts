import { apiLogger } from '@/lib/utils/api-logger';
import { NextRequest, NextResponse } from 'next/server';

interface ErrorTrackingRequest {
  errorId: string;
  message: string;
  stack?: string;
  context: {
    userId?: string;
    sessionId?: string;
    userAgent?: string;
    url?: string;
    timestamp: number;
    environment: string;
    buildVersion?: string;
    component?: string;
    action?: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
  };
}

export async function POST(request: NextRequest) {
  try {
    const errorData: ErrorTrackingRequest = await request.json();

    // Validate required fields
    if (!errorData.errorId || !errorData.message) {
      return NextResponse.json(
        { success: false, error: 'errorId and message are required' },
        { status: 400 }
      );
    }

    // In production, you would:
    // 1. Store in database for analysis
    // 2. Send to external monitoring services (Sentry, LogRocket, etc.)
    // 3. Alert on critical errors
    // 4. Aggregate for dashboard

    // For now, log structured error data
    const logEntry = {
      level: 'error',
      timestamp: new Date().toISOString(),
      errorId: errorData.errorId,
      message: errorData.message,
      severity: errorData.context.severity,
      userId: errorData.context.userId,
      sessionId: errorData.context.sessionId,
      component: errorData.context.component,
      action: errorData.context.action,
      url: errorData.context.url,
      userAgent: errorData.context.userAgent,
      environment: errorData.context.environment,
      buildVersion: errorData.context.buildVersion,
      stack: errorData.stack,
    };

    apiLogger.error('ERROR_TRACKED:', JSON.stringify(logEntry));

    // Store in database
    try {
      await saveErrorToDatabase(logEntry);

      // Send alerts for critical errors
      if (errorData.context.severity === 'critical') {
        await sendCriticalErrorAlert(logEntry);
      }
    } catch (storageError) {
      apiLogger.error('Failed to store error in database:', storageError);
    }

    return NextResponse.json({
      success: true,
      message: 'Error tracked successfully',
      errorId: errorData.errorId,
    });
  } catch (error) {
    apiLogger.error('Error tracking endpoint failed:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to track error' },
      { status: 500 }
    );
  }
}

// Helper function to save error to database
async function saveErrorToDatabase(
  errorEntry: Record<string, unknown>
): Promise<void> {
  try {
    const { addDoc, collection, serverTimestamp } = await import(
      'firebase/firestore'
    );
    const { db } = await import('@/lib/firebase/config');

    await addDoc(collection(db, 'errorLogs'), {
      ...errorEntry,
      createdAt: serverTimestamp(),
      resolved: false,
    });
  } catch (error) {
    apiLogger.error('Failed to save error to database:', error);
    throw error;
  }
}

// Helper function to send critical error alerts
async function sendCriticalErrorAlert(
  errorEntry: Record<string, unknown>
): Promise<void> {
  try {
    // Send notification to admin/support team
    const alertData = {
      type: 'critical_error',
      title: '🚨 Critical Error Alert',
      message: `Critical error detected: ${errorEntry.message}`,
      data: {
        errorId: errorEntry.errorId,
        timestamp: errorEntry.timestamp,
        userId: errorEntry.userId,
        url: errorEntry.url,
        userAgent: errorEntry.userAgent,
      },
    };

    // Send to admin notification system
    await fetch('/api/admin/send-notification', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...alertData,
        recipients: ['admin'], // Send to all admins
        channels: ['push', 'email'], // Multiple channels for critical errors
      }),
    });

    apiLogger.info('Critical error alert sent:', errorEntry.errorId);
  } catch (error) {
    apiLogger.error('Failed to send critical error alert:', error);
    // Don't throw - we don't want to fail error tracking because of notification issues
  }
}
