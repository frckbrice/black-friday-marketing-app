import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OrderTrackingPage } from '../OrderTrackingPage';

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

// Mock API hooks
jest.mock('../api/queries', () => ({
  useOrderTracking: jest.fn(),
}));

jest.mock('../api/mutations', () => ({
  useCancelOrder: jest.fn(),
}));

describe('OrderTrackingPage', () => {
  const mockTrackingData = {
    order: {
      id: 'order-1',
      userId: 'user-1',
      shopId: 'shop-1',
      shopName: 'Test Shop',
      status: 'SHIPPED',
      items: [
        {
          id: 'item-1',
          productId: 'product-1',
          productName: 'Test Product',
          productImage: 'https://example.com/image.jpg',
          quantity: 1,
          price: 100,
          totalPrice: 100,
        },
      ],
      subtotal: 100,
      deliveryFee: 10,
      tax: 10,
      total: 120,
      totalAmount: 120,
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
      estimatedDelivery: new Date(Date.now() + 86400000),
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    trackingEvents: [
      {
        id: 'event-1',
        orderId: 'order-1',
        status: 'ORDER_PLACED',
        message: 'Order placed successfully',
        timestamp: new Date(Date.now() - 86400000),
        location: 'Online',
      },
      {
        id: 'event-2',
        orderId: 'order-1',
        status: 'SHIPPED',
        message: 'Order shipped',
        timestamp: new Date(),
        location: 'Warehouse',
      },
    ],
  };

  const mockCancelOrder = {
    mutate: jest.fn(),
    isPending: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();

    const { useOrderTracking } = require('../api/queries');
    const { useCancelOrder } = require('../api/mutations');

    useOrderTracking.mockReturnValue({
      data: mockTrackingData,
      isLoading: false,
      error: null,
      refetch: jest.fn(),
      isRefetching: false,
    });

    useCancelOrder.mockReturnValue(mockCancelOrder);
  });

  it('renders order tracking page', () => {
    render(<OrderTrackingPage orderId='order-1' />);

    expect(screen.getByText('orders.tracking.title')).toBeInTheDocument();
  });

  it('displays order information', () => {
    render(<OrderTrackingPage orderId='order-1' />);

    expect(screen.getByText('orders.tracking.orderInfo')).toBeInTheDocument();
    expect(screen.getByText('Test Product')).toBeInTheDocument();
    expect(screen.getByText('Test Shop')).toBeInTheDocument();
  });

  it('displays tracking events', () => {
    render(<OrderTrackingPage orderId='order-1' />);

    expect(screen.getByText('orders.tracking.timeline')).toBeInTheDocument();
    expect(screen.getByText('Order placed successfully')).toBeInTheDocument();
    expect(screen.getByText('Order shipped')).toBeInTheDocument();
  });

  it('displays delivery address', () => {
    render(<OrderTrackingPage orderId='order-1' />);

    expect(
      screen.getByText('orders.tracking.deliveryAddress')
    ).toBeInTheDocument();
    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('123 Main St')).toBeInTheDocument();
  });

  it('displays back button', () => {
    render(<OrderTrackingPage orderId='order-1' />);

    expect(screen.getByText('common.back')).toBeInTheDocument();
  });

  it('displays refresh button', () => {
    render(<OrderTrackingPage orderId='order-1' />);

    expect(screen.getByText('orders.tracking.refresh')).toBeInTheDocument();
  });

  it('handles back button click', async () => {
    const user = userEvent.setup();
    render(<OrderTrackingPage orderId='order-1' />);

    const backButton = screen.getByText('common.back');
    await user.click(backButton);

    // Should not throw error
    expect(backButton).toBeInTheDocument();
  });

  it('handles refresh button click', async () => {
    const user = userEvent.setup();
    const mockRefetch = jest.fn();

    const { useOrderTracking } = require('../api/queries');
    useOrderTracking.mockReturnValue({
      data: mockTrackingData,
      isLoading: false,
      error: null,
      refetch: mockRefetch,
      isRefetching: false,
    });

    render(<OrderTrackingPage orderId='order-1' />);

    const refreshButton = screen.getByText('orders.tracking.refresh');
    await user.click(refreshButton);

    expect(mockRefetch).toHaveBeenCalled();
  });

  it('displays cancel order button for cancellable orders', () => {
    const cancellableTrackingData = {
      ...mockTrackingData,
      order: {
        ...mockTrackingData.order,
        status: 'PENDING',
      },
    };

    const { useOrderTracking } = require('../api/queries');
    useOrderTracking.mockReturnValue({
      data: cancellableTrackingData,
      isLoading: false,
      error: null,
      refetch: jest.fn(),
      isRefetching: false,
    });

    render(<OrderTrackingPage orderId='order-1' />);

    expect(screen.getByText('orders.tracking.cancelOrder')).toBeInTheDocument();
  });

  it('handles cancel order button click', async () => {
    const user = userEvent.setup();
    const cancellableTrackingData = {
      ...mockTrackingData,
      order: {
        ...mockTrackingData.order,
        status: 'PENDING',
      },
    };

    const { useOrderTracking } = require('../api/queries');
    useOrderTracking.mockReturnValue({
      data: cancellableTrackingData,
      isLoading: false,
      error: null,
      refetch: jest.fn(),
      isRefetching: false,
    });

    render(<OrderTrackingPage orderId='order-1' />);

    const cancelButton = screen.getByText('orders.tracking.cancelOrder');
    await user.click(cancelButton);

    expect(
      screen.getByText('orders.tracking.cancelConfirmation')
    ).toBeInTheDocument();
  });

  it('handles loading state', () => {
    const { useOrderTracking } = require('../api/queries');
    useOrderTracking.mockReturnValue({
      data: null,
      isLoading: true,
      error: null,
      refetch: jest.fn(),
      isRefetching: false,
    });

    render(<OrderTrackingPage orderId='order-1' />);

    expect(screen.getByText('common.loading')).toBeInTheDocument();
  });

  it('handles error state', () => {
    const { useOrderTracking } = require('../api/queries');
    useOrderTracking.mockReturnValue({
      data: null,
      isLoading: false,
      error: new Error('Failed to load'),
      refetch: jest.fn(),
      isRefetching: false,
    });

    render(<OrderTrackingPage orderId='order-1' />);

    expect(screen.getByText('orders.tracking.error')).toBeInTheDocument();
  });

  it('displays estimated delivery date', () => {
    render(<OrderTrackingPage orderId='order-1' />);

    expect(
      screen.getByText('orders.tracking.estimatedDelivery')
    ).toBeInTheDocument();
  });

  it('displays order status correctly', () => {
    render(<OrderTrackingPage orderId='order-1' />);

    expect(screen.getByText('orders.tracking.status')).toBeInTheDocument();
  });

  it('displays tracking number when available', () => {
    const trackingDataWithNumber = {
      ...mockTrackingData,
      trackingNumber: 'TRK123456789',
    };

    const { useOrderTracking } = require('../api/queries');
    useOrderTracking.mockReturnValue({
      data: trackingDataWithNumber,
      isLoading: false,
      error: null,
      refetch: jest.fn(),
      isRefetching: false,
    });

    render(<OrderTrackingPage orderId='order-1' />);

    expect(screen.getByText('TRK123456789')).toBeInTheDocument();
  });

  it('handles empty tracking events', () => {
    const emptyTrackingData = {
      ...mockTrackingData,
      trackingEvents: [],
    };

    const { useOrderTracking } = require('../api/queries');
    useOrderTracking.mockReturnValue({
      data: emptyTrackingData,
      isLoading: false,
      error: null,
      refetch: jest.fn(),
      isRefetching: false,
    });

    render(<OrderTrackingPage orderId='order-1' />);

    expect(screen.getByText('orders.tracking.noEvents')).toBeInTheDocument();
  });

  it('displays correct status icons', () => {
    render(<OrderTrackingPage orderId='order-1' />);

    // Check that icons are rendered (they should be in the DOM as SVG elements)
    const svgElements = screen.getAllByRole('img', { hidden: true });
    expect(svgElements.length).toBeGreaterThan(0);
  });

  it('handles refetching state', () => {
    const { useOrderTracking } = require('../api/queries');
    useOrderTracking.mockReturnValue({
      data: mockTrackingData,
      isLoading: false,
      error: null,
      refetch: jest.fn(),
      isRefetching: true,
    });

    render(<OrderTrackingPage orderId='order-1' />);

    // Should show loading state on refresh button
    expect(screen.getByText('common.loading')).toBeInTheDocument();
  });
});
