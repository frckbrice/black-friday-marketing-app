/**
 * Cart API types following app architecture pattern
 */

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

export interface CartData {
  id: string;
  userId: string;
  items: CartItem[];
  createdAt: number;
  updatedAt: number;
  lastSyncedAt: number;
}

export interface AddCartItemData {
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
}

export interface UpdateCartItemData {
  itemId: string;
  quantity: number;
}

export interface CartSummary {
  itemCount: number;
  totalAmount: number;
}
