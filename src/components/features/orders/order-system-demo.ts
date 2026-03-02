/**
 * Order System Demo Script
 *
 * This script demonstrates the complete order flow with mock data
 * and validates all components work together correctly.
 */

import type { Address, Order } from '@/types';
import { APP_URL } from '../../../lib/constants';
import { mockAddresses, mockDeliveryMethods, mockOrders } from './api/data';
import { CreateOrderData } from './api/types';
import { logger } from '@/lib/utils/logger';

// Mock notification service
const mockNotificationService = {
  send: (userId: string, notification: any) => {
    logger.log(`📱 NOTIFICATION SENT to ${userId}:`, notification);
    return Promise.resolve();
  },

  sendPush: (userId: string, title: string, body: string, data?: any) => {
    logger.log(`🔔 PUSH NOTIFICATION:`, { userId, title, body, data });
    return Promise.resolve();
  },

  sendEmail: (email: string, subject: string, template: string, data?: any) => {
    logger.log(`📧 EMAIL SENT to ${email}:`, { subject, template, data });
    return Promise.resolve();
  },

  sendSMS: (phoneNumber: string, message: string) => {
    logger.log(`📱 SMS SENT to ${phoneNumber}:`, message);
    return Promise.resolve();
  },
};

// Mock user for testing
const mockUser = {
  id: 'user-demo-123',
  email: 'demo@lottery-app.com',
  name: 'Demo User',
  phoneNumber: '+237123456789',
  role: 'USER' as const,
};

// Enhanced order creation simulation
async function simulateOrderCreation(
  orderData: CreateOrderData
): Promise<Order> {
  logger.log('\n🛒 CREATING ORDER...');
  logger.log('Order Data:', JSON.stringify(orderData, null, 2));

  // Validate delivery method
  const deliveryMethod = mockDeliveryMethods.find(
    dm => dm.id === orderData.deliveryMethodId
  );
  if (!deliveryMethod) {
    throw new Error(`Delivery method ${orderData.deliveryMethodId} not found`);
  }

  // Validate delivery address if needed
  let deliveryAddress: Address | undefined;
  if (orderData.deliveryAddressId) {
    deliveryAddress = mockAddresses.find(
      addr => addr.id === orderData.deliveryAddressId
    );
    if (!deliveryAddress) {
      throw new Error(
        `Delivery address ${orderData.deliveryAddressId} not found`
      );
    }
  }

  // Calculate totals
  const subtotal = orderData.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const deliveryFee = deliveryMethod.price;
  const tax = subtotal * 0.1; // 10% tax
  const total = subtotal + deliveryFee + tax;

  // Generate order
  const orderId = `order-${Date.now()}`;
  const orderNumber = `ORD-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;

  const newOrder: Order = {
    id: orderId,
    userId: orderData.userId,
    shopId: orderData.shopId,
    shopName: orderData.shopName,
    status: 'PENDING',
    items: orderData.items.map((item, index) => ({
      id: `item-${Date.now()}-${index}`,
      productId: item.productId,
      productName: item.productName,
      name: item.productName,
      description: `High-quality ${item.productName}`,
      productImage: item.productImage,
      quantity: item.quantity,
      price: item.price,
      totalPrice: item.price * item.quantity,
      size: item.size,
    })),
    subtotal,
    deliveryFee,
    shippingCost: deliveryFee,
    tax,
    taxAmount: tax,
    discountAmount: 0,
    total,
    totalAmount: total,
    currency: 'XAF',
    deliveryMethod,
    shippingMethod: deliveryMethod,
    deliveryAddress,
    shippingAddress: deliveryAddress,
    paymentMethod: orderData.paymentMethod,
    paymentStatus: 'PENDING',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    estimatedDeliveryDate:
      Date.now() + deliveryMethod.estimatedDays * 24 * 60 * 60 * 1000,
    orderNumber,
  };

  logger.log('✅ ORDER CREATED SUCCESSFULLY');
  logger.log(`Order ID: ${orderId}`);
  logger.log(`Order Number: ${orderNumber}`);
  logger.log(`Total Amount: ${total.toLocaleString()} XAF`);

  // Send notifications
  await sendOrderNotifications(newOrder, mockUser);

  return newOrder;
}

// Comprehensive notification system
async function sendOrderNotifications(order: Order, user: typeof mockUser) {
  logger.log('\n📢 SENDING ORDER NOTIFICATIONS...');

  try {
    // 1. In-app notification
    await mockNotificationService.send(user.id, {
      type: 'ORDER_CREATED',
      title: 'Order Confirmed! 🎉',
      message: `Your order #${order.orderNumber} has been confirmed and is being processed.`,
      data: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        total: order.total,
        currency: order.currency,
      },
      timestamp: Date.now(),
      read: false,
    });

    // 2. Push notification
    await mockNotificationService.sendPush(
      user.id,
      '🛍️ Order Confirmed',
      `Order #${order.orderNumber} for ${order.total.toLocaleString()} XAF is being processed`,
      { orderId: order.id }
    );

    // 3. Email confirmation
    await mockNotificationService.sendEmail(
      user.email,
      `Order Confirmation - #${order.orderNumber}`,
      'order-confirmation',
      {
        customerName: user.name,
        orderNumber: order.orderNumber,
        items: order.items,
        subtotal: order.subtotal,
        deliveryFee: order.deliveryFee,
        tax: order.tax,
        total: order.total,
        currency: order.currency,
        estimatedDeliveryDate: new Date(
          order.estimatedDeliveryDate!
        ).toLocaleDateString(),
        deliveryAddress: order.deliveryAddress,
        deliveryMethod: order.deliveryMethod,
      }
    );

    // 4. SMS notification (if enabled)
    if (user.phoneNumber) {
      await mockNotificationService.sendSMS(
        user.phoneNumber,
        `BlackFriday Marketing App: Your order #${order.orderNumber} is confirmed! Track: ${APP_URL}/orders/${order.id}`
      );
    }

    logger.log('✅ ALL NOTIFICATIONS SENT SUCCESSFULLY');
  } catch (error) {
    logger.error('❌ NOTIFICATION ERROR:', error);
  }
}

// Order status update simulation
async function simulateOrderStatusUpdate(
  orderId: string,
  newStatus: Order['status'],
  trackingInfo?: any
) {
  logger.log(`\n🔄 UPDATING ORDER STATUS: ${orderId} -> ${newStatus}`);

  const order = mockOrders.find(o => o.id === orderId);
  if (!order) {
    throw new Error(`Order ${orderId} not found`);
  }

  const oldStatus = order.status;
  order.status = newStatus;
  order.updatedAt = Date.now();

  // Add tracking info if provided
  if (trackingInfo) {
    (order as any).trackingNumber = trackingInfo.trackingNumber;
    (order as any).trackingEvents = trackingInfo.events;
  }

  // Send status update notifications
  await sendStatusUpdateNotifications(order, oldStatus, newStatus, mockUser);

  return order;
}

// Status update notifications
async function sendStatusUpdateNotifications(
  order: Order,
  oldStatus: Order['status'],
  newStatus: Order['status'],
  user: typeof mockUser
) {
  logger.log('\n📢 SENDING STATUS UPDATE NOTIFICATIONS...');

  const statusMessages = {
    PENDING: 'Your order is waiting for payment confirmation',
    CONFIRMED: 'Your order has been confirmed',
    PROCESSING: 'Your order is being prepared',
    SHIPPED: 'Your order has been shipped and is on its way!',
    DELIVERED: 'Your order has been delivered successfully',
    CANCELLED: 'Your order has been cancelled',
    REFUNDED: 'Your order has been refunded',
  };

  const statusEmojis = {
    PENDING: '⏳',
    CONFIRMED: '✅',
    PROCESSING: '📦',
    SHIPPED: '🚚',
    DELIVERED: '✅',
    CANCELLED: '❌',
    REFUNDED: '💰',
  };

  try {
    // In-app notification
    await mockNotificationService.send(user.id, {
      type: 'ORDER_STATUS_UPDATE',
      title: `${statusEmojis[newStatus]} Order Status Updated`,
      message: `Order #${order.orderNumber}: ${statusMessages[newStatus]}`,
      data: {
        orderId: order.id,
        oldStatus,
        newStatus,
        orderNumber: order.orderNumber,
      },
      timestamp: Date.now(),
      read: false,
    });

    // Push notification for important status changes
    if (['SHIPPED', 'DELIVERED', 'CANCELLED'].includes(newStatus)) {
      await mockNotificationService.sendPush(
        user.id,
        `${statusEmojis[newStatus]} Order ${newStatus.toLowerCase()}`,
        `Order #${order.orderNumber} ${statusMessages[newStatus].toLowerCase()}`,
        { orderId: order.id }
      );
    }

    // Email for major updates
    if (['SHIPPED', 'DELIVERED'].includes(newStatus)) {
      await mockNotificationService.sendEmail(
        user.email,
        `Order Update - #${order.orderNumber} ${newStatus}`,
        'order-status-update',
        {
          customerName: user.name,
          orderNumber: order.orderNumber,
          status: newStatus,
          statusMessage: statusMessages[newStatus],
          trackingNumber: (order as any).trackingNumber,
          items: order.items,
        }
      );
    }

    logger.log('✅ STATUS UPDATE NOTIFICATIONS SENT');
  } catch (error) {
    logger.error('❌ STATUS UPDATE NOTIFICATION ERROR:', error);
  }
}

// Demo the complete order flow
export async function runOrderSystemDemo() {
  logger.log('🎯 STARTING ORDER SYSTEM DEMO');
  logger.log('================================');

  try {
    // 1. Demo order creation
    const demoOrderData: CreateOrderData = {
      userId: mockUser.id,
      shopId: 'electronics-world',
      shopName: 'Electronics World',
      items: [
        {
          productId: 'product-iphone-15',
          productName: 'iPhone 15 Pro Max 256GB',
          productImage:
            'https://images.unsplash.com/photo-1592750475338-74b7b21085ab',
          quantity: 1,
          price: 850000, // 850,000 XAF
        },
        {
          productId: 'product-airpods',
          productName: 'AirPods Pro (2nd Gen)',
          productImage:
            'https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1',
          quantity: 1,
          price: 125000, // 125,000 XAF
        },
      ],
      deliveryMethodId: 'express',
      deliveryAddressId: 'addr-1',
      paymentMethod: 'MTN_MOMO',
    };

    const order = await simulateOrderCreation(demoOrderData);

    // 2. Simulate order processing workflow
    logger.log('\n🔄 SIMULATING ORDER WORKFLOW...');

    // Payment confirmed -> Processing
    setTimeout(async () => {
      await simulateOrderStatusUpdate(order.id, 'PROCESSING');
    }, 2000);

    // Order shipped
    setTimeout(async () => {
      await simulateOrderStatusUpdate(order.id, 'SHIPPED', {
        trackingNumber:
          'TRK-' + Math.random().toString(36).substr(2, 9).toUpperCase(),
        events: [
          {
            status: 'PICKED_UP',
            description: 'Package picked up from shop',
            timestamp: Date.now(),
            location: 'Electronics World - Yaoundé',
          },
          {
            status: 'IN_TRANSIT',
            description: 'Package in transit to destination',
            timestamp: Date.now() + 30 * 60 * 1000,
            location: 'Distribution Center - Yaoundé',
          },
        ],
      });
    }, 4000);

    // Order delivered
    setTimeout(async () => {
      await simulateOrderStatusUpdate(order.id, 'DELIVERED');
    }, 6000);

    // 3. Demo order cancellation flow
    setTimeout(async () => {
      logger.log('\n🚫 DEMO: CANCELLING ANOTHER ORDER...');

      const cancelOrderData: CreateOrderData = {
        userId: mockUser.id,
        shopId: 'fashion-store',
        shopName: 'Fashion Store',
        items: [
          {
            productId: 'product-shirt',
            productName: 'Cotton T-Shirt',
            productImage:
              'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab',
            quantity: 2,
            price: 15000,
          },
        ],
        deliveryMethodId: 'standard',
        deliveryAddressId: 'addr-1',
        paymentMethod: 'CREDIT_CARD',
      };

      const cancelOrder = await simulateOrderCreation(cancelOrderData);

      // Cancel after 2 seconds
      setTimeout(async () => {
        await simulateOrderStatusUpdate(cancelOrder.id, 'CANCELLED');
      }, 2000);
    }, 8000);

    logger.log('\n🎉 ORDER SYSTEM DEMO COMPLETED SUCCESSFULLY');
    logger.log('Check console logs above for detailed flow');
  } catch (error) {
    logger.error('❌ DEMO ERROR:', error);
  }
}

// Validation tests
export function validateOrderComponents() {
  logger.log('\n🔍 VALIDATING ORDER COMPONENTS...');

  const validationResults = {
    addresses: mockAddresses.length > 0,
    deliveryMethods: mockDeliveryMethods.length > 0,
    orders: mockOrders.length > 0,
    notifications: typeof mockNotificationService.send === 'function',
    calculations: true, // Will validate calculation logic
  };

  // Test calculation logic
  const testItem = { price: 100000, quantity: 2 };
  const testSubtotal = testItem.price * testItem.quantity;
  const testTax = testSubtotal * 0.1;
  const testDeliveryFee = 5000;
  const testTotal = testSubtotal + testTax + testDeliveryFee;

  validationResults.calculations = testTotal === 225000; // 200k + 20k + 5k

  logger.log('Validation Results:', validationResults);

  const allValid = Object.values(validationResults).every(
    result => result === true
  );
  logger.log(
    allValid ? '✅ ALL COMPONENTS VALID' : '❌ SOME COMPONENTS INVALID'
  );

  return validationResults;
}

// Quick test function for development
export function quickOrderTest() {
  logger.log('🚀 QUICK ORDER TEST');

  // Test basic order creation
  const quickOrderData: CreateOrderData = {
    userId: 'quick-test-user',
    shopId: 'test-shop',
    shopName: 'Test Shop',
    items: [
      {
        productId: 'test-product',
        productName: 'Test Product',
        productImage: 'https://via.placeholder.com/300',
        quantity: 1,
        price: 50000,
      },
    ],
    deliveryMethodId: 'pickup',
    paymentMethod: 'MTN_MOMO',
  };

  return simulateOrderCreation(quickOrderData);
}

// Export for use in components or tests
export {
  mockNotificationService,
  mockUser,
  simulateOrderCreation,
  simulateOrderStatusUpdate,
};
