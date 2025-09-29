'use client';

import { Button } from '@/components/ui/Button';
import { useAuth } from '@/lib/contexts/AuthContext';
import { toast } from 'sonner';
import {
  useAddToCart,
  useClearCart,
  useSyncCart,
} from '../features/cart/api/mutations';
import { useCart, useCartSummary } from '../features/cart/api/queries';

export default function CartPersistenceTest() {
  const { user } = useAuth();
  const { data: cart, isLoading, error } = useCart();
  const { data: summary } = useCartSummary();
  const addToCartMutation = useAddToCart();
  const clearCartMutation = useClearCart();
  const syncCartMutation = useSyncCart();

  if (!user) {
    return (
      <div className='p-6 bg-gray-900 text-white'>
        <h2 className='text-xl font-bold mb-4'>Cart Persistence Test</h2>
        <p>Please log in to test cart persistence.</p>
      </div>
    );
  }

  const handleAddTestItem = () => {
    const testItem = {
      productId: `test-product-${Date.now()}`,
      productName: `Test Product ${Date.now()}`,
      productImage: '/images/default-shop-logo.jpg',
      shopId: 'test-shop',
      shopName: 'Test Shop',
      quantity: 1,
      price: 1000,
      size: 'M',
      color: 'blue',
    };

    addToCartMutation.mutate(testItem);
  };

  const handleSyncCart = () => {
    // First add some items to localStorage to test migration
    const testItems = [
      {
        id: 'local-item-1',
        productId: 'local-product-1',
        productName: 'Local Product 1',
        productImage: '/images/default-shop-logo.jpg',
        shopId: 'local-shop',
        shopName: 'Local Shop',
        quantity: 2,
        price: 500,
      },
    ];

    localStorage.setItem('cart', JSON.stringify(testItems));
    toast.info('Added test items to localStorage');

    // Now sync
    syncCartMutation.mutate();
  };

  return (
    <div className='p-6 bg-gray-900 text-white max-w-2xl mx-auto'>
      <h2 className='text-xl font-bold mb-4'>Cart Persistence Test</h2>

      {/* User Info */}
      <div className='mb-4 p-4 bg-gray-800 rounded'>
        <p>
          <strong>User ID:</strong> {user.id}
        </p>
        <p>
          <strong>Email:</strong> {user.email}
        </p>
      </div>

      {/* Cart Status */}
      <div className='mb-4 p-4 bg-gray-800 rounded'>
        <h3 className='font-semibold mb-2'>Cart Status</h3>
        {isLoading && <p>Loading cart...</p>}
        {error && <p className='text-red-400'>Error: {error.message}</p>}
        {cart && (
          <>
            <p>
              <strong>Cart ID:</strong> {cart.id}
            </p>
            <p>
              <strong>Items Count:</strong> {cart.items.length}
            </p>
            <p>
              <strong>Last Updated:</strong>{' '}
              {new Date(cart.updatedAt).toLocaleString()}
            </p>
          </>
        )}
      </div>

      {/* Cart Summary */}
      <div className='mb-4 p-4 bg-gray-800 rounded'>
        <h3 className='font-semibold mb-2'>Cart Summary</h3>
        {summary && (
          <>
            <p>
              <strong>Total Items:</strong> {summary.itemCount}
            </p>
            <p>
              <strong>Total Amount:</strong> {summary.totalAmount} XAF
            </p>
          </>
        )}
      </div>

      {/* Cart Items */}
      <div className='mb-4 p-4 bg-gray-800 rounded'>
        <h3 className='font-semibold mb-2'>Cart Items</h3>
        {cart && cart.items.length > 0 ? (
          <div className='space-y-2'>
            {cart.items.map(item => (
              <div key={item.id} className='p-2 bg-gray-700 rounded'>
                <p>
                  <strong>{item.productName}</strong>
                </p>
                <p>
                  Quantity: {item.quantity} | Price: {item.price} XAF
                </p>
                <p>Shop: {item.shopName}</p>
                {item.size && <p>Size: {item.size}</p>}
                {item.color && <p>Color: {item.color}</p>}
              </div>
            ))}
          </div>
        ) : (
          <p>No items in cart</p>
        )}
      </div>

      {/* Actions */}
      <div className='space-y-3'>
        <Button
          onClick={handleAddTestItem}
          disabled={addToCartMutation.isPending}
          className='w-full bg-orange-600 hover:bg-orange-700'
        >
          {addToCartMutation.isPending ? 'Adding...' : 'Add Test Item'}
        </Button>

        <Button
          onClick={handleSyncCart}
          disabled={syncCartMutation.isPending}
          className='w-full bg-blue-600 hover:bg-blue-700'
        >
          {syncCartMutation.isPending
            ? 'Syncing...'
            : 'Test Cart Sync (from localStorage)'}
        </Button>

        <Button
          onClick={() => clearCartMutation.mutate()}
          disabled={clearCartMutation.isPending}
          variant='outline'
          className='w-full border-red-600 text-red-600 hover:bg-red-600 hover:text-white'
        >
          {clearCartMutation.isPending ? 'Clearing...' : 'Clear Cart'}
        </Button>
      </div>

      {/* Instructions */}
      <div className='mt-6 p-4 bg-blue-900/20 border border-blue-600 rounded'>
        <h3 className='font-semibold mb-2'>Test Instructions:</h3>
        <ol className='list-decimal list-inside space-y-1 text-sm'>
          <li>
            Click &quot;Add Test Item&quot; to add items to your persistent cart
          </li>
          <li>Refresh the page - items should persist</li>
          <li>Close and reopen the browser - items should still be there</li>
          <li>
            Click &quot;Test Cart Sync&quot; to test migration from localStorage
          </li>
          <li>
            Open the app in another device with the same account - cart should
            sync
          </li>
          <li>Click &quot;Clear Cart&quot; to remove all items</li>
        </ol>
      </div>
    </div>
  );
}
