import { renderWithProviders } from '@/test-utils/test-providers';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CartPage from '../CartPage';

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
  }),
}));

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

describe('CartPage', () => {
  const mockOnUpdateQuantity = jest.fn();
  const mockOnRemoveItem = jest.fn();
  const mockOnCheckout = jest.fn();

  const mockCartItems = [
    {
      id: 'item-1',
      productId: 'prod-1',
      productName: 'iPhone 15 Pro',
      productImage: 'https://example.com/iphone.jpg',
      price: 500000,
      quantity: 1,
      size: '128GB',
      shopId: 'shop-1',
      shopName: 'Tech Store',
    },
    {
      id: 'item-2',
      productId: 'prod-2',
      productName: 'MacBook Pro',
      productImage: 'https://example.com/macbook.jpg',
      price: 1200000,
      quantity: 1,
      size: '16GB',
      shopId: 'shop-1',
      shopName: 'Tech Store',
    },
    {
      id: 'item-3',
      productId: 'prod-3',
      productName: 'AirPods Pro',
      productImage: 'https://example.com/airpods.jpg',
      price: 150000,
      quantity: 2,
      size: null,
      shopId: 'shop-2',
      shopName: 'Audio Store',
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders cart page with items', () => {
    renderWithProviders(
      <CartPage
        items={mockCartItems}
        onUpdateQuantity={mockOnUpdateQuantity}
        onRemoveItem={mockOnRemoveItem}
        onCheckout={mockOnCheckout}
      />
    );

    expect(screen.getByText('cart.title')).toBeInTheDocument();
    expect(screen.getByText('3 cart.items')).toBeInTheDocument();
  });

  it('displays empty cart when no items', () => {
    renderWithProviders(
      <CartPage
        items={[]}
        onUpdateQuantity={mockOnUpdateQuantity}
        onRemoveItem={mockOnRemoveItem}
        onCheckout={mockOnCheckout}
      />
    );

    expect(screen.getByText('cart.empty.title')).toBeInTheDocument();
    expect(screen.getByText('cart.empty.description')).toBeInTheDocument();
    expect(screen.getByText('cart.empty.continueShopping')).toBeInTheDocument();
  });

  it('groups items by shop', () => {
    renderWithProviders(
      <CartPage
        items={mockCartItems}
        onUpdateQuantity={mockOnUpdateQuantity}
        onRemoveItem={mockOnRemoveItem}
        onCheckout={mockOnCheckout}
      />
    );

    expect(screen.getByText('Tech Store')).toBeInTheDocument();
    expect(screen.getByText('Audio Store')).toBeInTheDocument();
    expect(screen.getByText('2 cart.items')).toBeInTheDocument(); // Tech Store
    expect(screen.getByText('1 cart.items')).toBeInTheDocument(); // Audio Store
  });

  it('displays item information correctly', () => {
    renderWithProviders(
      <CartPage
        items={mockCartItems}
        onUpdateQuantity={mockOnUpdateQuantity}
        onRemoveItem={mockOnRemoveItem}
        onCheckout={mockOnCheckout}
      />
    );

    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
    expect(screen.getByText('MacBook Pro')).toBeInTheDocument();
    expect(screen.getByText('AirPods Pro')).toBeInTheDocument();
    expect(screen.getByText('500,000 XAF')).toBeInTheDocument();
    expect(screen.getByText('1,200,000 XAF')).toBeInTheDocument();
    expect(screen.getByText('150,000 XAF')).toBeInTheDocument();
  });

  it('displays item sizes when available', () => {
    renderWithProviders(
      <CartPage
        items={mockCartItems}
        onUpdateQuantity={mockOnUpdateQuantity}
        onRemoveItem={mockOnRemoveItem}
        onCheckout={mockOnCheckout}
      />
    );

    expect(screen.getByText('cart.size: 128GB')).toBeInTheDocument();
    expect(screen.getByText('cart.size: 16GB')).toBeInTheDocument();
  });

  it('displays quantity controls', () => {
    renderWithProviders(
      <CartPage
        items={mockCartItems}
        onUpdateQuantity={mockOnUpdateQuantity}
        onRemoveItem={mockOnRemoveItem}
        onCheckout={mockOnCheckout}
      />
    );

    const minusButtons = screen.getAllByRole('button', { name: /minus/i });
    const plusButtons = screen.getAllByRole('button', { name: /plus/i });

    expect(minusButtons).toHaveLength(3);
    expect(plusButtons).toHaveLength(3);
    expect(screen.getByText('1')).toBeInTheDocument(); // iPhone quantity
    expect(screen.getByText('2')).toBeInTheDocument(); // AirPods quantity
  });

  it('handles quantity increase', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <CartPage
        items={mockCartItems}
        onUpdateQuantity={mockOnUpdateQuantity}
        onRemoveItem={mockOnRemoveItem}
        onCheckout={mockOnCheckout}
      />
    );

    const plusButtons = screen.getAllByRole('button', { name: /plus/i });
    await user.click(plusButtons[0]); // First item

    expect(mockOnUpdateQuantity).toHaveBeenCalledWith('item-1', 2);
  });

  it('handles quantity decrease', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <CartPage
        items={mockCartItems}
        onUpdateQuantity={mockOnUpdateQuantity}
        onRemoveItem={mockOnRemoveItem}
        onCheckout={mockOnCheckout}
      />
    );

    const minusButtons = screen.getAllByRole('button');
    const airPodsMinusButton = minusButtons.find(
      button =>
        button.querySelector('svg[data-lucide="minus"]') &&
        button.closest('div')?.textContent?.includes('AirPods')
    );
    if (airPodsMinusButton) {
      await user.click(airPodsMinusButton);
    }

    expect(mockOnUpdateQuantity).toHaveBeenCalledWith('item-3', 1);
  });

  it('removes item when quantity reaches zero', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <CartPage
        items={mockCartItems}
        onUpdateQuantity={mockOnUpdateQuantity}
        onRemoveItem={mockOnRemoveItem}
        onCheckout={mockOnCheckout}
      />
    );

    const minusButtons = screen.getAllByRole('button');
    const iphoneMinusButton = minusButtons.find(
      button =>
        button.querySelector('svg[data-lucide="minus"]') &&
        button.closest('div')?.textContent?.includes('iPhone')
    );
    if (iphoneMinusButton) {
      await user.click(iphoneMinusButton);
    }

    expect(mockOnRemoveItem).toHaveBeenCalledWith('item-1');
  });

  it('handles remove item button click', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <CartPage
        items={mockCartItems}
        onUpdateQuantity={mockOnUpdateQuantity}
        onRemoveItem={mockOnRemoveItem}
        onCheckout={mockOnCheckout}
      />
    );

    const removeButtons = screen.getAllByRole('button');
    const trashButton = removeButtons.find(
      button =>
        button.querySelector('svg[data-lucide="trash"]') ||
        button.querySelector('svg[data-lucide="trash-2"]')
    );
    if (trashButton) {
      await user.click(trashButton);
    }

    expect(mockOnRemoveItem).toHaveBeenCalledWith('item-1');
  });

  it('displays order summary', () => {
    renderWithProviders(
      <CartPage
        items={mockCartItems}
        onUpdateQuantity={mockOnUpdateQuantity}
        onRemoveItem={mockOnRemoveItem}
        onCheckout={mockOnCheckout}
      />
    );

    expect(screen.getByText('cart.orderSummary')).toBeInTheDocument();
    expect(screen.getByText('cart.subtotal')).toBeInTheDocument();
    expect(screen.getByText('cart.estimatedTax')).toBeInTheDocument();
    expect(screen.getByText('cart.total')).toBeInTheDocument();
  });

  it('calculates totals correctly', () => {
    renderWithProviders(
      <CartPage
        items={mockCartItems}
        onUpdateQuantity={mockOnUpdateQuantity}
        onRemoveItem={mockOnRemoveItem}
        onCheckout={mockOnCheckout}
      />
    );

    // Subtotal: 500000 + 1200000 + (150000 * 2) = 2000000
    expect(screen.getByText('2,000,000 XAF')).toBeInTheDocument(); // Subtotal
    // Tax: 2000000 * 0.1 = 200000
    expect(screen.getByText('200,000 XAF')).toBeInTheDocument(); // Tax
    // Total: 2000000 + 200000 = 2200000
    expect(screen.getByText('2,200,000 XAF')).toBeInTheDocument(); // Total
  });

  it('handles checkout button click', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <CartPage
        items={mockCartItems}
        onUpdateQuantity={mockOnUpdateQuantity}
        onRemoveItem={mockOnRemoveItem}
        onCheckout={mockOnCheckout}
      />
    );

    const checkoutButton = screen.getByText('cart.proceedToCheckout');
    await user.click(checkoutButton);

    expect(mockOnCheckout).toHaveBeenCalledWith(mockCartItems);
  });

  it('disables checkout button when cart is empty', () => {
    renderWithProviders(
      <CartPage
        items={[]}
        onUpdateQuantity={mockOnUpdateQuantity}
        onRemoveItem={mockOnRemoveItem}
        onCheckout={mockOnCheckout}
      />
    );

    // Should not show checkout button in empty state
    expect(
      screen.queryByText('cart.proceedToCheckout')
    ).not.toBeInTheDocument();
  });

  it('shows processing state during checkout', async () => {
    const user = userEvent.setup();
    mockOnCheckout.mockImplementation(
      () => new Promise(resolve => setTimeout(resolve, 100))
    );

    renderWithProviders(
      <CartPage
        items={mockCartItems}
        onUpdateQuantity={mockOnUpdateQuantity}
        onRemoveItem={mockOnRemoveItem}
        onCheckout={mockOnCheckout}
      />
    );

    const checkoutButton = screen.getByText('cart.proceedToCheckout');
    await user.click(checkoutButton);

    expect(screen.getByText('cart.processing')).toBeInTheDocument();
    expect(checkoutButton).toBeDisabled();
  });

  it('handles checkout error', async () => {
    const user = userEvent.setup();
    const consoleSpy = jest
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    mockOnCheckout.mockRejectedValue(new Error('Checkout failed'));

    renderWithProviders(
      <CartPage
        items={mockCartItems}
        onUpdateQuantity={mockOnUpdateQuantity}
        onRemoveItem={mockOnRemoveItem}
        onCheckout={mockOnCheckout}
      />
    );

    const checkoutButton = screen.getByText('cart.proceedToCheckout');
    await user.click(checkoutButton);

    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith(
        'Checkout error:',
        expect.any(Error)
      );
    });

    consoleSpy.mockRestore();
  });

  it('displays continue shopping button', () => {
    renderWithProviders(
      <CartPage
        items={mockCartItems}
        onUpdateQuantity={mockOnUpdateQuantity}
        onRemoveItem={mockOnRemoveItem}
        onCheckout={mockOnCheckout}
      />
    );

    expect(screen.getByText('cart.continueShopping')).toBeInTheDocument();
  });

  it('displays delivery information', () => {
    renderWithProviders(
      <CartPage
        items={mockCartItems}
        onUpdateQuantity={mockOnUpdateQuantity}
        onRemoveItem={mockOnRemoveItem}
        onCheckout={mockOnCheckout}
      />
    );

    expect(screen.getByText('cart.deliveryInfo')).toBeInTheDocument();
    expect(screen.getByText('cart.deliveryEstimate')).toBeInTheDocument();
  });

  it('displays secure checkout message', () => {
    renderWithProviders(
      <CartPage
        items={mockCartItems}
        onUpdateQuantity={mockOnUpdateQuantity}
        onRemoveItem={mockOnRemoveItem}
        onCheckout={mockOnCheckout}
      />
    );

    expect(screen.getByText('cart.secureCheckout')).toBeInTheDocument();
  });

  it('displays item images', () => {
    renderWithProviders(
      <CartPage
        items={mockCartItems}
        onUpdateQuantity={mockOnUpdateQuantity}
        onRemoveItem={mockOnRemoveItem}
        onCheckout={mockOnCheckout}
      />
    );

    const images = screen.getAllByRole('img');
    expect(images).toHaveLength(3);
    expect(images[0]).toHaveAttribute('src', 'https://example.com/iphone.jpg');
    expect(images[0]).toHaveAttribute('alt', 'iPhone 15 Pro');
  });

  it('displays item totals correctly', () => {
    renderWithProviders(
      <CartPage
        items={mockCartItems}
        onUpdateQuantity={mockOnUpdateQuantity}
        onRemoveItem={mockOnRemoveItem}
        onCheckout={mockOnCheckout}
      />
    );

    // iPhone: 500000 * 1 = 500000
    expect(screen.getByText('500,000 XAF')).toBeInTheDocument();
    // MacBook: 1200000 * 1 = 1200000
    expect(screen.getByText('1,200,000 XAF')).toBeInTheDocument();
    // AirPods: 150000 * 2 = 300000
    expect(screen.getByText('300,000 XAF')).toBeInTheDocument();
  });

  it('handles empty cart continue shopping', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <CartPage
        items={[]}
        onUpdateQuantity={mockOnUpdateQuantity}
        onRemoveItem={mockOnRemoveItem}
        onCheckout={mockOnCheckout}
      />
    );

    const continueButton = screen.getByText('cart.empty.continueShopping');
    await user.click(continueButton);

    // Should navigate to games page (mocked in next/navigation)
    expect(continueButton).toBeInTheDocument();
  });

  it('applies correct CSS classes', () => {
    renderWithProviders(
      <CartPage
        items={mockCartItems}
        onUpdateQuantity={mockOnUpdateQuantity}
        onRemoveItem={mockOnRemoveItem}
        onCheckout={mockOnCheckout}
      />
    );

    const mainContainer = screen.getByText('cart.title').closest('div');
    expect(mainContainer).toHaveClass('min-h-screen', 'bg-gray-900', 'pt-20');
  });

  it('handles items with no size', () => {
    const itemsWithoutSize = [
      {
        ...mockCartItems[0],
        size: null,
      },
    ];

    renderWithProviders(
      <CartPage
        items={itemsWithoutSize}
        onUpdateQuantity={mockOnUpdateQuantity}
        onRemoveItem={mockOnRemoveItem}
        onCheckout={mockOnCheckout}
      />
    );

    expect(screen.queryByText('cart.size:')).not.toBeInTheDocument();
  });
});
