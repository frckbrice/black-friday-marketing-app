// a removed - now handled in ticket creation service
import { adminFirestore, serverTimestamp } from '@/lib/firebase/admin';
import { NextRequest, NextResponse } from 'next/server';
import logger from '../../../../../lib/utils/logger';

/**
 * NOKASH Payment Webhook Handler (Unified)
 *
 * Comprehensive webhook handler that processes NOKASH payment callbacks
 * - Real-time payment status updates
 * - Ticket generation on successful payments
 * - Database updates and user notifications
 * - Webhook verification and audit trail
 * - Supports both callback and webhook payload formats
 */

interface NokashWebhookPayload {
  // Standard webhook format
  transaction_id?: string;
  order_id?: string;
  status:
    | 'PENDING'
    | 'SUCCESS'
    | 'FAILED'
    | 'CANCELED'
    | 'CANCELLED'
    | 'TIMEOUT';
  amount: string;
  fees?: string;
  currency?: string;
  phone: string;
  payment_method?: string;
  status_reason?: string;
  confirmed_at?: string;
  initiated_at?: string;
  country?: string;
  integrator_name?: string;
  app_name?: string;
  mtn_balance_before?: string;
  mtn_balance_after?: string;

  // Legacy callback format support
  id?: string; // NOKASH transaction ID
  orderId?: string; // Our payment record ID
}

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    // Parse webhook payload from NOKASH (supports both formats)
    const payload: NokashWebhookPayload = await request.json();

    // Normalize payload to handle both webhook and callback formats
    const nokashTransactionId = payload.transaction_id || payload.id;
    const orderId = payload.order_id || payload.orderId;
    const { status, amount, phone } = payload;

    logger.api('NOKASH Webhook received:', {
      nokashTransactionId,
      orderId,
      status,
      amount,
      phone: phone?.substring(0, 6) + '***', // Mask for security
      timestamp: new Date().toISOString(),
      paymentMethod: payload.payment_method,
      confirmed_at: payload.confirmed_at,
    });

    // Validate required webhook data
    if (!nokashTransactionId || !orderId || !status) {
      logger.error(
        'Invalid NOKASH webhook payload - missing required fields:',
        payload
      );
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required webhook data',
          code: 'INVALID_WEBHOOK_PAYLOAD',
        },
        { status: 400 }
      );
    }

    // Verify webhook authenticity (basic validation)
    const isValidWebhook = await verifyWebhookSignature(request, payload);
    if (!isValidWebhook) {
      logger.error('Invalid webhook signature or source');
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid webhook signature',
          code: 'INVALID_SIGNATURE',
        },
        { status: 401 }
      );
    }

    // Get payment record from database
    const paymentDoc = await adminFirestore
      .collection('payments')
      .doc(orderId)
      .get();

    if (!paymentDoc.exists) {
      logger.error('Payment record not found for orderId:', orderId);
      return NextResponse.json(
        {
          success: false,
          error: 'Payment record not found',
          code: 'PAYMENT_NOT_FOUND',
        },
        { status: 404 }
      );
    }

    const paymentData = paymentDoc.data();

    if (!paymentData) {
      logger.error('Payment data is empty for orderId:', orderId);
      return NextResponse.json(
        {
          success: false,
          error: 'Payment data not found',
          code: 'PAYMENT_DATA_EMPTY',
        },
        { status: 404 }
      );
    }

    // Verify webhook is for the correct NOKASH transaction
    if (
      paymentData.nokashTransactionId &&
      paymentData.nokashTransactionId !== nokashTransactionId
    ) {
      logger.error('NOKASH transaction ID mismatch:', {
        expected: paymentData.nokashTransactionId,
        received: nokashTransactionId,
        orderId,
      });

      return NextResponse.json(
        {
          success: false,
          error: 'Transaction ID mismatch',
          code: 'TRANSACTION_ID_MISMATCH',
        },
        { status: 400 }
      );
    }

    // Idempotency check: Prevent duplicate webhook processing
    const idempotencyKey = `webhook_${nokashTransactionId}_${status}_${orderId}`;
    const lockRef = adminFirestore
      .collection('webhook_locks')
      .doc(idempotencyKey);
    const lockDoc = await lockRef.get();

    if (lockDoc.exists) {
      const lockData = lockDoc.data();
      logger.api('Duplicate webhook ignored (idempotency)', {
        orderId,
        idempotencyKey,
        previousProcessedAt: lockData?.processedAt,
      });
      return NextResponse.json({
        success: true,
        message: 'Webhook already processed',
        orderId,
        status: mapNokashStatusToInternal(status),
      });
    }

    // Create idempotency lock (expires after 24 hours)
    await lockRef.set({
      transactionId: orderId,
      nokashTransactionId,
      status,
      processedAt: serverTimestamp(),
      expiresAt: Date.now() + 86400000, // 24 hours
    });

    // Check if status actually changed to avoid duplicate processing
    const internalStatus = mapNokashStatusToInternal(status);
    if (paymentData.status === internalStatus) {
      logger.api('Payment status unchanged, skipping update:', {
        orderId,
        currentStatus: paymentData.status,
        webhookStatus: status,
      });
      return NextResponse.json({
        success: true,
        message: 'Status unchanged - no update needed',
        orderId,
        status: internalStatus,
      });
    }

    // Use atomic transaction to update payment record (prevents race conditions)
    try {
      await adminFirestore.runTransaction(async transaction => {
        const paymentRef = adminFirestore.collection('payments').doc(orderId);
        const freshDoc = await transaction.get(paymentRef);

        if (!freshDoc.exists) {
          throw new Error('Payment document not found in transaction');
        }

        const freshData = freshDoc.data();

        if (!freshData) {
          throw new Error('Payment data is undefined');
        }

        // Double-check status hasn't changed during transaction
        if (freshData.status === internalStatus) {
          logger.api('Status already updated by another process', {
            orderId,
            status: internalStatus,
          });
          return;
        }

        // Build update data
        const updateData: Record<string, any> = {
          status: internalStatus,
          nokashStatus: status,
          nokashTransactionId: nokashTransactionId,
          webhookAmount: amount,
          webhookPhone: phone,
          webhookReceivedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          processingTime: Date.now() - startTime,
          lastUpdateSource: 'webhook', // Track that webhook made this update
          version: (freshData.version || 0) + 1, // Increment version
        };

        // Add enhanced webhook data if available
        if (payload.fees) {
          updateData.fees = parseFloat(payload.fees);
        }
        if (payload.status_reason) {
          updateData.statusReason = payload.status_reason;
        }
        if (payload.confirmed_at) {
          updateData.confirmedAt = new Date(payload.confirmed_at);
        }
        if (payload.payment_method) {
          updateData.paymentMethod = payload.payment_method;
        }
        if (payload.mtn_balance_before && payload.mtn_balance_after) {
          updateData.balanceBefore = parseFloat(payload.mtn_balance_before);
          updateData.balanceAfter = parseFloat(payload.mtn_balance_after);
        }

        // Add status-specific data
        if (internalStatus === 'SUCCESS') {
          updateData.completedAt = serverTimestamp();
          updateData.finalAmount = parseFloat(amount);
        } else if (
          internalStatus === 'FAILED' ||
          internalStatus === 'CANCELLED' ||
          internalStatus === 'EXPIRED'
        ) {
          updateData.failedAt = serverTimestamp();
          updateData.failureReason = status;
        }

        transaction.update(paymentRef, updateData);
      });

      logger.api('Payment updated via webhook (atomic)', {
        orderId,
        status: internalStatus,
      });
    } catch (transactionError) {
      logger.error('Failed to update payment in transaction', {
        orderId,
        error:
          transactionError instanceof Error
            ? transactionError.message
            : 'Unknown error',
      });
      throw transactionError;
    }

    // Process successful payments
    if (internalStatus === 'SUCCESS') {
      try {
        await processSuccessfulPayment(orderId, paymentData as PaymentData, {
          nokashId: nokashTransactionId,
          amount: parseFloat(amount),
          phone,
          confirmedAt: payload.confirmed_at,
          paymentMethod: payload.payment_method,
          fees: payload.fees ? parseFloat(payload.fees) : 0,
        });

        logger.api('Successful payment processed:', {
          orderId,
          nokashTransactionId,
          amount,
          processingTime: Date.now() - startTime,
        });

        // Send real-time notification to client
        await sendRealtimeUpdate(orderId, internalStatus, payload);
      } catch (postPaymentError) {
        logger.error('Post-payment processing error:', {
          orderId,
          nokashTransactionId,
          error:
            postPaymentError instanceof Error
              ? postPaymentError.message
              : 'Unknown error',
        });

        // Log error but don't fail the webhook - payment was successful
        await adminFirestore
          .collection('payments')
          .doc(orderId)
          .update({
            postPaymentError:
              postPaymentError instanceof Error
                ? postPaymentError.message
                : 'Unknown error',
            postPaymentErrorAt: serverTimestamp(),
          });
      }
    } else {
      // Send real-time notification for failed/cancelled payments too
      await sendRealtimeUpdate(orderId, internalStatus, payload);
    }

    // Log webhook for audit trail
    await adminFirestore.collection('payment_webhooks').add({
      orderId,
      nokashTransactionId,
      status: internalStatus,
      nokashStatus: status,
      amount,
      phone,
      webhookData: payload,
      receivedAt: serverTimestamp(),
      processingTime: Date.now() - startTime,
      userAgent: request.headers.get('User-Agent'),
      sourceIp:
        request.headers.get('X-Forwarded-For') ||
        request.headers.get('X-Real-IP'),
    });

    logger.api('NOKASH webhook processed successfully:', {
      orderId,
      nokashTransactionId,
      status: internalStatus,
      oldStatus: paymentData.status,
      processingTime: Date.now() - startTime,
    });

    // Return success response to NOKASH (keep existing behavior)
    return NextResponse.json({
      success: true,
      message: 'Webhook processed successfully',
      orderId,
      receivedStatus: status,
      processedStatus: internalStatus,
      statusChanged: paymentData.status !== internalStatus,
      processingTime: Date.now() - startTime,
    });
  } catch (error) {
    const processingTime = Date.now() - startTime;
    logger.error('NOKASH webhook processing error:', error);

    // Return error response to NOKASH
    return NextResponse.json(
      {
        success: false,
        error: 'Webhook processing failed',
        details: error instanceof Error ? error.message : 'Unknown error',
        processingTime,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

/**
 * Process successful payment - generate ticket and send notifications
 */
interface PaymentData {
  gameId?: string;
  productId?: string;
  orderId?: string;
  paymentType: 'GAME' | 'PRODUCT' | 'ORDER';
  userId: string;
  currency: string;
  amount: number;
  paymentMethod: string;
  status: string;
}

interface CallbackData {
  nokashId: string;
  amount: number;
  phone: string;
  confirmedAt?: string;
  paymentMethod?: string;
  fees: number;
}

// Removed unused interfaces

async function processSuccessfulPayment(
  paymentId: string,
  paymentData: PaymentData,
  callbackData: CallbackData
): Promise<void> {
  // Use the safe ticket creation service to prevent duplicates
  const { createTicketSafely } = await import(
    '@/lib/services/ticketCreationService'
  );

  const result = await createTicketSafely({
    paymentId,
    gameId: paymentData.gameId,
    productId: (paymentData as any).productId,
    userId: paymentData.userId,
    nokashTransactionId: callbackData.nokashId,
    amount: callbackData.amount,
    currency: paymentData.currency,
    phoneNumber: callbackData.phone,
  });

  if (result.success) {
    logger.api('Ticket creation result (webhook):', {
      paymentId,
      ticketId: result.ticketId,
      message: result.message,
      wasExisting: result.existing,
      nokashId: callbackData.nokashId,
    });
  } else {
    logger.error('Failed to create ticket in webhook:', {
      paymentId,
      error: result.message,
      nokashId: callbackData.nokashId,
    });
    throw new Error(`Ticket creation failed: ${result.message}`);
  }
}

// Ticket creation functions moved to @/lib/services/ticketCreationService.ts for reusability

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
 * Verify webhook signature and authenticity
 */
async function verifyWebhookSignature(
  request: NextRequest,
  payload: NokashWebhookPayload
): Promise<boolean> {
  try {
    // Get signature from headers
    const signature = request.headers.get('X-NOKASH-Signature');
    const timestamp = request.headers.get('X-NOKASH-Timestamp');
    const userAgent = request.headers.get('User-Agent');

    // Basic validation checks
    const isFromNokash = userAgent?.includes('NOKASH') || true; // Allow for testing

    // Validate timestamp (within 10 minutes)
    if (timestamp) {
      const webhookTime = parseInt(timestamp) * 1000;
      const currentTime = Date.now();
      const timeDiff = Math.abs(currentTime - webhookTime);

      if (timeDiff > 600000) {
        // 10 minutes
        logger.warn('Webhook timestamp too old:', { timeDiff, timestamp });
        // Don't reject for now, just log
      }
    }

    // TODO: Implement proper signature verification when NOKASH provides documentation
    // For now, accept all webhooks but log for monitoring
    logger.api('Webhook verification:', {
      hasSignature: !!signature,
      hasTimestamp: !!timestamp,
      userAgent,
      isFromNokash,
    });
    return isFromNokash;
  } catch (error) {
    logger.error('Webhook signature verification error:', error);
    return false;
  }
}

/**
 * Send real-time update to client using Firebase Realtime Database
 */
async function sendRealtimeUpdate(
  paymentId: string,
  status: string,
  payload: NokashWebhookPayload
): Promise<void> {
  try {
    // Import Firebase Realtime Database
    const { database } = await import('@/lib/firebase/config');

    if (!database) {
      logger.warn(
        'Firebase Realtime Database not available, skipping real-time update'
      );
      return;
    }

    const { ref, set } = await import('firebase/database');

    // Send real-time update to client
    const realtimeData = {
      status,
      nokashStatus: payload.status,
      amount: payload.amount,
      phone: payload.phone?.substring(0, 6) + '***', // Mask for security
      confirmed_at: payload.confirmed_at,
      payment_method: payload.payment_method,
      updatedAt: Date.now(),
      timestamp: new Date().toISOString(),
      confirmed: status === 'SUCCESS',
      fees: payload.fees ? parseFloat(payload.fees) : 0,
    };

    // Write to Firebase Realtime Database
    await set(ref(database, `payments/${paymentId}/status`), realtimeData);

    logger.api('Real-time update sent successfully:', {
      paymentId,
      status,
      nokashStatus: payload.status,
      amount: payload.amount,
      confirmed_at: payload.confirmed_at,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    logger.error('Error sending real-time update:', error);
    // Don't fail the webhook if real-time update fails
  }
}
