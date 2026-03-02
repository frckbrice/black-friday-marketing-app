import { adminFirestore, serverTimestamp } from '@/lib/firebase/admin';
import { withRetry } from '@/lib/utils/firestore-retry';
import { logger } from '@/lib/utils/logger';
import { NextRequest, NextResponse } from 'next/server';

/**
 * Payment Status Check API
 *
 * This endpoint queries NOKASH directly for payment status (NOT our database)
 * It then updates our database with the response from NOKASH
 *
 * Flow:
 * 1. Get payment record from our DB to retrieve nokashTransactionId
 * 2. Query NOKASH Status API with the nokashTransactionId
 * 3. Update our database with NOKASH response
 * 4. Return status to client
 */

// NOKASH API Configuration
const NOKASH_CONFIG = {
  apiUrl: 'https://api.nokash.app',
  integratorKey:
    process.env.NOKASH_INTEGRATOR_KEY_PROD ||
    process.env.NOKASH_INTEGRATOR_KEY_TEST,
  applicationKey:
    process.env.NOKASH_APPLICATION_KEY_PROD ||
    process.env.NOKASH_APPLICATION_KEY_TEST,
  timeout: 10000, // 10 seconds for status check
};

interface NokashStatusResponse {
  status: 'REQUEST_OK' | 'REQUEST_BAD_INFOS' | string;
  message: string;
  data?: {
    id: string;
    status: 'PENDING' | 'FAILED' | 'CANCELED' | 'TIMEOUT' | 'SUCCESS';
    amount: string;
    orderId: string;
    phone: string;
  } | null;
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

/**
 * Query NOKASH Status API
 */
async function queryNokashStatus(
  nokashTransactionId: string
): Promise<NokashStatusResponse> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), NOKASH_CONFIG.timeout);

  try {
    // NOKASH Status Check API endpoint
    const response = await fetch(
      `${NOKASH_CONFIG.apiUrl}/lapas-on-trans/trans/api-status-check/407`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'User-Agent': 'BlackFriday-Marketing-App/1.0',
        },
        body: JSON.stringify({
          i_space_key: NOKASH_CONFIG.integratorKey,
          app_space_key: NOKASH_CONFIG.applicationKey,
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

    const result: NokashStatusResponse = await response.json();
    return result;
  } catch (error) {
    clearTimeout(timeoutId);

    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('NOKASH API request timeout');
    }

    throw error;
  }
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ transactionId: string }> }
) {
  const startTime = Date.now();

  try {
    const { transactionId } = await params;

    if (!transactionId) {
      return NextResponse.json(
        {
          success: false,
          error: 'Transaction ID is required',
          code: 'INVALID_REQUEST',
        },
        { status: 400 }
      );
    }

    // Step 1: Get payment record from our DB with retry logic for resilience
    let paymentDoc;
    try {
      // Add timeout to Firebase operations to prevent hanging
      const firestorePromise = withRetry(
        () => adminFirestore.collection('payments').doc(transactionId).get(),
        { maxAttempts: 2, baseDelay: 500, maxDelay: 2000 }
      );

      paymentDoc = (await Promise.race([
        firestorePromise,
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Firebase timeout')), 5000)
        ),
      ])) as Awaited<typeof firestorePromise>;
    } catch (error) {
      logger.payment('Failed to fetch payment after retries', {
        transactionId,
        error: error instanceof Error ? error.message : 'Unknown error',
        processingTime: Date.now() - startTime,
      });

      return NextResponse.json(
        {
          success: false,
          error: 'Unable to fetch payment status. Please try again.',
          code: 'FIREBASE_UNAVAILABLE',
          processingTime: Date.now() - startTime,
        },
        { status: 503 }
      );
    }

    if (!paymentDoc.exists) {
      return NextResponse.json(
        {
          success: false,
          error: 'Payment not found',
          code: 'NOT_FOUND',
        },
        { status: 404 }
      );
    }

    const paymentData = paymentDoc.data();
    if (!paymentData) {
      return NextResponse.json(
        {
          success: false,
          error: 'Payment data not found',
          code: 'NO_DATA',
        },
        { status: 404 }
      );
    }
    const nokashTransactionId = paymentData.nokashTransactionId;

    if (!nokashTransactionId) {
      return NextResponse.json(
        {
          success: false,
          error: 'NOKASH transaction ID not found',
          code: 'INVALID_PAYMENT',
        },
        { status: 400 }
      );
    }

    logger.payment('Checking NOKASH status', {
      transactionId,
      nokashTransactionId,
      currentStatus: paymentData.status,
    });

    // Step 2: Query NOKASH Status API directly (NOT our database)
    const nokashResponse = await queryNokashStatus(nokashTransactionId);

    logger.payment('NOKASH Status Response', {
      transactionId,
      nokashTransactionId,
      nokashStatus: nokashResponse.status,
      hasData: !!nokashResponse.data,
      dataStatus: nokashResponse.data?.status,
    });

    // Step 3: Update our database with NOKASH response (using atomic transaction)
    if (nokashResponse.status === 'REQUEST_OK' && nokashResponse.data) {
      const { data } = nokashResponse;
      const mappedStatus = mapNokashStatusToInternal(data.status);

      // Use Firestore transaction for atomic update (prevents race conditions)
      try {
        const updateResult = await withRetry(
          async () => {
            return await adminFirestore.runTransaction(async transaction => {
              const paymentRef = adminFirestore
                .collection('payments')
                .doc(transactionId);
              const freshDoc = await transaction.get(paymentRef);

              if (!freshDoc.exists) {
                throw new Error('Payment document not found in transaction');
              }

              const freshData = freshDoc.data();

              if (!freshData) {
                throw new Error('Payment data is undefined');
              }

              // Atomic check: Only update if status actually changed
              if (freshData.status !== mappedStatus) {
                transaction.update(paymentRef, {
                  status: mappedStatus,
                  nokashStatus: data.status,
                  updatedAt: serverTimestamp(),
                  lastStatusCheck: serverTimestamp(),
                  processingTime: Date.now() - startTime,
                  lastUpdateSource: 'polling', // Track update source
                  version: (freshData.version || 0) + 1, // Increment version for tracking
                });

                return { updated: true, oldStatus: freshData.status };
              }

              return { updated: false, oldStatus: freshData.status };
            });
          },
          { maxAttempts: 2, baseDelay: 500, maxDelay: 2000 }
        );

        if (updateResult.updated) {
          logger.payment('Payment status updated from NOKASH (atomic)', {
            transactionId,
            oldStatus: updateResult.oldStatus,
            newStatus: mappedStatus,
            nokashStatus: data.status,
          });
        } else {
          logger.payment(
            'Payment status unchanged (concurrent update detected)',
            {
              transactionId,
              currentStatus: updateResult.oldStatus,
              attemptedStatus: mappedStatus,
            }
          );
        }
      } catch (updateError) {
        // Log but don't fail - we still return the status to client
        logger.payment('Failed to update payment status in Firestore', {
          transactionId,
          error:
            updateError instanceof Error
              ? updateError.message
              : 'Unknown error',
        });
      }

      // Step 4: Return status to client
      return NextResponse.json({
        success: true,
        transactionId,
        nokashTransactionId: data.id,
        status: mappedStatus,
        amount: parseFloat(data.amount),
        currency: paymentData.currency || 'XAF',
        paymentMethod: paymentData.paymentMethod,
        createdAt:
          paymentData.createdAt?.toDate?.()?.toISOString() ||
          new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        processingTime: Date.now() - startTime,
      });
    } else {
      // NOKASH API returned error or no data
      return NextResponse.json(
        {
          success: false,
          error: nokashResponse.message || 'Failed to check payment status',
          code: 'NOKASH_ERROR',
          status: paymentData.status || 'PENDING',
          processingTime: Date.now() - startTime,
        },
        { status: 400 }
      );
    }
  } catch (error) {
    const processingTime = Date.now() - startTime;

    logger.payment('Payment status check error', {
      error: error instanceof Error ? error.message : 'Unknown error',
      processingTime,
    });

    return NextResponse.json(
      {
        success: false,
        error: 'Internal server error during status check',
        code: 'INTERNAL_ERROR',
        processingTime,
      },
      { status: 500 }
    );
  }
}
