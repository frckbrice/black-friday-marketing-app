import { Order, OrderStatus, PaymentMethod } from '@/types';

// Import centralized utilities

/**
 * Get order status icon
 */
export const getOrderStatusIcon = (status: OrderStatus): string => {
  switch (status) {
    case 'PENDING':
      return '⏳';
    case 'CONFIRMED':
      return '✅';
    case 'PROCESSING':
      return '🔄';
    case 'SHIPPED':
      return '📦';
    case 'DELIVERED':
      return '🎉';
    case 'CANCELLED':
      return '❌';
    case 'REFUNDED':
      return '💰';
    default:
      return '❓';
  }
};

/**
 * Get order status color
 */
export const getOrderStatusColor = (status: OrderStatus): string => {
  switch (status) {
    case 'PENDING':
      return 'text-yellow-600';
    case 'CONFIRMED':
      return 'text-blue-600';
    case 'PROCESSING':
      return 'text-purple-600';
    case 'SHIPPED':
      return 'text-indigo-600';
    case 'DELIVERED':
      return 'text-green-600';
    case 'CANCELLED':
      return 'text-red-600';
    case 'REFUNDED':
      return 'text-gray-600';
    default:
      return 'text-gray-600';
  }
};

/**
 * Get order status badge variant
 */
export const getOrderStatusBadgeVariant = (
  status: OrderStatus
): 'default' | 'secondary' | 'destructive' | 'outline' => {
  switch (status) {
    case 'PENDING':
      return 'secondary';
    case 'CONFIRMED':
      return 'default';
    case 'PROCESSING':
      return 'default';
    case 'SHIPPED':
      return 'default';
    case 'DELIVERED':
      return 'default';
    case 'CANCELLED':
      return 'destructive';
    case 'REFUNDED':
      return 'outline';
    default:
      return 'outline';
  }
};

/**
 * Get payment method icon
 */
export const getPaymentMethodIcon = (method: PaymentMethod): string => {
  switch (method) {
    case 'ORANGE_MONEY':
    case 'MTN_MOMO':
      return '📱';
    case 'CREDIT_CARD':
      return '💳';
    case 'CASH_ON_DELIVERY':
      return '💵';
    default:
      return '💳';
  }
};

/**
 * Get payment method display name
 */
export const getPaymentMethodDisplayName = (method: PaymentMethod): string => {
  switch (method) {
    case 'MTN_MOMO':
      return 'Mobile Money';
    case 'CREDIT_CARD':
      return 'Credit Card';

    case 'CASH_ON_DELIVERY':
      return 'Cash on Delivery';

    default:
      return 'Unknown';
  }
};

/**
 * Calculate order total
 */
export const calculateOrderTotal = (order: Order): number => {
  const subtotal = order.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const shipping = order.shippingCost || 0;
  const tax = order.taxAmount || 0;
  const discount = order.discountAmount || 0;

  return subtotal + shipping + tax - discount;
};

/**
 * Calculate order subtotal
 */
export const calculateOrderSubtotal = (order: Order): number => {
  return order.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
};

/**
 * Check if order can be cancelled
 */
export const canCancelOrder = (order: Order): boolean => {
  return ['PENDING', 'CONFIRMED'].includes(order.status);
};

/**
 * Check if order can be returned
 */
export const canReturnOrder = (order: Order): boolean => {
  return (
    order.status === 'DELIVERED' &&
    Date.now() - order.deliveredAt! <= 30 * 24 * 60 * 60 * 1000
  ); // 30 days
};

/**
 * Get estimated delivery date
 */
export const getEstimatedDeliveryDate = (order: Order): string => {
  const shippingDays =
    typeof order.shippingMethod === 'object'
      ? order.shippingMethod?.estimatedDays || 3
      : 3;
  const estimatedDate = new Date(
    order.createdAt + shippingDays * 24 * 60 * 60 * 1000
  );
  return estimatedDate.toLocaleDateString();
};

/**
 * Get order tracking status
 */
export const getOrderTrackingStatus = (
  order: Order
): {
  currentStep: number;
  totalSteps: number;
  isComplete: boolean;
} => {
  const steps = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];
  const currentStep = steps.indexOf(order.status);
  const totalSteps = steps.length;
  const isComplete = order.status === 'DELIVERED';

  return {
    currentStep: Math.max(0, currentStep),
    totalSteps,
    isComplete,
  };
};

/**
 * Filter orders by status
 */
export const filterOrdersByStatus = (
  orders: Order[],
  status: OrderStatus | 'all'
): Order[] => {
  if (status === 'all') return orders;
  return orders.filter(order => order.status === status);
};

/**
 * Filter orders by search term
 */
export const filterOrdersBySearch = (
  orders: Order[],
  searchTerm: string
): Order[] => {
  if (!searchTerm.trim()) return orders;

  const term = searchTerm.toLowerCase();
  return orders.filter(
    order =>
      order.id.toLowerCase().includes(term) ||
      order.items.some(
        item =>
          item.name.toLowerCase().includes(term) ||
          item.description.toLowerCase().includes(term)
      )
  );
};

/**
 * Sort orders by criteria
 */
export const sortOrders = (
  orders: Order[],
  criteria: 'date' | 'total' | 'status',
  direction: 'asc' | 'desc' = 'desc'
): Order[] => {
  return [...orders].sort((a, b) => {
    let aVal: any, bVal: any;

    switch (criteria) {
      case 'date':
        aVal = a.createdAt;
        bVal = b.createdAt;
        break;
      case 'total':
        aVal = calculateOrderTotal(a);
        bVal = calculateOrderTotal(b);
        break;
      case 'status':
        aVal = a.status;
        bVal = b.status;
        break;
      default:
        return 0;
    }

    if (aVal < bVal) return direction === 'asc' ? -1 : 1;
    if (aVal > bVal) return direction === 'asc' ? 1 : -1;
    return 0;
  });
};

/**
 * Get order statistics
 */
export const getOrderStatistics = (
  orders: Order[]
): {
  totalOrders: number;
  totalSpent: number;
  averageOrderValue: number;
  completedOrders: number;
  pendingOrders: number;
  cancelledOrders: number;
} => {
  const totalOrders = orders.length;
  const totalSpent = orders.reduce(
    (sum, order) => sum + calculateOrderTotal(order),
    0
  );
  const averageOrderValue = totalOrders > 0 ? totalSpent / totalOrders : 0;
  const completedOrders = orders.filter(
    order => order.status === 'DELIVERED'
  ).length;
  const pendingOrders = orders.filter(order =>
    ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED'].includes(order.status)
  ).length;
  const cancelledOrders = orders.filter(
    order => order.status === 'CANCELLED'
  ).length;

  return {
    totalOrders,
    totalSpent,
    averageOrderValue,
    completedOrders,
    pendingOrders,
    cancelledOrders,
  };
};

/**
 * Validate email format
 */

/**
 * Generate order number
 */
export const generateOrderNumber = (): string => {
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `ORD${timestamp}${random}`;
};

/**
 * Generate tracking number
 */
export const generateTrackingNumber = (): string => {
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `TRK${timestamp}${random}`;
};

/**
 * Check if address is valid
 */
export const isValidAddress = (address: {
  fullName: string;
  phoneNumber: string;
  streetAddress: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}): boolean => {
  return !!(
    address.fullName?.trim() &&
    address.phoneNumber?.trim() &&
    address.streetAddress?.trim() &&
    address.city?.trim() &&
    address.state?.trim() &&
    address.postalCode?.trim() &&
    address.country?.trim()
  );
};

/**
 * Format address for display
 */
export const formatAddress = (address: {
  fullName: string;
  streetAddress: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}): string => {
  return `${address.fullName}, ${address.streetAddress}, ${address.city}, ${address.state} ${address.postalCode}, ${address.country}`;
};

/**
 * Calculate shipping cost
 */
export const calculateShippingCost = (
  order: Order,
  shippingMethod: string
): number => {
  const baseCost = 1000; // Base shipping cost in XAF
  const weightMultiplier =
    order.items.reduce((sum, item) => sum + (item.weight || 0), 0) * 100;
  const distanceMultiplier = order.shippingAddress?.city === 'Douala' ? 1 : 1.5;

  return Math.round((baseCost + weightMultiplier) * distanceMultiplier);
};

/**
 * Get delivery time estimate
 */
export const getDeliveryTimeEstimate = (shippingMethod: string): string => {
  switch (shippingMethod) {
    case 'EXPRESS':
      return '1-2 business days';
    case 'STANDARD':
      return '3-5 business days';
    case 'ECONOMY':
      return '5-7 business days';
    default:
      return '3-5 business days';
  }
};
