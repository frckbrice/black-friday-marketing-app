import { renderWithProviders } from '@/test-utils/test-providers';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CheckoutPage from '../CheckoutPage';

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
  }),
}));

// Mock the orders API
jest.mock('../../api/mutations', () => ({
  useCreateOrder: jest.fn(),
}));

jest.mock('../../api/queries', () => ({
  useAddresses: jest.fn(),
  useDeliveryMethods: jest.fn(),
}));

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

// Mock the auth context
jest.mock('@/lib/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 'test-user-1',
      email: 'test@example.com',
      displayName: 'Test User',
    },
    loading: false,
  }),
}));

describe('CheckoutPage', () => {
  const mockOnBack = jest.fn();
  const mockCreateOrder = jest.fn();

  const mockItems = [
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
  ];

  const mockAddresses = [
    {
      id: 'addr-1',
      userId: 'test-user-1',
      fullName: 'John Doe',
      phoneNumber: '+237123456789',
      streetAddress: '123 Main St',
      city: 'Douala',
      state: 'Littoral',
      postalCode: '1000',
      country: 'Cameroon',
      type: 'HOME' as const,
      isDefault: true,
    },
  ];

  const mockDeliveryMethods = [
    {
      id: 'delivery-1',
      name: 'Standard Delivery',
      description: '5-7 business days',
      price: 5000,
      estimatedDays: 5,
    },
    {
      id: 'delivery-2',
      name: 'Express Delivery',
      description: '2-3 business days',
      price: 10000,
      estimatedDays: 2,
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();

    const { useCreateOrder } = require('../../api/mutations');
    const { useAddresses, useDeliveryMethods } = require('../../api/queries');

    useCreateOrder.mockReturnValue({
      mutateAsync: mockCreateOrder,
    });

    useAddresses.mockReturnValue({
      data: mockAddresses,
    });

    useDeliveryMethods.mockReturnValue({
      data: mockDeliveryMethods,
    });
  });

  it('renders checkout page with correct title', () => {
    renderWithProviders(
      <CheckoutPage
        items={mockItems}
        shopId='shop-1'
        shopName='Tech Store'
        onBack={mockOnBack}
      />
    );

    expect(screen.getByText('checkout.title')).toBeInTheDocument();
  });

  it('displays order summary', () => {
    renderWithProviders(
      <CheckoutPage
        items={mockItems}
        shopId='shop-1'
        shopName='Tech Store'
        onBack={mockOnBack}
      />
    );

    expect(screen.getByText('checkout.orderSummary')).toBeInTheDocument();
    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
    expect(screen.getByText('500,000 XAF')).toBeInTheDocument();
  });

  it('displays address selection section', () => {
    renderWithProviders(
      <CheckoutPage
        items={mockItems}
        shopId='shop-1'
        shopName='Tech Store'
        onBack={mockOnBack}
      />
    );

    expect(screen.getByText('checkout.shippingAddress')).toBeInTheDocument();
    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(
      screen.getByText('123 Main St, Douala, Littoral 1000, Cameroon')
    ).toBeInTheDocument();
  });

  it('displays delivery method selection', () => {
    renderWithProviders(
      <CheckoutPage
        items={mockItems}
        shopId='shop-1'
        shopName='Tech Store'
        onBack={mockOnBack}
      />
    );

    expect(screen.getByText('checkout.deliveryMethod')).toBeInTheDocument();
    expect(screen.getByText('Standard Delivery')).toBeInTheDocument();
    expect(screen.getByText('Express Delivery')).toBeInTheDocument();
  });

  it('displays payment method selection', () => {
    renderWithProviders(
      <CheckoutPage
        items={mockItems}
        shopId='shop-1'
        shopName='Tech Store'
        onBack={mockOnBack}
      />
    );

    expect(screen.getByText('checkout.paymentMethod')).toBeInTheDocument();
    expect(
      screen.getByText('checkout.paymentMethods.mobileMoney')
    ).toBeInTheDocument();
    expect(
      screen.getByText('checkout.paymentMethods.creditCard')
    ).toBeInTheDocument();
    expect(
      screen.getByText('checkout.paymentMethods.paypal')
    ).toBeInTheDocument();
  });

  it('handles address selection', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <CheckoutPage
        items={mockItems}
        shopId='shop-1'
        shopName='Tech Store'
        onBack={mockOnBack}
      />
    );

    const addressRadio = screen.getByDisplayValue('addr-1');
    await user.click(addressRadio);

    expect(addressRadio).toBeChecked();
  });

  it('handles delivery method selection', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <CheckoutPage
        items={mockItems}
        shopId='shop-1'
        shopName='Tech Store'
        onBack={mockOnBack}
      />
    );

    const deliveryRadio = screen.getByDisplayValue('delivery-1');
    await user.click(deliveryRadio);

    expect(deliveryRadio).toBeChecked();
  });

  it('handles payment method selection', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <CheckoutPage
        items={mockItems}
        shopId='shop-1'
        shopName='Tech Store'
        onBack={mockOnBack}
      />
    );

    const creditCardRadio = screen.getByDisplayValue('CREDIT_CARD');
    await user.click(creditCardRadio);

    expect(creditCardRadio).toBeChecked();
  });

  it('calculates totals correctly', () => {
    renderWithProviders(
      <CheckoutPage
        items={mockItems}
        shopId='shop-1'
        shopName='Tech Store'
        onBack={mockOnBack}
      />
    );

    // Subtotal: 500000
    expect(screen.getByText('500,000 XAF')).toBeInTheDocument();
    // Tax: 500000 * 0.1 = 50000
    expect(screen.getByText('50,000 XAF')).toBeInTheDocument();
    // Total: 500000 + 50000 + 5000 = 555000
    expect(screen.getByText('555,000 XAF')).toBeInTheDocument();
  });

  it('handles place order button click', async () => {
    const user = userEvent.setup();
    mockCreateOrder.mockResolvedValue({ id: 'order-1' });

    renderWithProviders(
      <CheckoutPage
        items={mockItems}
        shopId='shop-1'
        shopName='Tech Store'
        onBack={mockOnBack}
      />
    );

    // Select address and delivery method
    const addressRadio = screen.getByDisplayValue('addr-1');
    const deliveryRadio = screen.getByDisplayValue('delivery-1');
    await user.click(addressRadio);
    await user.click(deliveryRadio);

    const placeOrderButton = screen.getByText('checkout.placeOrder');
    await user.click(placeOrderButton);

    await waitFor(() => {
      expect(mockCreateOrder).toHaveBeenCalledWith({
        items: mockItems,
        addressId: 'addr-1',
        deliveryMethodId: 'delivery-1',
        paymentMethod: 'MOBILE_MONEY',
        shopId: 'shop-1',
        userId: 'test-user-1',
      });
    });
  });

  it('shows validation errors when required fields are missing', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <CheckoutPage
        items={mockItems}
        shopId='shop-1'
        shopName='Tech Store'
        onBack={mockOnBack}
      />
    );

    const placeOrderButton = screen.getByText('checkout.placeOrder');
    await user.click(placeOrderButton);

    expect(
      screen.getByText('checkout.errors.selectAddress')
    ).toBeInTheDocument();
    expect(
      screen.getByText('checkout.errors.selectDeliveryMethod')
    ).toBeInTheDocument();
  });

  it('shows processing state during order creation', async () => {
    const user = userEvent.setup();
    mockCreateOrder.mockImplementation(
      () => new Promise(resolve => setTimeout(resolve, 100))
    );

    renderWithProviders(
      <CheckoutPage
        items={mockItems}
        shopId='shop-1'
        shopName='Tech Store'
        onBack={mockOnBack}
      />
    );

    // Select required fields
    const addressRadio = screen.getByDisplayValue('addr-1');
    const deliveryRadio = screen.getByDisplayValue('delivery-1');
    await user.click(addressRadio);
    await user.click(deliveryRadio);

    const placeOrderButton = screen.getByText('checkout.placeOrder');
    await user.click(placeOrderButton);

    expect(screen.getByText('checkout.processing')).toBeInTheDocument();
    expect(placeOrderButton).toBeDisabled();
  });

  it('handles order creation error', async () => {
    const user = userEvent.setup();
    const consoleSpy = jest
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    mockCreateOrder.mockRejectedValue(new Error('Order creation failed'));

    renderWithProviders(
      <CheckoutPage
        items={mockItems}
        shopId='shop-1'
        shopName='Tech Store'
        onBack={mockOnBack}
      />
    );

    // Select required fields
    const addressRadio = screen.getByDisplayValue('addr-1');
    const deliveryRadio = screen.getByDisplayValue('delivery-1');
    await user.click(addressRadio);
    await user.click(deliveryRadio);

    const placeOrderButton = screen.getByText('checkout.placeOrder');
    await user.click(placeOrderButton);

    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith(
        'Order creation error:',
        expect.any(Error)
      );
    });

    consoleSpy.mockRestore();
  });

  it('handles back button click', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <CheckoutPage
        items={mockItems}
        shopId='shop-1'
        shopName='Tech Store'
        onBack={mockOnBack}
      />
    );

    const backButton = screen.getByText('checkout.backToCart');
    await user.click(backButton);

    expect(mockOnBack).toHaveBeenCalled();
  });

  it('shows add address button when no addresses', () => {
    const { useAddresses } = require('../../api/queries');
    useAddresses.mockReturnValue({
      data: [],
    });

    renderWithProviders(
      <CheckoutPage
        items={mockItems}
        shopId='shop-1'
        shopName='Tech Store'
        onBack={mockOnBack}
      />
    );

    expect(screen.getByText('checkout.addAddress')).toBeInTheDocument();
  });

  it('shows add address form when add address button is clicked', async () => {
    const user = userEvent.setup();
    const { useAddresses } = require('../../api/queries');
    useAddresses.mockReturnValue({
      data: [],
    });

    renderWithProviders(
      <CheckoutPage
        items={mockItems}
        shopId='shop-1'
        shopName='Tech Store'
        onBack={mockOnBack}
      />
    );

    const addAddressButton = screen.getByText('checkout.addAddress');
    await user.click(addAddressButton);

    expect(screen.getByText('addressForm.addTitle')).toBeInTheDocument();
  });

  it('displays delivery method prices', () => {
    renderWithProviders(
      <CheckoutPage
        items={mockItems}
        shopId='shop-1'
        shopName='Tech Store'
        onBack={mockOnBack}
      />
    );

    expect(screen.getByText('5,000 XAF')).toBeInTheDocument(); // Standard delivery
    expect(screen.getByText('10,000 XAF')).toBeInTheDocument(); // Express delivery
  });

  it('displays delivery method descriptions', () => {
    renderWithProviders(
      <CheckoutPage
        items={mockItems}
        shopId='shop-1'
        shopName='Tech Store'
        onBack={mockOnBack}
      />
    );

    expect(screen.getByText('5-7 business days')).toBeInTheDocument();
    expect(screen.getByText('2-3 business days')).toBeInTheDocument();
  });

  it('handles multiple items correctly', () => {
    const multipleItems = [
      ...mockItems,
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
    ];

    renderWithProviders(
      <CheckoutPage
        items={multipleItems}
        shopId='shop-1'
        shopName='Tech Store'
        onBack={mockOnBack}
      />
    );

    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
    expect(screen.getByText('MacBook Pro')).toBeInTheDocument();
    // Subtotal: 500000 + 1200000 = 1700000
    expect(screen.getByText('1,700,000 XAF')).toBeInTheDocument();
  });

  it('applies correct CSS classes', () => {
    renderWithProviders(
      <CheckoutPage
        items={mockItems}
        shopId='shop-1'
        shopName='Tech Store'
        onBack={mockOnBack}
      />
    );

    const mainContainer = screen.getByText('checkout.title').closest('div');
    expect(mainContainer).toHaveClass('min-h-screen', 'bg-gray-900', 'pt-20');
  });

  it('handles empty items array', () => {
    renderWithProviders(
      <CheckoutPage
        items={[]}
        shopId='shop-1'
        shopName='Tech Store'
        onBack={mockOnBack}
      />
    );

    expect(screen.getByText('checkout.title')).toBeInTheDocument();
    // Should not show order summary when no items
    expect(screen.queryByText('checkout.orderSummary')).not.toBeInTheDocument();
  });
});
