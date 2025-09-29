/**
 * Cart Persistence Service
 *
 * Provides persistent cart storage using Firebase Firestore
 * Solves issues with sessionStorage data loss on browser close
 */

import { db } from '@/lib/firebase/config';
import { withRetry } from '@/lib/utils/firestore-retry';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  orderBy,
  Unsubscribe,
} from 'firebase/firestore';

export interface CartItem {
  id: string;
  productId: string;
  productName: string;
  productImage: string;
  shopId: string;
  shopName: string;
  quantity: number;
  price: number;
  size?: string;
  color?: string;
  variant?: string;
  addedAt: number;
  updatedAt: number;
}

export interface Cart {
  id: string;
  userId: string;
  items: CartItem[];
  createdAt: number;
  updatedAt: number;
  lastSyncedAt: number;
}

class CartPersistenceService {
  private static instance: CartPersistenceService;
  private cartListeners: Map<string, Unsubscribe> = new Map();

  static getInstance(): CartPersistenceService {
    if (!CartPersistenceService.instance) {
      CartPersistenceService.instance = new CartPersistenceService();
    }
    return CartPersistenceService.instance;
  }

  /**
   * Get user's cart from Firestore
   */
  async getCart(userId: string): Promise<Cart | null> {
    try {
      const cartDoc = await withRetry(() => getDoc(doc(db, 'carts', userId)));

      if (!cartDoc.exists()) {
        return null;
      }

      const data = cartDoc.data();
      return {
        id: cartDoc.id,
        userId,
        items: data.items || [],
        createdAt: data.createdAt?.toMillis() || Date.now(),
        updatedAt: data.updatedAt?.toMillis() || Date.now(),
        lastSyncedAt: data.lastSyncedAt?.toMillis() || Date.now(),
      };
    } catch (error) {
      console.error('Error getting cart:', error);
      return null;
    }
  }

  /**
   * Save cart to Firestore
   */
  async saveCart(userId: string, items: CartItem[]): Promise<boolean> {
    try {
      const cartData = {
        userId,
        items,
        updatedAt: serverTimestamp(),
        lastSyncedAt: serverTimestamp(),
      };

      // Check if cart exists
      const existingCart = await this.getCart(userId);

      if (existingCart) {
        // Update existing cart
        await withRetry(() => updateDoc(doc(db, 'carts', userId), cartData));
      } else {
        // Create new cart
        await withRetry(() =>
          setDoc(doc(db, 'carts', userId), {
            ...cartData,
            createdAt: serverTimestamp(),
          })
        );
      }

      return true;
    } catch (error) {
      console.error('Error saving cart:', error);
      return false;
    }
  }

  /**
   * Add item to cart
   */
  async addItem(
    userId: string,
    newItem: Omit<CartItem, 'id' | 'addedAt' | 'updatedAt'>
  ): Promise<boolean> {
    try {
      const currentCart = await this.getCart(userId);
      const items = currentCart?.items || [];

      // Check if item already exists (same product, size, color, variant)
      const existingItemIndex = items.findIndex(
        item =>
          item.productId === newItem.productId &&
          item.size === newItem.size &&
          item.color === newItem.color &&
          item.variant === newItem.variant
      );

      const now = Date.now();
      const itemWithTimestamp: CartItem = {
        ...newItem,
        id: `${newItem.productId}-${newItem.size || 'default'}-${newItem.color || 'default'}-${Date.now()}`,
        addedAt: now,
        updatedAt: now,
      };

      if (existingItemIndex >= 0) {
        // Update quantity of existing item
        items[existingItemIndex] = {
          ...items[existingItemIndex],
          quantity: items[existingItemIndex].quantity + newItem.quantity,
          updatedAt: now,
        };
      } else {
        // Add new item
        items.push(itemWithTimestamp);
      }

      return await this.saveCart(userId, items);
    } catch (error) {
      console.error('Error adding item to cart:', error);
      return false;
    }
  }

  /**
   * Update item quantity
   */
  async updateItemQuantity(
    userId: string,
    itemId: string,
    quantity: number
  ): Promise<boolean> {
    try {
      const currentCart = await this.getCart(userId);
      if (!currentCart) return false;

      const items = currentCart.items.map(item =>
        item.id === itemId ? { ...item, quantity, updatedAt: Date.now() } : item
      );

      return await this.saveCart(userId, items);
    } catch (error) {
      console.error('Error updating item quantity:', error);
      return false;
    }
  }

  /**
   * Remove item from cart
   */
  async removeItem(userId: string, itemId: string): Promise<boolean> {
    try {
      const currentCart = await this.getCart(userId);
      if (!currentCart) return false;

      const items = currentCart.items.filter(item => item.id !== itemId);
      return await this.saveCart(userId, items);
    } catch (error) {
      console.error('Error removing item from cart:', error);
      return false;
    }
  }

  /**
   * Clear entire cart
   */
  async clearCart(userId: string): Promise<boolean> {
    try {
      return await this.saveCart(userId, []);
    } catch (error) {
      console.error('Error clearing cart:', error);
      return false;
    }
  }

  /**
   * Get cart item count
   */
  async getCartItemCount(userId: string): Promise<number> {
    try {
      const cart = await this.getCart(userId);
      return cart?.items.reduce((sum, item) => sum + item.quantity, 0) || 0;
    } catch (error) {
      console.error('Error getting cart item count:', error);
      return 0;
    }
  }

  /**
   * Get cart total amount
   */
  async getCartTotal(userId: string): Promise<number> {
    try {
      const cart = await this.getCart(userId);
      return (
        cart?.items.reduce(
          (sum, item) => sum + item.price * item.quantity,
          0
        ) || 0
      );
    } catch (error) {
      console.error('Error getting cart total:', error);
      return 0;
    }
  }

  /**
   * Subscribe to cart changes (real-time updates)
   */
  subscribeToCart(
    userId: string,
    callback: (cart: Cart | null) => void
  ): Unsubscribe {
    // Cleanup any existing listener for this user
    const existingUnsubscribe = this.cartListeners.get(userId);
    if (existingUnsubscribe) {
      existingUnsubscribe();
    }

    const unsubscribe = onSnapshot(
      doc(db, 'carts', userId),
      doc => {
        if (doc.exists()) {
          const data = doc.data();
          const cart: Cart = {
            id: doc.id,
            userId,
            items: data.items || [],
            createdAt: data.createdAt?.toMillis() || Date.now(),
            updatedAt: data.updatedAt?.toMillis() || Date.now(),
            lastSyncedAt: data.lastSyncedAt?.toMillis() || Date.now(),
          };
          callback(cart);
        } else {
          callback(null);
        }
      },
      error => {
        console.error('Error subscribing to cart:', error);
        callback(null);
      }
    );

    // Store the unsubscribe function
    this.cartListeners.set(userId, unsubscribe);
    return unsubscribe;
  }

  /**
   * Unsubscribe from cart changes
   */
  unsubscribeFromCart(userId: string): void {
    const unsubscribe = this.cartListeners.get(userId);
    if (unsubscribe) {
      unsubscribe();
      this.cartListeners.delete(userId);
    }
  }

  /**
   * Sync local cart with server (merge strategy)
   */
  async syncCart(userId: string, localItems: CartItem[]): Promise<CartItem[]> {
    try {
      const serverCart = await this.getCart(userId);
      const serverItems = serverCart?.items || [];

      // Simple merge strategy: combine both, preferring newer items
      const mergedItems = new Map<string, CartItem>();

      // Add server items first
      serverItems.forEach(item => {
        const key = `${item.productId}-${item.size || 'default'}-${item.color || 'default'}`;
        mergedItems.set(key, item);
      });

      // Add/update with local items (if they're newer)
      localItems.forEach(item => {
        const key = `${item.productId}-${item.size || 'default'}-${item.color || 'default'}`;
        const existingItem = mergedItems.get(key);

        if (!existingItem || item.updatedAt > existingItem.updatedAt) {
          // Local item is newer or doesn't exist on server
          mergedItems.set(key, item);
        } else if (existingItem && item.updatedAt === existingItem.updatedAt) {
          // Same timestamp, combine quantities
          const combinedItem = {
            ...existingItem,
            quantity: existingItem.quantity + item.quantity,
            updatedAt: Date.now(),
          };
          mergedItems.set(key, combinedItem);
        }
      });

      const finalItems = Array.from(mergedItems.values());

      // Save merged cart back to server
      await this.saveCart(userId, finalItems);

      return finalItems;
    } catch (error) {
      console.error('Error syncing cart:', error);
      return localItems; // Fallback to local items
    }
  }

  /**
   * Migrate data from sessionStorage/localStorage to Firestore
   */
  async migrateLocalCart(userId: string): Promise<boolean> {
    try {
      // Try to get data from sessionStorage first, then localStorage
      const sessionData =
        sessionStorage.getItem('checkoutItems') ||
        sessionStorage.getItem('cart');
      const localData = localStorage.getItem('cart');

      let localItems: CartItem[] = [];

      if (sessionData) {
        try {
          const parsed = JSON.parse(sessionData);
          localItems = Array.isArray(parsed) ? parsed : [];
        } catch (e) {
          console.warn('Failed to parse session cart data:', e);
        }
      } else if (localData) {
        try {
          const parsed = JSON.parse(localData);
          localItems = Array.isArray(parsed) ? parsed : [];
        } catch (e) {
          console.warn('Failed to parse local cart data:', e);
        }
      }

      if (localItems.length > 0) {
        // Add timestamps if missing
        const itemsWithTimestamps = localItems.map(item => ({
          ...item,
          id: item.id || `${item.productId}-${Date.now()}`,
          addedAt: item.addedAt || Date.now(),
          updatedAt: item.updatedAt || Date.now(),
        }));

        // Sync with server
        await this.syncCart(userId, itemsWithTimestamps);

        // Clean up local storage
        sessionStorage.removeItem('checkoutItems');
        sessionStorage.removeItem('cart');
        localStorage.removeItem('cart');

        console.log('✅ Migrated local cart to Firestore');
        return true;
      }

      return false;
    } catch (error) {
      console.error('Error migrating local cart:', error);
      return false;
    }
  }

  /**
   * Cleanup all listeners
   */
  cleanup(): void {
    this.cartListeners.forEach(unsubscribe => unsubscribe());
    this.cartListeners.clear();
  }
}

export const cartPersistenceService = CartPersistenceService.getInstance();

// Cleanup on page unload
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    cartPersistenceService.cleanup();
  });
}
