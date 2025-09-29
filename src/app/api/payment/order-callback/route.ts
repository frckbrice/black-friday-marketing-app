import { db } from '@/lib/firebase/config';
import { doc, getDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { NextRequest, NextResponse } from 'next/server';

/**
 * Order Payment Callback Handler
 *
 * Handles payment callbacks specifically for orders
 * - Updates order status to confirmed
 * - Redirects to order success page
 * - Maintains separation from game/product payment logic
 */

interface OrderPaymentCallback {
  orderId: string;
  status: 'SUCCESS' | 'FAILED' | 'CANCELLED' | 'PENDING';
  transactionId?: string;
  amount?: string;
  phone?: string;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const orderId = searchParams.get('orderId');
    const status = searchParams.get('status');
    const transactionId = searchParams.get('transactionId');
    const amount = searchParams.get('amount');
    const phone = searchParams.get('phone');

    console.log('Order payment callback received:', {
      orderId,
      status,
      transactionId,
      amount,
      phone: phone ? phone.substring(0, 6) + '***' : null,
    });

    if (!orderId || !status) {
      console.error('Missing required parameters for order callback');
      return NextResponse.redirect(
        '/payment/success?status=failed&error=missing_parameters'
      );
    }

    // Get order from database
    const orderDoc = await getDoc(doc(db, 'orders', orderId));

    if (!orderDoc.exists()) {
      console.error('Order not found:', orderId);
      return NextResponse.redirect(
        '/payment/success?status=failed&error=order_not_found'
      );
    }

    const orderData = orderDoc.data();

    // Update order status based on payment result
    if (status === 'SUCCESS' || status === 'success') {
      try {
        await updateDoc(doc(db, 'orders', orderId), {
          status: 'CONFIRMED',
          paymentStatus: 'PAID',
          paymentTransactionId: transactionId,
          completedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        console.log('Order payment confirmed:', {
          orderId,
          transactionId,
          amount,
        });

        // Redirect to success page with order details
        const baseUrl =
          process.env.APP_URL ||
          process.env.NEXT_PUBLIC_APP_URL ||
          'http://localhost:3000';
        const successUrl = `${baseUrl}/payment/success?status=success&orderId=${orderId}&transactionId=${transactionId}&amount=${amount}`;
        return NextResponse.redirect(successUrl);
      } catch (error) {
        console.error('Failed to update order status:', error);
        return NextResponse.redirect(
          '/payment/success?status=failed&error=update_failed'
        );
      }
    } else {
      // Payment failed or cancelled
      try {
        await updateDoc(doc(db, 'orders', orderId), {
          status: 'CANCELLED',
          paymentStatus: 'FAILED',
          updatedAt: serverTimestamp(),
        });

        console.log('Order payment failed:', {
          orderId,
          status,
          transactionId,
        });

        // Redirect to failure page
        const baseUrl =
          process.env.APP_URL ||
          process.env.NEXT_PUBLIC_APP_URL ||
          'http://localhost:3000';
        const failureUrl = `${baseUrl}/payment/success?status=failed&orderId=${orderId}&transactionId=${transactionId}`;
        return NextResponse.redirect(failureUrl);
      } catch (error) {
        console.error('Failed to update order status for failure:', error);
        return NextResponse.redirect(
          '/payment/success?status=failed&error=update_failed'
        );
      }
    }
  } catch (error) {
    console.error('Order payment callback error:', error);
    return NextResponse.redirect(
      '/payment/success?status=failed&error=callback_error'
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { orderId, status, transactionId, amount, phone } = body;

    console.log('Order payment webhook received:', {
      orderId,
      status,
      transactionId,
      amount,
      phone: phone ? phone.substring(0, 6) + '***' : null,
    });

    if (!orderId || !status) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required parameters',
        },
        { status: 400 }
      );
    }

    // Get order from database
    const orderDoc = await getDoc(doc(db, 'orders', orderId));

    if (!orderDoc.exists()) {
      return NextResponse.json(
        {
          success: false,
          error: 'Order not found',
        },
        { status: 404 }
      );
    }

    // Update order status based on payment result
    if (status === 'SUCCESS' || status === 'success') {
      await updateDoc(doc(db, 'orders', orderId), {
        status: 'CONFIRMED',
        paymentStatus: 'PAID',
        paymentTransactionId: transactionId,
        completedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      console.log('Order payment confirmed via webhook:', {
        orderId,
        transactionId,
        amount,
      });
    } else {
      await updateDoc(doc(db, 'orders', orderId), {
        status: 'CANCELLED',
        paymentStatus: 'FAILED',
        updatedAt: serverTimestamp(),
      });

      console.log('Order payment failed via webhook:', {
        orderId,
        status,
        transactionId,
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Order payment status updated',
      orderId,
      status,
    });
  } catch (error) {
    console.error('Order payment webhook error:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Webhook processing failed',
      },
      { status: 500 }
    );
  }
}
