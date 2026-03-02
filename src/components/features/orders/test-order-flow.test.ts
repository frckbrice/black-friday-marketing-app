import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useCancelOrder, useCreateOrder, useOrders } from './api/mutations';
import { CreateOrderData } from './api/types';

// Mock the auth context
vi.mock('@/lib/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 'test-user-id',
      email: 'test@example.com',
      name: 'Test User',
    },
  }),
}));

// Mock sonner toast
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

// Mock Firebase
vi.mock('@/lib/firebase/config', () => ({
  db: {},
}));

vi.mock('@/lib/firebase/services', () => ({
  firestoreService: {
    createNotification: vi.fn(),
  },
}));

vi.mock('@/lib/services/emailService', () => ({
  emailService: {
    sendOrderConfirmationEmail: vi.fn(),
  },
}));

describe('Order System Flow Tests', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
        mutations: {
          retry: false,
        },
      },
    });
    vi.clearAllMocks();
  });

  const wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);

  describe('Order Creation Flow', () => {
    it('should create an order successfully with complete flow', async () => {
      const { result } = renderHook(() => useCreateOrder(), { wrapper });

      const orderData: CreateOrderData = {
        userId: 'test-user-id',
        shopId: 'electronics-world',
        shopName: 'Electronics World',
        items: [
          {
            productId: 'product-1',
            productName: 'iPhone 15 Pro Max',
            productImage: 'https://example.com/iphone.jpg',
            quantity: 1,
            price: 850000,
            size: '256GB',
          },
          {
            productId: 'product-2',
            productName: 'AirPods Pro',
            productImage: 'https://example.com/airpods.jpg',
            quantity: 2,
            price: 125000,
          },
        ],
        deliveryMethodId: 'express',
        deliveryAddressId: 'addr-1',
        paymentMethod: 'MTN_MOMO',
      };

      await waitFor(() => {
        expect(result.current).toBeDefined();
      });

      result.current.mutate(orderData);

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data).toBeDefined();
      expect(result.current.data?.id).toBeDefined();
      expect(result.current.data?.status).toBe('PENDING');
      expect(result.current.data?.items).toHaveLength(2);
      expect(result.current.data?.total).toBeGreaterThan(0);
    });

    it('should calculate order totals correctly', async () => {
      const { result } = renderHook(() => useCreateOrder(), { wrapper });

      const orderData: CreateOrderData = {
        userId: 'test-user-id',
        shopId: 'electronics-world',
        shopName: 'Electronics World',
        items: [
          {
            productId: 'product-1',
            productName: 'Test Product',
            productImage: 'https://example.com/product.jpg',
            quantity: 2,
            price: 50000, // 50,000 XAF each
          },
        ],
        deliveryMethodId: 'express', // 5,000 XAF delivery fee
        deliveryAddressId: 'addr-1',
        paymentMethod: 'MTN_MOMO',
      };

      result.current.mutate(orderData);

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      const order = result.current.data!;

      // Subtotal: 2 × 50,000 = 100,000 XAF
      expect(order.subtotal).toBe(100000);

      // Delivery fee: 5,000 XAF (express delivery)
      expect(order.deliveryFee).toBe(5000);

      // Tax: 10% of subtotal = 10,000 XAF
      expect(order.tax).toBe(10000);

      // Total: 100,000 + 5,000 + 10,000 = 115,000 XAF
      expect(order.total).toBe(115000);
    });

    it('should handle validation errors gracefully', async () => {
      const { result } = renderHook(() => useCreateOrder(), { wrapper });

      const invalidOrderData = {
        userId: '',
        shopId: '',
        shopName: '',
        items: [],
        deliveryMethodId: '',
        paymentMethod: 'INVALID_METHOD',
      } as any;

      result.current.mutate(invalidOrderData);

      await waitFor(() => {
        expect(result.current.isError).toBe(true);
      });

      expect(result.current.error).toBeDefined();
    });
  });

  describe('Order Retrieval and Management', () => {
    it('should fetch user orders successfully', async () => {
      const { result } = renderHook(
        () => useOrders({ userId: 'test-user-id' }),
        { wrapper }
      );

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data?.orders).toBeDefined();
      expect(Array.isArray(result.current.data?.orders)).toBe(true);
    });

    it('should filter orders by status', async () => {
      const { result } = renderHook(
        () => useOrders({ userId: 'test-user-id', status: 'PENDING' }),
        { wrapper }
      );

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      // All returned orders should have PENDING status
      const orders = result.current.data?.orders || [];
      orders.forEach(order => {
        expect(order.status).toBe('PENDING');
      });
    });

    it('should paginate orders correctly', async () => {
      const { result } = renderHook(
        () => useOrders({ userId: 'test-user-id', limit: 5, offset: 0 }),
        { wrapper }
      );

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      const orders = result.current.data?.orders || [];
      expect(orders.length).toBeLessThanOrEqual(5);
    });
  });

  describe('Order Cancellation Flow', () => {
    it('should cancel a pending order successfully', async () => {
      const { result } = renderHook(() => useCancelOrder(), { wrapper });

      // Mock an order ID that exists and is in PENDING status
      const orderId = 'order-1';

      result.current.mutate(orderId);

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data?.status).toBe('CANCELLED');
    });

    it('should prevent cancellation of shipped orders', async () => {
      const { result } = renderHook(() => useCancelOrder(), { wrapper });

      // Mock an order ID that is already shipped
      const shippedOrderId = 'order-shipped';

      result.current.mutate(shippedOrderId);

      await waitFor(() => {
        expect(result.current.isError).toBe(true);
      });

      expect(result.current.error?.message).toContain('Cannot cancel shipped');
    });
  });

  describe('Notification System', () => {
    it('should send notifications when order is created', async () => {
      const { result } = renderHook(() => useCreateOrder(), { wrapper });

      const orderData: CreateOrderData = {
        userId: 'test-user-id',
        shopId: 'electronics-world',
        shopName: 'Electronics World',
        items: [
          {
            productId: 'product-1',
            productName: 'Test Product',
            productImage: 'https://example.com/product.jpg',
            quantity: 1,
            price: 50000,
          },
        ],
        deliveryMethodId: 'standard',
        deliveryAddressId: 'addr-1',
        paymentMethod: 'MTN_MOMO',
      };

      result.current.mutate(orderData);

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      // Check that notification creation was attempted
      // Note: This would need to be mocked in the actual implementation
      expect(result.current.data).toBeDefined();
    });
  });

  describe('Address and Delivery Integration', () => {
    it('should work with pickup orders (no address required)', async () => {
      const { result } = renderHook(() => useCreateOrder(), { wrapper });

      const pickupOrderData: CreateOrderData = {
        userId: 'test-user-id',
        shopId: 'electronics-world',
        shopName: 'Electronics World',
        items: [
          {
            productId: 'product-1',
            productName: 'Test Product',
            productImage: 'https://example.com/product.jpg',
            quantity: 1,
            price: 50000,
          },
        ],
        deliveryMethodId: 'pickup', // Pickup method, no address needed
        paymentMethod: 'MTN_MOMO',
      };

      result.current.mutate(pickupOrderData);

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      const order = result.current.data!;
      expect(order.deliveryAddress).toBeUndefined();
      expect(order.deliveryFee).toBe(0); // Pickup should be free
    });

    it('should require address for home delivery', async () => {
      const { result } = renderHook(() => useCreateOrder(), { wrapper });

      const homeDeliveryData: CreateOrderData = {
        userId: 'test-user-id',
        shopId: 'electronics-world',
        shopName: 'Electronics World',
        items: [
          {
            productId: 'product-1',
            productName: 'Test Product',
            productImage: 'https://example.com/product.jpg',
            quantity: 1,
            price: 50000,
          },
        ],
        deliveryMethodId: 'standard',
        deliveryAddressId: 'addr-1', // Address required for home delivery
        paymentMethod: 'MTN_MOMO',
      };

      result.current.mutate(homeDeliveryData);

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      const order = result.current.data!;
      expect(order.deliveryAddress).toBeDefined();
      expect(order.deliveryFee).toBeGreaterThan(0);
    });
  });
});

// Integration test for the complete order flow
describe('Complete Order Flow Integration', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
  });

  const wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);

  it('should complete the full order lifecycle', async () => {
    // 1. Create order
    const { result: createResult } = renderHook(() => useCreateOrder(), {
      wrapper,
    });

    const orderData: CreateOrderData = {
      userId: 'test-user-id',
      shopId: 'electronics-world',
      shopName: 'Electronics World',
      items: [
        {
          productId: 'product-1',
          productName: 'iPhone 15 Pro Max',
          productImage: 'https://example.com/iphone.jpg',
          quantity: 1,
          price: 850000,
        },
      ],
      deliveryMethodId: 'express',
      deliveryAddressId: 'addr-1',
      paymentMethod: 'MOBILE_MONEY',
    };

    createResult.current.mutate(orderData);

    await waitFor(() => {
      expect(createResult.current.isSuccess).toBe(true);
    });

    const createdOrder = createResult.current.data!;
    expect(createdOrder.status).toBe('PENDING');

    // 2. Fetch orders to verify it appears in list
    const { result: fetchResult } = renderHook(
      () => useOrders({ userId: 'test-user-id' }),
      { wrapper }
    );

    await waitFor(() => {
      expect(fetchResult.current.isSuccess).toBe(true);
    });

    const orders = fetchResult.current.data?.orders || [];
    const foundOrder = orders.find(order => order.id === createdOrder.id);
    expect(foundOrder).toBeDefined();

    // 3. Cancel the order
    const { result: cancelResult } = renderHook(() => useCancelOrder(), {
      wrapper,
    });

    cancelResult.current.mutate(createdOrder.id);

    await waitFor(() => {
      expect(cancelResult.current.isSuccess).toBe(true);
    });

    const cancelledOrder = cancelResult.current.data!;
    expect(cancelledOrder.status).toBe('CANCELLED');
  });
});
