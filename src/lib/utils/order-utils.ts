/**
 * Order utility functions
 */

import { Order, OrderItem } from '@/types';

/**
 * Generate a unique order number
 */
export function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.floor(Math.random() * 1000)
    .toString()
    .padStart(3, '0');
  return `ORD-${year}-${timestamp}${random}`;
}

/**
 * Calculate order totals
 */
export function calculateOrderTotals(
  items: OrderItem[],
  deliveryFee: number = 0,
  taxRate: number = 0.1
) {
  const subtotal = items.reduce((sum, item) => sum + item.totalPrice, 0);
  const tax = subtotal * taxRate;
  const total = subtotal + deliveryFee + tax;

  return {
    subtotal,
    deliveryFee,
    tax,
    total,
  };
}

/**
 * Format order number for display
 */
export function formatOrderNumber(orderNumber: string): string {
  return orderNumber.toUpperCase();
}

/**
 * Get order status color
 */
export function getOrderStatusColor(status: string): string {
  switch (status) {
    case 'PENDING':
      return 'orange';
    case 'PROCESSING':
      return 'blue';
    case 'SHIPPED':
      return 'purple';
    case 'DELIVERED':
      return 'green';
    case 'CANCELLED':
      return 'red';
    default:
      return 'gray';
  }
}

/**
 * Get order status text
 */
export function getOrderStatusText(status: string): string {
  switch (status) {
    case 'PENDING':
      return 'Pending';
    case 'PROCESSING':
      return 'Processing';
    case 'SHIPPED':
      return 'Shipped';
    case 'DELIVERED':
      return 'Delivered';
    case 'CANCELLED':
      return 'Cancelled';
    default:
      return 'Unknown';
  }
}

/**
 * Check if order can be cancelled
 */
export function canCancelOrder(order: Order): boolean {
  return ['PENDING', 'PROCESSING'].includes(order.status);
}

/**
 * Check if order can be returned
 */
export function canReturnOrder(order: Order): boolean {
  if (order.status !== 'DELIVERED') return false;

  const deliveredDate = order.actualDeliveryDate || order.updatedAt;
  const now = Date.now();
  const daysSinceDelivery = (now - deliveredDate) / (1000 * 60 * 60 * 24);

  return daysSinceDelivery <= 30; // 30-day return policy
}

/**
 * Get estimated delivery date text
 */
export function getEstimatedDeliveryText(order: Order): string {
  if (order.status === 'DELIVERED' && order.actualDeliveryDate) {
    return `Delivered on ${new Date(order.actualDeliveryDate).toLocaleDateString()}`;
  }

  if (order.status === 'CANCELLED') {
    return 'Order cancelled';
  }

  if (order.estimatedDeliveryDate) {
    const estimatedDate = new Date(order.estimatedDeliveryDate);
    const today = new Date();
    const diffTime = estimatedDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return 'Delivery overdue';
    } else if (diffDays === 0) {
      return 'Estimated delivery today';
    } else if (diffDays === 1) {
      return 'Estimated delivery tomorrow';
    } else {
      return `Estimated delivery in ${diffDays} days`;
    }
  }

  return 'Delivery date pending';
}

/**
 * Validate order items
 */
export function validateOrderItems(items: any[]): boolean {
  if (!Array.isArray(items) || items.length === 0) {
    return false;
  }

  return items.every(
    item =>
      item.productId && item.productName && item.quantity > 0 && item.price >= 0
  );
}

/**
 * Calculate order weight (for shipping)
 */
export function calculateOrderWeight(items: OrderItem[]): number {
  // Simplified weight calculation - in real app, you'd have product weights
  return items.reduce((weight, item) => weight + item.quantity * 0.5, 0); // 0.5kg per item
}

/**
 * Get order tracking steps
 */
export function getOrderTrackingSteps(order: Order) {
  const steps = [
    {
      status: 'PENDING',
      title: 'Order Placed',
      description: 'Your order has been received',
      date: order.createdAt,
      completed: true,
    },
    {
      status: 'PROCESSING',
      title: 'Processing',
      description: 'We are preparing your order',
      date: order.status === 'PROCESSING' ? order.updatedAt : null,
      completed: ['PROCESSING', 'SHIPPED', 'DELIVERED'].includes(order.status),
    },
    {
      status: 'SHIPPED',
      title: 'Shipped',
      description: 'Your order is on its way',
      date: order.status === 'SHIPPED' ? order.updatedAt : null,
      completed: ['SHIPPED', 'DELIVERED'].includes(order.status),
    },
    {
      status: 'DELIVERED',
      title: 'Delivered',
      description: 'Your order has been delivered',
      date:
        order.actualDeliveryDate ||
        (order.status === 'DELIVERED' ? order.updatedAt : null),
      completed: order.status === 'DELIVERED',
    },
  ];

  // If order is cancelled, show cancellation step
  if (order.status === 'CANCELLED') {
    return [
      steps[0], // Order placed
      {
        status: 'CANCELLED',
        title: 'Cancelled',
        description: 'Order has been cancelled',
        date: order.updatedAt,
        completed: true,
      },
    ];
  }

  return steps;
}
