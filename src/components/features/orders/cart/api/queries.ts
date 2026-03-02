/**
 * Cart queries following app architecture pattern
 */

import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/contexts/AuthContext';
import { cartPersistenceService } from '@/lib/services/cartPersistenceService';
import { CartData, CartSummary } from './types';

const isDev = process.env.NODE_ENV === 'development';

const simulateDelay = (ms: number = 300) =>
  new Promise(resolve => setTimeout(resolve, ms));

// Mock data for development
const mockCart: CartData = {
  id: 'mock-cart',
  userId: 'mock-user',
  items: [],
  createdAt: Date.now(),
  updatedAt: Date.now(),
  lastSyncedAt: Date.now(),
};

export const useCart = (userId?: string) => {
  const { user } = useAuth();
  const effectiveUserId = userId || user?.id;

  return useQuery({
    queryKey: ['cart', effectiveUserId],
    queryFn: async (): Promise<CartData | null> => {
      if (!effectiveUserId) {
        return null;
      }

      await simulateDelay();

      if (isDev) {
        // Development mode - return mock data
        return {
          ...mockCart,
          userId: effectiveUserId,
        };
      }

      // Production mode - fetch from Firestore
      return await cartPersistenceService.getCart(effectiveUserId);
    },
    enabled: !!effectiveUserId,
    staleTime: 1000 * 60 * 5, // 5 minutes
    retry: 2,
  });
};

export const useCartSummary = (userId?: string) => {
  const { user } = useAuth();
  const effectiveUserId = userId || user?.id;

  return useQuery({
    queryKey: ['cart-summary', effectiveUserId],
    queryFn: async (): Promise<CartSummary> => {
      if (!effectiveUserId) {
        return { itemCount: 0, totalAmount: 0 };
      }

      await simulateDelay();

      if (isDev) {
        // Development mode - calculate from mock data
        const itemCount = mockCart.items.reduce(
          (sum, item) => sum + item.quantity,
          0
        );
        const totalAmount = mockCart.items.reduce(
          (sum, item) => sum + item.price * item.quantity,
          0
        );

        return { itemCount, totalAmount };
      }

      // Production mode - fetch from Firestore
      const [itemCount, totalAmount] = await Promise.all([
        cartPersistenceService.getCartItemCount(effectiveUserId),
        cartPersistenceService.getCartTotal(effectiveUserId),
      ]);

      return { itemCount, totalAmount };
    },
    enabled: !!effectiveUserId,
    staleTime: 1000 * 60 * 2, // 2 minutes (more frequent updates)
    retry: 1,
  });
};

export const useCartItemCount = (userId?: string) => {
  const { user } = useAuth();
  const effectiveUserId = userId || user?.id;

  return useQuery({
    queryKey: ['cart-item-count', effectiveUserId],
    queryFn: async (): Promise<number> => {
      if (!effectiveUserId) {
        return 0;
      }

      await simulateDelay(100); // Faster for item count

      if (isDev) {
        // Development mode - calculate from mock data
        return mockCart.items.reduce((sum, item) => sum + item.quantity, 0);
      }

      // Production mode - fetch from Firestore
      return await cartPersistenceService.getCartItemCount(effectiveUserId);
    },
    enabled: !!effectiveUserId,
    staleTime: 1000 * 60, // 1 minute
    retry: 1,
  });
};

export const useCartTotal = (userId?: string) => {
  const { user } = useAuth();
  const effectiveUserId = userId || user?.id;

  return useQuery({
    queryKey: ['cart-total', effectiveUserId],
    queryFn: async (): Promise<number> => {
      if (!effectiveUserId) {
        return 0;
      }

      await simulateDelay(100); // Faster for total

      if (isDev) {
        // Development mode - calculate from mock data
        return mockCart.items.reduce(
          (sum, item) => sum + item.price * item.quantity,
          0
        );
      }

      // Production mode - fetch from Firestore
      return await cartPersistenceService.getCartTotal(effectiveUserId);
    },
    enabled: !!effectiveUserId,
    staleTime: 1000 * 60, // 1 minute
    retry: 1,
  });
};
