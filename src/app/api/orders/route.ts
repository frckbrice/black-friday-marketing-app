import { adminAuth } from '@/lib/firebase/admin';
import { db } from '@/lib/firebase/config';
import { firestoreService } from '@/lib/firebase/services';
import { emailService } from '@/lib/services/emailService';
// Payment integration removed - using existing NOKASH system
import { apiLogger } from '@/lib/utils/logger';
import { generateOrderNumber } from '@/lib/utils/order-utils';
import { Order, OrderItem } from '@/types';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

// Validation schemas
const createOrderSchema = z.object({
  shopId: z.string().min(1, 'Shop ID is required'),
  shopName: z.string().min(1, 'Shop name is required'),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        productName: z.string().min(1),
        productImage: z.string().url(),
        quantity: z.number().min(1),
        price: z.number().min(0),
        size: z.string().optional(),
        description: z.string().optional(),
      })
    )
    .min(1, 'At least one item is required'),
  deliveryMethodId: z.string().min(1, 'Delivery method is required'),
  deliveryAddressId: z.string().optional(),
  paymentMethod: z.enum([
    'MTN_MOMO',
    'ORANGE_MONEY',
    'CREDIT_CARD',
    'PAYPAL',
    'STRIPE',
  ]),
  customerPhone: z.string().optional(),
  customerEmail: z.string().email().optional(),
});

const getOrdersSchema = z.object({
  userId: z.string().optional(),
  shopId: z.string().optional(),
  status: z.string().optional(),
  page: z.string().optional(),
  limit: z.string().optional(),
});

export async function POST(request: NextRequest) {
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
    const validatedData = createOrderSchema.parse(body);

    // Get delivery method details
    const deliveryMethodDoc = await getDoc(
      doc(db, 'deliveryMethods', validatedData.deliveryMethodId)
    );
    if (!deliveryMethodDoc.exists()) {
      return NextResponse.json(
        { error: 'Delivery method not found' },
        { status: 404 }
      );
    }
    const deliveryMethod = {
      id: deliveryMethodDoc.id,
      ...deliveryMethodDoc.data(),
    };

    // Get delivery address if provided
    let deliveryAddress = null;
    if (validatedData.deliveryAddressId) {
      const addressDoc = await getDoc(
        doc(db, 'addresses', validatedData.deliveryAddressId)
      );
      if (addressDoc.exists()) {
        deliveryAddress = { id: addressDoc.id, ...addressDoc.data() };
      }
    }

    // Calculate order totals
    const subtotal = validatedData.items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
    const deliveryFee = (deliveryMethod as any)?.price || 0;
    const tax = subtotal * 0.1; // 10% tax
    const total = subtotal + deliveryFee + tax;

    // Generate order number
    const orderNumber = generateOrderNumber();

    // Create order items
    const orderItems: OrderItem[] = validatedData.items.map((item, index) => ({
      id: `item-${Date.now()}-${index}`,
      productId: item.productId,
      productName: item.productName,
      name: item.productName, // Use productName as name
      description: item.description || '', // Add description or empty string
      productImage: item.productImage,
      quantity: item.quantity,
      price: item.price,
      totalPrice: item.price * item.quantity,
      size: item.size,
    }));

    // Create order object
    const orderData = {
      userId: decodedToken.uid,
      shopId: validatedData.shopId,
      shopName: validatedData.shopName,
      status: 'PENDING' as const,
      items: orderItems,
      subtotal,
      deliveryFee,
      shippingCost: deliveryFee,
      tax,
      taxAmount: tax,
      discountAmount: 0,
      total,
      totalAmount: total,
      currency: 'XAF',
      deliveryMethodId: validatedData.deliveryMethodId,
      shippingMethod: (deliveryMethod as any)?.name || 'Standard Delivery',
      deliveryAddress: deliveryAddress
        ? {
            id: (deliveryAddress as any)?.id || '',
            userId: (deliveryAddress as any)?.userId || '',
            type: (deliveryAddress as any)?.type || 'HOME',
            isDefault: (deliveryAddress as any)?.isDefault || false,
            fullName: (deliveryAddress as any)?.fullName || '',
            phoneNumber: (deliveryAddress as any)?.phoneNumber || '',
            streetAddress: (deliveryAddress as any)?.streetAddress || '',
            city: (deliveryAddress as any)?.city || '',
            state: (deliveryAddress as any)?.state || '',
            postalCode: (deliveryAddress as any)?.postalCode || '',
            country: (deliveryAddress as any)?.country || '',
            instructions: (deliveryAddress as any)?.instructions || '',
            createdAt: (deliveryAddress as any)?.createdAt || Date.now(),
            updatedAt: (deliveryAddress as any)?.updatedAt || Date.now(),
          }
        : undefined,
      shippingAddress: deliveryAddress
        ? {
            id: (deliveryAddress as any)?.id || '',
            userId: (deliveryAddress as any)?.userId || '',
            type: (deliveryAddress as any)?.type || 'HOME',
            isDefault: (deliveryAddress as any)?.isDefault || false,
            fullName: (deliveryAddress as any)?.fullName || '',
            phoneNumber: (deliveryAddress as any)?.phoneNumber || '',
            streetAddress: (deliveryAddress as any)?.streetAddress || '',
            city: (deliveryAddress as any)?.city || '',
            state: (deliveryAddress as any)?.state || '',
            postalCode: (deliveryAddress as any)?.postalCode || '',
            country: (deliveryAddress as any)?.country || '',
            instructions: (deliveryAddress as any)?.instructions || '',
            createdAt: (deliveryAddress as any)?.createdAt || Date.now(),
            updatedAt: (deliveryAddress as any)?.updatedAt || Date.now(),
          }
        : undefined,
      paymentMethod: validatedData.paymentMethod,
      paymentStatus: 'PENDING' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      estimatedDeliveryDate: new Date(
        Date.now() +
          ((deliveryMethod as any)?.estimatedDays || 7) * 24 * 60 * 60 * 1000
      ),
      orderNumber,
    };

    // Save order to Firestore (Firebase will generate the ID)
    const docRef = await addDoc(collection(db, 'orders'), orderData);
    const orderId = docRef.id;

    // Payment will be processed separately via NOKASH system

    // Create the complete order object to return
    const newOrder: Order = {
      id: orderId,
      ...orderData,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      estimatedDeliveryDate:
        Date.now() +
        ((deliveryMethod as any)?.estimatedDays || 7) * 24 * 60 * 60 * 1000,
      paymentStatus: 'PENDING' as const,
      deliveryMethod: {
        id: deliveryMethod.id,
        name: (deliveryMethod as any)?.name || 'Standard Delivery',
        description:
          (deliveryMethod as any)?.description || 'Standard delivery service',
        price: (deliveryMethod as any)?.price || 0,
        currency: (deliveryMethod as any)?.currency || 'XAF',
        estimatedDays: (deliveryMethod as any)?.estimatedDays || 7,
        type: (deliveryMethod as any)?.type || 'STANDARD',
        isAvailable: (deliveryMethod as any)?.isAvailable ?? true,
      },
    };

    // Send confirmation email (async)
    try {
      if (decodedToken.email) {
        await emailService.sendOrderConfirmationEmail(decodedToken.email, {
          orderId: newOrder.id,
          customerName: (deliveryAddress as any)?.fullName || 'Customer',
          items: newOrder.items.map(item => ({
            name: item.productName,
            quantity: item.quantity,
            price: item.price,
            imageUrl: item.productImage,
          })),
          totalAmount: newOrder.total,
          currency: 'XAF',
          orderDate: new Date(newOrder.createdAt).toLocaleDateString(),
          deliveryDate: newOrder.estimatedDeliveryDate
            ? new Date(newOrder.estimatedDeliveryDate).toLocaleDateString()
            : undefined,
          shippingAddress: deliveryAddress
            ? `${(deliveryAddress as any)?.street}, ${(deliveryAddress as any)?.city}`
            : undefined,
        });
      }
    } catch (emailError) {
      apiLogger.error('Failed to send order confirmation email:', emailError);
    }

    // Create notification for user (async)
    try {
      await firestoreService.createNotification({
        userId: decodedToken.uid,
        type: 'ORDER_CREATED',
        title: 'Order Confirmed',
        message: `Your order #${orderNumber} has been confirmed and is being processed.`,
        data: { orderId, orderNumber },
      });
    } catch (notificationError) {
      apiLogger.error(
        'Failed to create order notification:',
        notificationError
      );
    }

    return NextResponse.json(
      {
        success: true,
        order: newOrder,
        message:
          'Order created successfully. Payment can be initiated separately.',
      },
      { status: 201 }
    );
  } catch (error) {
    apiLogger.error('Order creation error:', error);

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
        error: 'Failed to create order',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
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
    const userDoc = await getDoc(doc(db, 'users', decodedToken.uid!));
    if (!userDoc.exists()) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    const userData = userDoc.data();

    const { searchParams } = new URL(request.url);
    const queryParams = {
      userId: searchParams.get('userId') || undefined,
      shopId: searchParams.get('shopId') || undefined,
      status: searchParams.get('status') || undefined,
      page: searchParams.get('page') || '1',
      limit: searchParams.get('limit') || '10',
    };

    const validatedParams = getOrdersSchema.parse(queryParams);

    const pageNumber = parseInt(validatedParams.page!);
    const limitNumber = parseInt(validatedParams.limit!);
    const offset = (pageNumber - 1) * limitNumber;

    // Build Firestore query
    let ordersQuery = query(collection(db, 'orders'));

    // Apply filters based on user role and parameters
    const userRole = userData.role || 'USER';
    if (userRole === 'USER') {
      // Users can only see their own orders
      ordersQuery = query(
        ordersQuery,
        where('userId', '==', decodedToken.uid!)
      );
    } else if (userRole === 'VENDOR' && validatedParams.shopId) {
      // Vendors can see orders for their shops
      ordersQuery = query(
        ordersQuery,
        where('shopId', '==', validatedParams.shopId!)
      );
    } else if (userRole === 'ADMIN') {
      // Admins can see all orders, apply optional filters
      if (validatedParams.userId) {
        ordersQuery = query(
          ordersQuery,
          where('userId', '==', validatedParams.userId!)
        );
      }
      if (validatedParams.shopId) {
        ordersQuery = query(
          ordersQuery,
          where('shopId', '==', validatedParams.shopId!)
        );
      }
    } else {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (validatedParams.status) {
      ordersQuery = query(
        ordersQuery,
        where('status', '==', validatedParams.status)
      );
    }

    // Add ordering and pagination
    ordersQuery = query(
      ordersQuery,
      orderBy('createdAt', 'desc'),
      limit(limitNumber)
    );

    const snapshot = await getDocs(ordersQuery);
    const orders = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toMillis() || Date.now(),
      updatedAt: doc.data().updatedAt?.toMillis() || Date.now(),
      estimatedDeliveryDate:
        doc.data().estimatedDeliveryDate?.toMillis() || null,
      actualDeliveryDate: doc.data().actualDeliveryDate?.toMillis() || null,
    }));

    // Get total count for pagination (simplified - in production you might want a separate count query)
    const total = orders.length; // This is approximate, you might want to implement proper counting

    return NextResponse.json({
      success: true,
      orders,
      pagination: {
        page: pageNumber,
        limit: limitNumber,
        total,
        pages: Math.ceil(total / limitNumber),
      },
    });
  } catch (error) {
    apiLogger.error('Get orders error:', error);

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
        error: 'Failed to get orders',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
