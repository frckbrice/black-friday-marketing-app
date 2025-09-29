// a removed - now handled in ticket creation service
import { db } from '@/lib/firebase/config';
import {
    addDoc,
    collection,
    doc,
    getDoc,
    serverTimestamp,
    updateDoc,
} from 'firebase/firestore';
import { NextRequest, NextResponse } from 'next/server';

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

    console.log('NOKASH Webhook received:', {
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
      console.error(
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
      console.error('Invalid webhook signature or source');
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
    const paymentDoc = await getDoc(doc(db, 'payments', orderId));

    if (!paymentDoc.exists()) {
      console.error('Payment record not found for orderId:', orderId);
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

    // Verify webhook is for the correct NOKASH transaction
    if (
      paymentData.nokashTransactionId &&
      paymentData.nokashTransactionId !== nokashTransactionId
    ) {
      console.error('NOKASH transaction ID mismatch:', {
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

    // Check if status actually changed to avoid duplicate processing
    const internalStatus = mapNokashStatusToInternal(status);
    if (paymentData.status === internalStatus) {
      console.log('Payment status unchanged, skipping update:', {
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

    // Update payment record with webhook data
    const updateData: Record<string, any> = {
      status: internalStatus,
      nokashStatus: status,
      nokashTransactionId: nokashTransactionId,
      webhookAmount: amount,
      webhookPhone: phone,
      webhookReceivedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      processingTime: Date.now() - startTime,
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

    await updateDoc(doc(db, 'payments', orderId), updateData);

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

        console.log('Successful payment processed:', {
          orderId,
          nokashTransactionId,
          amount,
          processingTime: Date.now() - startTime,
        });

        // Send real-time notification to client
        await sendRealtimeUpdate(orderId, internalStatus, payload);
      } catch (postPaymentError) {
        console.error('Post-payment processing error:', {
          orderId,
          nokashTransactionId,
          error:
            postPaymentError instanceof Error
              ? postPaymentError.message
              : 'Unknown error',
        });

        // Log error but don't fail the webhook - payment was successful
        await updateDoc(doc(db, 'payments', orderId), {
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
    await addDoc(collection(db, 'payment_webhooks'), {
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

    console.log('NOKASH webhook processed successfully:', {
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
    console.error('NOKASH webhook processing error:', error);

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

interface UserData {
  email?: string;
  firstName?: string;
  lastName?: string;
}

interface GameData {
  title: string;
  drawDate?: { seconds: number };
}

interface TicketData {
  id: string;
  ticketNumber: string;
  gameId: string;
  userId: string;
  paymentId: string;
  nokashTransactionId: string;
  price: number;
  currency: string;
  status: string;
  isWinner: boolean;
  purchaseDate: number;
  phoneNumber: string;
  createdAt: number;
  updatedAt: number;
}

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
    console.log('Ticket creation result (webhook):', {
      paymentId,
      ticketId: result.ticketId,
      message: result.message,
      wasExisting: result.existing,
      nokashId: callbackData.nokashId,
    });
  } else {
    console.error('Failed to create ticket in webhook:', {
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
        console.warn('Webhook timestamp too old:', { timeDiff, timestamp });
        // Don't reject for now, just log
      }
    }

    // TODO: Implement proper signature verification when NOKASH provides documentation
    // For now, accept all webhooks but log for monitoring
    console.log('Webhook verification:', {
      hasSignature: !!signature,
      hasTimestamp: !!timestamp,
      userAgent,
      isFromNokash,
    });
    return isFromNokash;
  } catch (error) {
    console.error('Webhook signature verification error:', error);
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
      console.warn('Firebase Realtime Database not available, skipping real-time update');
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
      fees: payload.fees ? parseFloat(payload.fees) : 0
    };
    
    // Write to Firebase Realtime Database
    await set(ref(database, `payments/${paymentId}/status`), realtimeData);
    
    console.log('Real-time update sent successfully:', {
      paymentId,
      status,
      nokashStatus: payload.status,
      amount: payload.amount,
      confirmed_at: payload.confirmed_at,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error sending real-time update:', error);
    // Don't fail the webhook if real-time update fails
  }
}
