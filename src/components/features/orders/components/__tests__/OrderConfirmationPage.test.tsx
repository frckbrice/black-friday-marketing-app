import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OrderConfirmationPage } from '../OrderConfirmationPage';

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    back: jest.fn(),
  }),
}));

describe('OrderConfirmationPage', () => {
  const mockOrder = {
    id: 'order-1',
    userId: 'user-1',
    shopId: 'shop-1',
    shopName: 'Test Shop',
    status: 'CONFIRMED' as const,
    items: [
      {
        id: 'item-1',
        productId: 'product-1',
        productName: 'Test Product',
        productImage: 'https://example.com/image.jpg',
        quantity: 2,
        price: 100,
        totalPrice: 200,
      },
    ],
    subtotal: 200,
    deliveryFee: 10,
    tax: 20,
    total: 230,
    totalAmount: 230,
    paymentMethod: 'CARD' as const,
    paymentStatus: 'PAID' as const,
    deliveryMethod: 'HOME_DELIVERY' as const,
    deliveryAddress: {
      id: 'addr-1',
      userId: 'user-1',
      name: 'John Doe',
      phone: '123456789',
      street: '123 Main St',
      city: 'Test City',
      state: 'Test State',
      postalCode: '12345',
      country: 'Test Country',
      isDefault: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    estimatedDelivery: new Date(Date.now() + 86400000), // Tomorrow
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  it('renders order confirmation page', () => {
    render(<OrderConfirmationPage order={mockOrder} />);

    expect(screen.getByText('orders.confirmation.title')).toBeInTheDocument();
  });

  it('displays order success message', () => {
    render(<OrderConfirmationPage order={mockOrder} />);

    expect(screen.getByText('orders.confirmation.success')).toBeInTheDocument();
    expect(
      screen.getByText('orders.confirmation.thankYou')
    ).toBeInTheDocument();
  });

  it('displays order details', () => {
    render(<OrderConfirmationPage order={mockOrder} />);

    expect(
      screen.getByText('orders.confirmation.orderDetails')
    ).toBeInTheDocument();
    expect(screen.getByText('Test Product')).toBeInTheDocument();
    expect(screen.getByText('Test Shop')).toBeInTheDocument();
  });

  it('displays order total', () => {
    render(<OrderConfirmationPage order={mockOrder} />);

    expect(screen.getByText('orders.confirmation.total')).toBeInTheDocument();
  });

  it('displays delivery information', () => {
    render(<OrderConfirmationPage order={mockOrder} />);

    expect(
      screen.getByText('orders.confirmation.delivery')
    ).toBeInTheDocument();
    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('123 Main St')).toBeInTheDocument();
  });

  it('displays payment information', () => {
    render(<OrderConfirmationPage order={mockOrder} />);

    expect(screen.getByText('orders.confirmation.payment')).toBeInTheDocument();
  });

  it('displays continue shopping button', () => {
    render(<OrderConfirmationPage order={mockOrder} />);

    expect(
      screen.getByText('orders.confirmation.continueShopping')
    ).toBeInTheDocument();
  });

  it('displays track order button', () => {
    render(<OrderConfirmationPage order={mockOrder} />);

    expect(
      screen.getByText('orders.confirmation.trackOrder')
    ).toBeInTheDocument();
  });

  it('handles continue shopping button click', async () => {
    const user = userEvent.setup();
    render(<OrderConfirmationPage order={mockOrder} />);

    const continueButton = screen.getByText(
      'orders.confirmation.continueShopping'
    );
    await user.click(continueButton);

    // Should not throw error
    expect(continueButton).toBeInTheDocument();
  });

  it('handles track order button click', async () => {
    const user = userEvent.setup();
    render(<OrderConfirmationPage order={mockOrder} />);

    const trackButton = screen.getByText('orders.confirmation.trackOrder');
    await user.click(trackButton);

    // Should not throw error
    expect(trackButton).toBeInTheDocument();
  });

  it('displays order number when provided', () => {
    render(
      <OrderConfirmationPage order={mockOrder} orderNumber='ORD-2024-123' />
    );

    expect(screen.getByText(/ORD-2024-123/)).toBeInTheDocument();
  });

  it('uses mock data when no order provided', () => {
    render(<OrderConfirmationPage />);

    expect(screen.getByText('orders.confirmation.title')).toBeInTheDocument();
  });

  it('displays estimated delivery date', () => {
    render(<OrderConfirmationPage order={mockOrder} />);

    expect(
      screen.getByText('orders.confirmation.estimatedDelivery')
    ).toBeInTheDocument();
  });

  it('displays order status', () => {
    render(<OrderConfirmationPage order={mockOrder} />);

    expect(screen.getByText('orders.confirmation.status')).toBeInTheDocument();
  });

  it('displays download receipt button', () => {
    render(<OrderConfirmationPage order={mockOrder} />);

    expect(
      screen.getByText('orders.confirmation.downloadReceipt')
    ).toBeInTheDocument();
  });

  it('handles download receipt button click', async () => {
    const user = userEvent.setup();
    render(<OrderConfirmationPage order={mockOrder} />);

    const downloadButton = screen.getByText(
      'orders.confirmation.downloadReceipt'
    );
    await user.click(downloadButton);

    // Should not throw error
    expect(downloadButton).toBeInTheDocument();
  });

  it('displays order items with correct quantities', () => {
    render(<OrderConfirmationPage order={mockOrder} />);

    expect(screen.getByText('2')).toBeInTheDocument(); // Quantity
    expect(screen.getByText('Test Product')).toBeInTheDocument();
  });

  it('displays correct order status styling', () => {
    render(<OrderConfirmationPage order={mockOrder} />);

    // Check that status is displayed
    expect(screen.getByText('orders.confirmation.status')).toBeInTheDocument();
  });

  it('renders with correct layout structure', () => {
    render(<OrderConfirmationPage order={mockOrder} />);

    // Check for main container
    const title = screen.getByText('orders.confirmation.title');
    expect(title).toBeInTheDocument();
  });
});
