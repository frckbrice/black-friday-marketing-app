import { adminAuth } from '@/lib/firebase/admin';
import { db } from '@/lib/firebase/config';
import { firestoreService } from '@/lib/firebase/services';
import { emailService } from '@/lib/services/emailService';
import { apiLogger } from '@/lib/utils/logger';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

// Validation schemas
const updateOrderSchema = z.object({
  status: z
    .enum(['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'])
    .optional(),
  trackingNumber: z.string().optional(),
  estimatedDeliveryDate: z.number().optional(),
  actualDeliveryDate: z.number().optional(),
  notes: z.string().optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const { orderId } = await params;
  try {
    // Verify Firebase authentication
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Missing authorization token' },
        { status: 401 }
      );
    }

    const token = authHeader.split('Bearer ')[1];
    let decodedToken;

    try {
      decodedToken = await adminAuth.verifyIdToken(token);
    } catch {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    // Get user data to check role
    const userDoc = await getDoc(doc(db, 'users', decodedToken.uid));
    if (!userDoc.exists()) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    const userData = userDoc.data();

    // Get order document
    const orderDoc = await getDoc(doc(db, 'orders', orderId));

    if (!orderDoc.exists()) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const orderData = orderDoc.data();
    const userRole = userData.role || 'USER';

    // Check authorization based on user role
    if (userRole === 'USER' && orderData.userId !== decodedToken.uid) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (userRole === 'VENDOR') {
      // Vendor can only see orders for their shops
      const vendorShopsQuery = query(
        collection(db, 'shops'),
        where('ownerId', '==', decodedToken.uid)
      );
      const vendorShops = await getDocs(vendorShopsQuery);
      const vendorShopIds = vendorShops.docs.map(doc => doc.id);

      if (!vendorShopIds.includes(orderData.shopId)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    }

    // Transform order data
    const order = {
      id: orderDoc.id,
      ...orderData,
      createdAt: orderData.createdAt?.toMillis() || Date.now(),
      updatedAt: orderData.updatedAt?.toMillis() || Date.now(),
      estimatedDeliveryDate:
        orderData.estimatedDeliveryDate?.toMillis() || null,
      actualDeliveryDate: orderData.actualDeliveryDate?.toMillis() || null,
    };

    return NextResponse.json({ success: true, order });
  } catch (error) {
    apiLogger.error('Get order error:', error);
    return NextResponse.json(
      {
        error: 'Failed to get order',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const { orderId } = await params;
  try {
    // Verify Firebase authentication
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Missing authorization token' },
        { status: 401 }
      );
    }

    const token = authHeader.split('Bearer ')[1];
    let decodedToken;

    try {
      decodedToken = await adminAuth.verifyIdToken(token);
    } catch {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = updateOrderSchema.parse(body);

    // Get current order
    const orderDoc = await getDoc(doc(db, 'orders', orderId));
    if (!orderDoc.exists()) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const currentOrder = orderDoc.data();

    // Get user data to check role
    const userDoc = await getDoc(doc(db, 'users', decodedToken.uid));
    if (!userDoc.exists()) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    const userData = userDoc.data();
    const userRole = userData.role || 'USER';

    // Check authorization based on user role
    if (userRole === 'USER') {
      // Users can only cancel their own orders and only if pending
      if (validatedData.status && validatedData.status !== 'CANCELLED') {
        return NextResponse.json(
          { error: 'Users can only cancel orders' },
          { status: 403 }
        );
      }
      if (currentOrder.userId !== decodedToken.uid) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      if (
        currentOrder.status === 'SHIPPED' ||
        currentOrder.status === 'DELIVERED'
      ) {
        return NextResponse.json(
          { error: 'Cannot cancel shipped or delivered orders' },
          { status: 400 }
        );
      }
    } else if (userRole === 'VENDOR') {
      // Vendors can update orders for their shops
      const vendorShopsQuery = query(
        collection(db, 'shops'),
        where('ownerId', '==', decodedToken.uid)
      );
      const vendorShops = await getDocs(vendorShopsQuery);
      const vendorShopIds = vendorShops.docs.map(doc => doc.id);

      if (!vendorShopIds.includes(currentOrder.shopId)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    }
    // Admins can update any order (no additional checks needed)

    // Prepare update data
    const updateData: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };

    if (validatedData.status) {
      updateData.status = validatedData.status;

      // Set delivery date if status is DELIVERED
      if (
        validatedData.status === 'DELIVERED' &&
        !validatedData.actualDeliveryDate
      ) {
        updateData.actualDeliveryDate = new Date();
      }
    }

    if (validatedData.trackingNumber) {
      updateData.trackingNumber = validatedData.trackingNumber;
    }

    if (validatedData.estimatedDeliveryDate) {
      updateData.estimatedDeliveryDate = new Date(
        validatedData.estimatedDeliveryDate
      );
    }

    if (validatedData.actualDeliveryDate) {
      updateData.actualDeliveryDate = new Date(
        validatedData.actualDeliveryDate
      );
    }

    if (validatedData.notes) {
      updateData.notes = validatedData.notes;
    }

    // Update order in Firestore
    await updateDoc(doc(db, 'orders', orderId), updateData);

    // Get updated order
    const updatedOrderDoc = await getDoc(doc(db, 'orders', orderId));
    const updatedOrderData = updatedOrderDoc.data();

    const updatedOrder = {
      id: orderId,
      ...updatedOrderData,
      createdAt: updatedOrderData?.createdAt?.toMillis() || Date.now(),
      updatedAt: updatedOrderData?.updatedAt?.toMillis() || Date.now(),
      estimatedDeliveryDate:
        updatedOrderData?.estimatedDeliveryDate?.toMillis() || null,
      actualDeliveryDate:
        updatedOrderData?.actualDeliveryDate?.toMillis() || null,
    };

    // Send notifications and emails for status changes
    if (validatedData.status) {
      try {
        // Get user email for notifications
        const userDoc = await getDoc(doc(db, 'users', currentOrder.userId));
        const userEmail = userDoc.data()?.email;

        // Create notification
        await firestoreService.createNotification({
          userId: currentOrder.userId,
          type: 'ORDER_STATUS_UPDATED',
          title: 'Order Status Updated',
          message: `Your order #${currentOrder.orderNumber} status has been updated to ${validatedData.status}.`,
          data: {
            orderId,
            orderNumber: currentOrder.orderNumber,
            status: validatedData.status,
          },
          timestamp: Date.now(),
        });

        // Send status update email
        if (userEmail) {
          await emailService.sendOrderStatusUpdateEmail(userEmail, {
            orderId: updatedOrder.id,
            customerName: currentOrder.deliveryAddress?.fullName || 'Customer',
            status: validatedData.status.toLowerCase() as
              | 'shipped'
              | 'delivered'
              | 'cancelled'
              | 'processing',
            trackingNumber: validatedData.trackingNumber,
            estimatedDelivery: updatedOrder.estimatedDeliveryDate
              ? new Date(
                  updatedOrder.estimatedDeliveryDate
                ).toLocaleDateString()
              : undefined,
          });
        }
      } catch (notificationError) {
        apiLogger.error(
          'Failed to send order update notifications:',
          notificationError
        );
      }
    }

    return NextResponse.json({ success: true, order: updatedOrder });
  } catch (error) {
    apiLogger.error('Update order error:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: 'Validation error',
          details: error.issues,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        error: 'Failed to update order',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const { orderId } = await params;
  try {
    // Verify Firebase authentication
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Missing authorization token' },
        { status: 401 }
      );
    }

    const token = authHeader.split('Bearer ')[1];
    let decodedToken;

    try {
      decodedToken = await adminAuth.verifyIdToken(token);
    } catch {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    // Get user data to check role
    const userDoc = await getDoc(doc(db, 'users', decodedToken.uid));
    if (!userDoc.exists()) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    const userData = userDoc.data();
    const userRole = userData.role || 'USER';

    // Only admins can delete orders
    if (userRole !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Get order to check if it exists
    const orderDoc = await getDoc(doc(db, 'orders', orderId));
    if (!orderDoc.exists()) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Instead of actually deleting, mark as deleted (soft delete)
    await updateDoc(doc(db, 'orders', orderId), {
      deleted: true,
      deletedAt: serverTimestamp(),
      deletedBy: decodedToken.uid,
      updatedAt: serverTimestamp(),
    });

    return NextResponse.json({
      success: true,
      message: 'Order deleted successfully',
    });
  } catch (error) {
    apiLogger.error('Delete order error:', error);
    return NextResponse.json(
      {
        error: 'Failed to delete order',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
