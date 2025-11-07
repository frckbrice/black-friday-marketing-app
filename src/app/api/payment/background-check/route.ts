import { adminFirestore, serverTimestamp } from '@/lib/firebase/admin';
import { logger } from '@/lib/utils/logger';
import { NextRequest, NextResponse } from 'next/server';

/**
 * Background Payment Status Checker API
 *
 * Periodically checks for stuck pending payments and initiates status polling
 * - Finds payments stuck in PENDING state
 * - Checks with NOKASH API for current status
 * - Updates database with final status
 * - Can be triggered manually or via cron jobs
 */

interface StuckPayment {
  id: string;
  userId: string;
  status: string;
  nokashTransactionId: string;
  createdAt: number;
  updatedAt: number;
  gameId: string;
  amount: number;
  paymentMethod: string;
  phoneNumber: string;
}

// Rate limiting configuration
const RATE_LIMIT = {
  maxChecksPerMinute: 100,
  maxChecksPerHour: 500,
};

let lastRunTime = 0;
let checksThisMinute = 0;
let checksThisHour = 0;

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    // Rate limiting check
    const now = Date.now();
    const minutesSinceLastRun = (now - lastRunTime) / (1000 * 60);

    if (minutesSinceLastRun > 1) {
      checksThisMinute = 0;
    }

    if (minutesSinceLastRun > 60) {
      checksThisHour = 0;
    }

    if (checksThisMinute >= RATE_LIMIT.maxChecksPerMinute) {
      return NextResponse.json(
        {
          success: false,
          error: 'Rate limit exceeded - too many checks per minute',
          code: 'RATE_LIMIT_MINUTE',
        },
        { status: 429 }
      );
    }

    if (checksThisHour >= RATE_LIMIT.maxChecksPerHour) {
      return NextResponse.json(
        {
          success: false,
          error: 'Rate limit exceeded - too many checks per hour',
          code: 'RATE_LIMIT_HOUR',
        },
        { status: 429 }
      );
    }

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const maxAge = parseInt(searchParams.get('maxAge') || '300000'); // Default 5 minutes
    const maxChecks = parseInt(searchParams.get('limit') || '20');

    logger.log('Starting background payment check:', {
      userId: userId || 'all',
      maxAge,
      maxChecks,
      timestamp: new Date().toISOString(),
    });

    // Find stuck pending payments
    const stuckPayments = await findStuckPayments(userId, maxAge, maxChecks);

    if (stuckPayments.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No stuck payments found',
        checkedCount: 0,
        updatedCount: 0,
        processingTime: Date.now() - startTime,
      });
    }

    // logger.log(`Found ${stuckPayments.length} stuck payments to check`);
    // Check status for each stuck payment
    let updatedCount = 0;
    const results = [];

    for (const payment of stuckPayments) {
      checksThisMinute++;
      checksThisHour++;

      try {
        const result = await checkAndUpdatePaymentStatus(payment);
        results.push(result);

        if (result.updated) {
          updatedCount++;
        }

        // Add small delay between checks to avoid overwhelming NOKASH API
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        logger.error(`Error checking payment ${payment.id}:`, error);
        results.push({
          paymentId: payment.id,
          error: error instanceof Error ? error.message : 'Unknown error',
          updated: false,
        });
      }
    }

    lastRunTime = now;

    logger.log('Background check completed:', {
      totalFound: stuckPayments.length,
      totalUpdated: updatedCount,
      processingTime: Date.now() - startTime,
    });

    return NextResponse.json({
      success: true,
      message: 'Background check completed',
      checkedCount: stuckPayments.length,
      updatedCount,
      results: results.slice(0, 10), // Return first 10 results to avoid large responses
      processingTime: Date.now() - startTime,
    });
  } catch (error) {
    const processingTime = Date.now() - startTime;
    logger.error('Background check error:', error);

    return NextResponse.json(
      {
        success: false,
        error: 'Background check failed',
        code: 'BACKGROUND_CHECK_ERROR',
        processingTime,
      },
      { status: 500 }
    );
  }
}

/**
 * Find stuck pending payments
 */
async function findStuckPayments(
  userId?: string | null,
  maxAgeMs: number = 300000,
  maxChecks: number = 20
): Promise<StuckPayment[]> {
  try {
    const cutoffTime = new Date(Date.now() - maxAgeMs);

    let baseQuery = adminFirestore
      .collection('payments')
      .where('status', 'in', ['PENDING', 'PROCESSING'])
      .where('createdAt', '<', cutoffTime)
      .orderBy('createdAt', 'desc')
      .limit(maxChecks);

    // Add user filter if specified
    if (userId) {
      baseQuery = adminFirestore
        .collection('payments')
        .where('userId', '==', userId)
        .where('status', 'in', ['PENDING', 'PROCESSING'])
        .where('createdAt', '<', cutoffTime)
        .orderBy('createdAt', 'desc')
        .limit(maxChecks);
    }

    const snapshot = await baseQuery.get();
    const stuckPayments: StuckPayment[] = [];

    for (const docSnapshot of snapshot.docs) {
      const data = docSnapshot.data();

      // Only include payments with NOKASH transaction ID
      if (data.nokashTransactionId) {
        stuckPayments.push({
          id: docSnapshot.id,
          ...data,
        } as StuckPayment);
      }
    }

    return stuckPayments;
  } catch (error) {
    logger.error('Error finding stuck payments:', error);
    return [];
  }
}

/**
 * Check and update individual payment status
 */
async function checkAndUpdatePaymentStatus(payment: StuckPayment): Promise<{
  paymentId: string;
  oldStatus: string;
  newStatus?: string;
  updated: boolean;
  error?: string;
}> {
  const result = {
    paymentId: payment.id,
    oldStatus: payment.status,
    updated: false,
  };

  try {
    // Check status with NOKASH API
    const nokashStatus = await checkNokashStatus(payment.nokashTransactionId);

    if (nokashStatus.status === 'REQUEST_OK' && nokashStatus.data) {
      const { data } = nokashStatus;
      const nokashData = data as {
        status?: string;
        statusReason?: string;
        amount?: string;
      };
      const internalStatus = mapNokashStatusToInternal(
        nokashData?.status || ''
      );

      // Use atomic transaction to prevent race conditions with webhook/polling
      if (internalStatus !== payment.status) {
        try {
          const updateResult = await adminFirestore.runTransaction(
            async transaction => {
              const paymentRef = adminFirestore
                .collection('payments')
                .doc(payment.id);
              const freshDoc = await transaction.get(paymentRef);

              if (!freshDoc.exists) {
                throw new Error('Payment document not found');
              }

              const freshData = freshDoc.data();

              if (!freshData) {
                throw new Error('Payment data is undefined');
              }

              // Check if webhook or polling already updated this (priority check)
              const lastUpdateSource = freshData.lastUpdateSource;
              const timeSinceLastUpdate =
                Date.now() - (freshData.updatedAt?.toMillis?.() || 0);

              // Skip if webhook updated recently (within 2 minutes)
              if (
                lastUpdateSource === 'webhook' &&
                timeSinceLastUpdate < 120000
              ) {
                logger.log(
                  `Skipping background update - webhook processed recently`,
                  {
                    paymentId: payment.id,
                    timeSinceWebhook: timeSinceLastUpdate,
                  }
                );
                return { skipped: true, reason: 'recent_webhook' };
              }

              // Skip if status already changed
              if (freshData.status === internalStatus) {
                logger.log(`Status already updated by another process`, {
                  paymentId: payment.id,
                  status: internalStatus,
                });
                return { skipped: true, reason: 'already_updated' };
              }

              // Proceed with update
              const updateData: Record<string, unknown> = {
                status: internalStatus,
                nokashStatus: nokashData?.status,
                updatedAt: serverTimestamp(),
                lastBackgroundCheck: serverTimestamp(),
                backgroundUpdated: true,
                lastUpdateSource: 'background', // Track update source
                version: (freshData.version || 0) + 1, // Increment version
              };

              // Add status-specific fields
              if (nokashData?.statusReason) {
                updateData.statusReason = nokashData.statusReason;
              }

              if (internalStatus === 'SUCCESS') {
                updateData.completedAt = serverTimestamp();
                updateData.finalAmount = parseFloat(nokashData?.amount || '0');
              } else if (
                ['FAILED', 'CANCELLED', 'EXPIRED'].includes(internalStatus)
              ) {
                updateData.failedAt = serverTimestamp();
                updateData.failureReason = nokashData?.status;
              }

              transaction.update(paymentRef, updateData);
              return { skipped: false, updated: true };
            }
          );

          if (!updateResult.skipped) {
            logger.log(
              `Updated payment ${payment.id}: ${payment.status} → ${internalStatus} (atomic)`
            );
            return {
              ...result,
              newStatus: internalStatus,
              updated: true,
            };
          } else {
            return {
              ...result,
              updated: false,
              error: updateResult.reason,
            };
          }
        } catch (error) {
          logger.error(`Transaction failed for payment ${payment.id}`, error);
          throw error;
        }
      } else {
        // Status unchanged, but mark as checked
        await adminFirestore
          .collection('payments')
          .doc(payment.id)
          .update({
            lastBackgroundCheck: serverTimestamp(),
            backgroundCheckCount:
              ((payment as StuckPayment & { backgroundCheckCount?: number })
                .backgroundCheckCount || 0) + 1,
          });
      }
    } else {
      // API call failed, mark as checked but not updated
      await adminFirestore
        .collection('payments')
        .doc(payment.id)
        .update({
          lastBackgroundCheck: serverTimestamp(),
          lastBackgroundCheckError: nokashStatus.message,
          backgroundCheckCount:
            ((payment as StuckPayment & { backgroundCheckCount?: number })
              .backgroundCheckCount || 0) + 1,
        });
    }

    return result;
  } catch (error) {
    logger.error(`Error checking payment ${payment.id}:`, error);
    return {
      ...result,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Check payment status with NOKASH API
 */
async function checkNokashStatus(nokashTransactionId: string): Promise<{
  status: string;
  message: string;
  data?: { status?: string; statusReason?: string; amount?: string };
}> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(
      `https://api.nokash.app/lapas-on-trans/trans/310/status-request/${nokashTransactionId}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'User-Agent': 'BlackFriday-Marketing-App/1.0',
        },
        body: JSON.stringify({
          transaction_id: nokashTransactionId,
        }),
        signal: controller.signal,
      }
    );

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(
        `NOKASH API HTTP ${response.status}: ${response.statusText}`
      );
    }

    const result = await response.json();
    return result;
  } catch (error) {
    clearTimeout(timeoutId);

    if (error instanceof Error && error.name === 'AbortError') {
      return {
        status: 'TIMEOUT',
        message: 'NOKASH API request timeout',
      };
    }

    return {
      status: 'ERROR',
      message: error instanceof Error ? error.message : 'Unknown API error',
    };
  }
}

/**
 * Map NOKASH status to internal status
 */
function mapNokashStatusToInternal(nokashStatus: string): string {
  const statusMapping: Record<string, string> = {
    PENDING: 'PENDING',
    FAILED: 'FAILED',
    CANCELED: 'CANCELLED',
    CANCELLED: 'CANCELLED',
    TIMEOUT: 'EXPIRED',
    SUCCESS: 'SUCCESS',
  };

  return statusMapping[nokashStatus?.toUpperCase()] || 'PENDING';
}

// Allow GET for health checks
export async function GET() {
  return NextResponse.json({
    success: true,
    message: 'Background payment checker is running',
    timestamp: new Date().toISOString(),
    rateLimits: {
      checksThisMinute,
      checksThisHour,
      maxPerMinute: RATE_LIMIT.maxChecksPerMinute,
      maxPerHour: RATE_LIMIT.maxChecksPerHour,
    },
  });
}
