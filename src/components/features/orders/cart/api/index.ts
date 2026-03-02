/**
 * Cart API exports following app architecture pattern
 */

// Mutations
export {
  useAddToCart,
  useUpdateCartItem,
  useRemoveFromCart,
  useClearCart,
  useSyncCart,
} from './mutations';

// Queries
export {
  useCart,
  useCartSummary,
  useCartItemCount,
  useCartTotal,
} from './queries';

// Types
export type {
  CartItem,
  CartData,
  AddCartItemData,
  UpdateCartItemData,
  CartSummary,
} from './types';
