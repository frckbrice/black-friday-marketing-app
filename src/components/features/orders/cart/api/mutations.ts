/**
 * Cart mutations following app architecture pattern
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAuth } from '@/lib/contexts/AuthContext';
import { cartPersistenceService } from '@/lib/services/cartPersistenceService';
import { AddCartItemData, UpdateCartItemData, CartItem } from './types';
import { apiLogger } from '@/lib/utils/logger';

const isDev = process.env.NODE_ENV === 'development';

const simulateDelay = (ms: number = 300) =>
  new Promise(resolve => setTimeout(resolve, ms));

// Mock data for development
const mockCartItems: CartItem[] = [];

export const useAddToCart = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (data: AddCartItemData): Promise<CartItem> => {
      if (!user?.id) {
        throw new Error('User must be authenticated to add items to cart');
      }

      await simulateDelay();

      if (isDev) {
        // Development mode - use mock data
        const newItem: CartItem = {
          id: `${data.productId}-${data.size || 'default'}-${Date.now()}`,
          ...data,
          addedAt: Date.now(),
          updatedAt: Date.now(),
        };

        // Check if item already exists
        const existingIndex = mockCartItems.findIndex(
          item =>
            item.productId === data.productId &&
            item.size === data.size &&
            item.color === data.color &&
            item.variant === data.variant
        );

        if (existingIndex >= 0) {
          // Update existing item
          mockCartItems[existingIndex] = {
            ...mockCartItems[existingIndex],
            quantity: mockCartItems[existingIndex].quantity + data.quantity,
            updatedAt: Date.now(),
          };
          return mockCartItems[existingIndex];
        } else {
          // Add new item
          mockCartItems.push(newItem);
          return newItem;
        }
      }

      // Production mode - use Firestore
      const success = await cartPersistenceService.addItem(user.id, data);
      if (!success) {
        throw new Error('Failed to add item to cart');
      }

      // Return the added item (we need to fetch it to get the generated ID)
      const cart = await cartPersistenceService.getCart(user.id);
      const addedItem = cart?.items.find(
        item =>
          item.productId === data.productId &&
          item.size === data.size &&
          item.color === data.color &&
          item.variant === data.variant
      );

      if (!addedItem) {
        throw new Error('Failed to retrieve added item');
      }

      return addedItem;
    },
    onSuccess: addedItem => {
      // Invalidate cart queries
      queryClient.invalidateQueries({ queryKey: ['cart', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['cart-summary', user?.id] });

      toast.success('Added to cart!');
    },
    onError: error => {
      apiLogger.error('Add to cart error:', error);
      toast.error('Failed to add item to cart');
    },
  });
};

export const useUpdateCartItem = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (data: UpdateCartItemData): Promise<boolean> => {
      if (!user?.id) {
        throw new Error('User must be authenticated to update cart');
      }

      await simulateDelay();

      if (isDev) {
        // Development mode - use mock data
        const itemIndex = mockCartItems.findIndex(
          item => item.id === data.itemId
        );
        if (itemIndex >= 0) {
          if (data.quantity > 0) {
            mockCartItems[itemIndex] = {
              ...mockCartItems[itemIndex],
              quantity: data.quantity,
              updatedAt: Date.now(),
            };
          } else {
            mockCartItems.splice(itemIndex, 1);
          }
          return true;
        }
        return false;
      }

      // Production mode - use Firestore
      if (data.quantity > 0) {
        return await cartPersistenceService.updateItemQuantity(
          user.id,
          data.itemId,
          data.quantity
        );
      } else {
        return await cartPersistenceService.removeItem(user.id, data.itemId);
      }
    },
    onSuccess: () => {
      // Invalidate cart queries
      queryClient.invalidateQueries({ queryKey: ['cart', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['cart-summary', user?.id] });
    },
    onError: error => {
      apiLogger.error('Update cart item error:', error);
      toast.error('Failed to update cart item');
    },
  });
};

export const useRemoveFromCart = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (itemId: string): Promise<boolean> => {
      if (!user?.id) {
        throw new Error('User must be authenticated to remove items from cart');
      }

      await simulateDelay();

      if (isDev) {
        // Development mode - use mock data
        const itemIndex = mockCartItems.findIndex(item => item.id === itemId);
        if (itemIndex >= 0) {
          mockCartItems.splice(itemIndex, 1);
          return true;
        }
        return false;
      }

      // Production mode - use Firestore
      return await cartPersistenceService.removeItem(user.id, itemId);
    },
    onSuccess: () => {
      // Invalidate cart queries
      queryClient.invalidateQueries({ queryKey: ['cart', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['cart-summary', user?.id] });

      toast.success('Removed from cart');
    },
    onError: error => {
      apiLogger.error('Remove from cart error:', error);
      toast.error('Failed to remove item from cart');
    },
  });
};

export const useClearCart = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (): Promise<boolean> => {
      if (!user?.id) {
        throw new Error('User must be authenticated to clear cart');
      }

      await simulateDelay();

      if (isDev) {
        // Development mode - use mock data
        mockCartItems.length = 0;
        return true;
      }

      // Production mode - use Firestore
      return await cartPersistenceService.clearCart(user.id);
    },
    onSuccess: () => {
      // Invalidate cart queries
      queryClient.invalidateQueries({ queryKey: ['cart', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['cart-summary', user?.id] });

      toast.success('Cart cleared');
    },
    onError: error => {
      apiLogger.error('Clear cart error:', error);
      toast.error('Failed to clear cart');
    },
  });
};

export const useSyncCart = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (): Promise<CartItem[]> => {
      if (!user?.id) {
        throw new Error('User must be authenticated to sync cart');
      }

      await simulateDelay();

      if (isDev) {
        // Development mode - migrate from localStorage/sessionStorage
        try {
          const sessionData =
            sessionStorage.getItem('checkoutItems') ||
            sessionStorage.getItem('cart');
          const localData = localStorage.getItem('cart');

          let localItems: any[] = [];

          if (sessionData) {
            localItems = JSON.parse(sessionData);
          } else if (localData) {
            localItems = JSON.parse(localData);
          }

          if (localItems.length > 0) {
            // Add to mock cart
            localItems.forEach(item => {
              const cartItem: CartItem = {
                id: item.id || `${item.productId}-${Date.now()}`,
                productId: item.productId,
                productName: item.productName,
                productImage: item.productImage,
                shopId: item.shopId,
                shopName: item.shopName,
                quantity: item.quantity,
                price: item.price,
                size: item.size,
                color: item.color,
                variant: item.variant,
                addedAt: Date.now(),
                updatedAt: Date.now(),
              };

              const existingIndex = mockCartItems.findIndex(
                existing =>
                  existing.productId === cartItem.productId &&
                  existing.size === cartItem.size
              );

              if (existingIndex >= 0) {
                mockCartItems[existingIndex].quantity += cartItem.quantity;
              } else {
                mockCartItems.push(cartItem);
              }
            });

            // Clear old storage
            sessionStorage.removeItem('checkoutItems');
            sessionStorage.removeItem('cart');
            localStorage.removeItem('cart');
          }

          return mockCartItems;
        } catch (error) {
          apiLogger.error('Error syncing cart in dev mode:', error);
          return mockCartItems;
        }
      }

      // Production mode - use Firestore migration
      await cartPersistenceService.migrateLocalCart(user.id);
      const cart = await cartPersistenceService.getCart(user.id);
      return cart?.items || [];
    },
    onSuccess: syncedItems => {
      // Invalidate cart queries
      queryClient.invalidateQueries({ queryKey: ['cart', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['cart-summary', user?.id] });

      if (syncedItems.length > 0) {
        toast.success('Cart synced successfully');
      }
    },
    onError: error => {
      apiLogger.error('Sync cart error:', error);
      toast.error('Failed to sync cart');
    },
  });
};
