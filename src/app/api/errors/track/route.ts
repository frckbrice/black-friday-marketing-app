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

    console.error('ERROR_TRACKED:', JSON.stringify(logEntry));

    // In production, store in database
    if (process.env.NODE_ENV === 'production') {
      // TODO: Store in database
      // await saveErrorToDatabase(logEntry);

      // TODO: Send alerts for critical errors
      if (errorData.context.severity === 'critical') {
        // await sendCriticalErrorAlert(logEntry);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Error tracked successfully',
      errorId: errorData.errorId,
    });
  } catch (error) {
    console.error('Error tracking endpoint failed:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to track error' },
      { status: 500 }
    );
  }
}
