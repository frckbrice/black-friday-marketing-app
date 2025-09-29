import { ID, Timestamp } from './index';

export interface OrderItem {
  id: ID;
  productId: ID;
  productName: string;
  productImage: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  shopId: ID;
  shopName: string;
}

export interface DeliveryAddress {
  id?: ID;
  fullName: string;
  phone: string;
  email?: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault?: boolean;
  deliveryInstructions?: string;
}

export interface Order {
  id: ID;
  userId: ID;
  orderNumber: string;
  items: OrderItem[];
  subtotal: number;
  shippingCost: number;
  tax: number;
  total: number;
  currency: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod?: PaymentMethod;
  paymentTransactionId?: string;
  deliveryAddress: DeliveryAddress;
  shippingMethod: ShippingMethod;
  estimatedDelivery?: Timestamp;
  notes?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  completedAt?: Timestamp;
}

export type OrderStatus = 
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'REFUNDED';

export type PaymentStatus = 
  | 'PENDING'
  | 'PAID'
  | 'FAILED'
  | 'CANCELLED'
  | 'REFUNDED';

export type PaymentMethod = 'MTN_MOMO' | 'ORANGE_MONEY' | 'CASH_ON_DELIVERY';

export type ShippingMethod = 'STANDARD' | 'EXPRESS' | 'PICKUP';

export interface CreateOrderRequest {
  items: Omit<OrderItem, 'id' | 'totalPrice'>[];
  deliveryAddress: DeliveryAddress;
  shippingMethod: ShippingMethod;
  notes?: string;
}

export interface OrderSummary {
  order: Order;
  shop: {
    id: ID;
    name: string;
    logoUrl?: string;
  };
}

export interface CheckoutSession {
  orderId: ID;
  paymentUrl?: string;
  expiresAt: Timestamp;
}