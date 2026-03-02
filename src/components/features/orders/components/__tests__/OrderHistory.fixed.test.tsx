import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import OrderHistory from '../OrderHistory';

// Mock all the dependencies
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
  }),
}));

jest.mock('../../api/queries', () => ({
  useOrders: jest.fn(),
}));

jest.mock('@/lib/contexts/AuthContext', () => ({
  useAuth: jest.fn(),
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'en' },
  }),
}));

describe('OrderHistory Fixed Test', () => {
  const mockOrders = [
    {
      id: 'order-1',
      orderNumber: 'ORD-001',
      shopName: 'Tech Store',
      userId: 'test-user-1',
      items: [
        {
          id: 'item-1',
          productId: 'prod-1',
          productName: 'iPhone 15 Pro',
          productImage: 'https://example.com/iphone.jpg',
          price: 500000,
          quantity: 1,
          size: '128GB',
        },
      ],
      totalAmount: 555000,
      total: 555000,
      currency: 'XAF',
      status: 'PENDING',
      deliveryMethod: {
        id: 'delivery-1',
        name: 'Standard Delivery',
        price: 5000,
      },
      paymentStatus: 'PENDING',
      shippingAddress: {
        fullName: 'John Doe',
        streetAddress: '123 Main St',
        city: 'Douala',
        state: 'Littoral',
        postalCode: '1000',
        country: 'Cameroon',
      },
      createdAt: new Date('2024-01-15'),
      updatedAt: new Date('2024-01-15'),
    },
  ];

  const mockUseOrders = {
    data: {
      orders: mockOrders,
      total: 1,
    },
    isLoading: false,
    error: null,
  };

  beforeEach(() => {
    jest.clearAllMocks();

    const { useOrders } = require('../../api/queries');
    useOrders.mockReturnValue(mockUseOrders);

    const { useAuth } = require('@/lib/contexts/AuthContext');
    useAuth.mockReturnValue({
      user: {
        id: 'test-user-1',
        email: 'test@example.com',
        displayName: 'Test User',
      },
      loading: false,
    });
  });

  const renderComponent = () => {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    return render(
      <QueryClientProvider client={queryClient}>
        <OrderHistory />
      </QueryClientProvider>
    );
  };

  it('renders order history with correct title', () => {
    renderComponent();
    expect(screen.getByText('orderHistory.title')).toBeInTheDocument();
  });

  it('displays search input', () => {
    renderComponent();
    expect(
      screen.getByPlaceholderText('orderHistory.searchPlaceholder')
    ).toBeInTheDocument();
  });

  it('displays all orders', () => {
    renderComponent();
    expect(screen.getByText(/ORD-001/)).toBeInTheDocument();
    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
  });

  it('displays order amounts', () => {
    renderComponent();
    expect(screen.getByText('555,000 XAF')).toBeInTheDocument();
  });

  it('handles search input change', async () => {
    const user = userEvent.setup();
    renderComponent();

    const searchInput = screen.getByPlaceholderText(
      'orderHistory.searchPlaceholder'
    );
    await user.type(searchInput, 'iPhone');

    expect(searchInput).toHaveValue('iPhone');
  });

  it('handles loading state', () => {
    const { useOrders } = require('../../api/queries');
    useOrders.mockReturnValue({
      data: null,
      isLoading: true,
      error: null,
    });

    renderComponent();

    // Should show loading skeleton
    expect(screen.getByText('orderHistory.title')).toBeInTheDocument();
    expect(screen.getByText('orderHistory.subtitle')).toBeInTheDocument();
  });

  it('handles error state', () => {
    const { useOrders } = require('../../api/queries');
    useOrders.mockReturnValue({
      data: null,
      isLoading: false,
      error: new Error('Failed to fetch orders'),
    });

    renderComponent();

    expect(screen.getByText('orderHistory.error.title')).toBeInTheDocument();
  });

  it('displays empty state when no orders', () => {
    const { useOrders } = require('../../api/queries');
    useOrders.mockReturnValue({
      data: { orders: [], total: 0 },
      isLoading: false,
      error: null,
    });

    renderComponent();

    expect(screen.getByText('orderHistory.noOrders')).toBeInTheDocument();
  });
});
