import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MarketplacePaymentModal } from '../MarketplacePaymentModal';

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
  }),
}));

// Mock useAuth
const mockUseAuth = jest.fn();
jest.mock('@/lib/contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

// Mock sonner
jest.mock('sonner', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

// Mock secure payment service
const mockSecurePaymentService = {
  processPayment: jest.fn(),
  generateTicket: jest.fn(),
};
jest.mock('@/lib/services/securePaymentService', () => ({
  securePaymentService: mockSecurePaymentService,
}));

describe('MarketplacePaymentModal', () => {
  const mockProduct = {
    id: '1',
    name: 'iPhone 15 Pro',
    description: 'Latest iPhone with advanced features',
    price: 999,
    currency: 'USD',
    originalPrice: 1099,
    discountPercentage: 9,
    images: ['https://example.com/iphone1.jpg'],
    category: 'Electronics',
    tags: ['smartphone', 'apple'],
    isAvailable: true,
    isFeatured: true,
    isNew: true,
    stockQuantity: 50,
    shopId: 'shop1',
    shop: {
      id: 'shop1',
      name: 'Apple Store',
      description: 'Official Apple Store',
      logo: 'https://example.com/apple-logo.jpg',
      rating: 4.8,
      reviewCount: 120,
      isVerified: true,
      isActive: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
    rating: 4.8,
    reviewCount: 120,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-15'),
  };

  const mockUser = {
    id: 'user1',
    email: 'user@example.com',
    firstName: 'John',
    lastName: 'Doe',
    role: 'USER' as const,
    status: 'ACTIVE' as const,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    phoneNumber: '+1234567890',
    avatar: undefined,
    preferences: {
      language: 'en',
      theme: 'light' as const,
      notifications: true,
      emailUpdates: true,
      smsUpdates: false,
      timezone: 'UTC',
      currency: 'USD',
    },
    twoFactorEnabled: false,
    notificationSettings: {
      email: true,
      sms: false,
      push: true,
      inApp: true,
      marketing: false,
      gameUpdates: true,
      winnerAnnouncements: true,
    },
    privacySettings: {
      profileVisibility: 'public' as const,
      showEmail: false,
      showPhone: false,
      allowContact: true,
      dataSharing: false,
    },
    emailVerified: true,
    phoneVerified: false,
    socialMedia: {},
  };

  const defaultProps = {
    product: mockProduct,
    isOpen: true,
    onClose: jest.fn(),
    onPaymentSuccess: jest.fn(),
    quantity: 1,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: mockUser,
    });
    mockSecurePaymentService.processPayment.mockResolvedValue({
      success: true,
      transactionId: 'txn123',
    });
    mockSecurePaymentService.generateTicket.mockResolvedValue({
      id: 'ticket1',
      ticketNumber: '123-456',
      qrCode: 'data:image/png;base64,test',
    });
  });

  it('renders payment modal when open', () => {
    render(<MarketplacePaymentModal {...defaultProps} />);

    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
    expect(screen.getByText('$999.00')).toBeInTheDocument();
  });

  it('does not render when closed', () => {
    render(<MarketplacePaymentModal {...defaultProps} isOpen={false} />);

    expect(screen.queryByText('iPhone 15 Pro')).not.toBeInTheDocument();
  });

  it('renders payment method selection', () => {
    render(<MarketplacePaymentModal {...defaultProps} />);

    expect(screen.getByText('MTN Mobile Money')).toBeInTheDocument();
    expect(screen.getByText('Orange Money')).toBeInTheDocument();
  });

  it('allows selecting payment method', async () => {
    const user = userEvent.setup();
    render(<MarketplacePaymentModal {...defaultProps} />);

    const orangeMoneyButton = screen.getByText('Orange Money');
    await user.click(orangeMoneyButton);

    expect(orangeMoneyButton).toHaveClass('ring-2', 'ring-orange-500');
  });

  it('renders phone number input', () => {
    render(<MarketplacePaymentModal {...defaultProps} />);

    const phoneInput = screen.getByPlaceholderText('Enter phone number');
    expect(phoneInput).toBeInTheDocument();
  });

  it('handles phone number input', async () => {
    const user = userEvent.setup();
    render(<MarketplacePaymentModal {...defaultProps} />);

    const phoneInput = screen.getByPlaceholderText('Enter phone number');
    await user.type(phoneInput, '+1234567890');

    expect(phoneInput).toHaveValue('+1234567890');
  });

  it('renders continue button', () => {
    render(<MarketplacePaymentModal {...defaultProps} />);

    expect(screen.getByText('Continue')).toBeInTheDocument();
  });

  it('validates phone number before proceeding', async () => {
    const user = userEvent.setup();
    render(<MarketplacePaymentModal {...defaultProps} />);

    const continueButton = screen.getByText('Continue');
    await user.click(continueButton);

    // Should show validation error
    expect(
      screen.getByText('Please enter a valid phone number')
    ).toBeInTheDocument();
  });

  it('proceeds to payment step with valid phone number', async () => {
    const user = userEvent.setup();
    render(<MarketplacePaymentModal {...defaultProps} />);

    const phoneInput = screen.getByPlaceholderText('Enter phone number');
    await user.type(phoneInput, '+1234567890');

    const continueButton = screen.getByText('Continue');
    await user.click(continueButton);

    await waitFor(() => {
      expect(screen.getByText('Confirm Payment')).toBeInTheDocument();
    });
  });

  it('renders payment confirmation step', async () => {
    const user = userEvent.setup();
    render(<MarketplacePaymentModal {...defaultProps} />);

    // Fill phone number and proceed
    const phoneInput = screen.getByPlaceholderText('Enter phone number');
    await user.type(phoneInput, '+1234567890');

    const continueButton = screen.getByText('Continue');
    await user.click(continueButton);

    await waitFor(() => {
      expect(screen.getByText('Confirm Payment')).toBeInTheDocument();
      expect(screen.getByText('$999.00')).toBeInTheDocument();
    });
  });

  it('handles payment processing', async () => {
    const user = userEvent.setup();
    render(<MarketplacePaymentModal {...defaultProps} />);

    // Fill phone number and proceed
    const phoneInput = screen.getByPlaceholderText('Enter phone number');
    await user.type(phoneInput, '+1234567890');

    const continueButton = screen.getByText('Continue');
    await user.click(continueButton);

    await waitFor(() => {
      expect(screen.getByText('Confirm Payment')).toBeInTheDocument();
    });

    // Click confirm payment
    const confirmButton = screen.getByText('Confirm Payment');
    await user.click(confirmButton);

    await waitFor(() => {
      expect(screen.getByText('Processing Payment...')).toBeInTheDocument();
    });
  });

  it('handles successful payment', async () => {
    const user = userEvent.setup();
    render(<MarketplacePaymentModal {...defaultProps} />);

    // Complete payment flow
    const phoneInput = screen.getByPlaceholderText('Enter phone number');
    await user.type(phoneInput, '+1234567890');

    const continueButton = screen.getByText('Continue');
    await user.click(continueButton);

    await waitFor(() => {
      expect(screen.getByText('Confirm Payment')).toBeInTheDocument();
    });

    const confirmButton = screen.getByText('Confirm Payment');
    await user.click(confirmButton);

    await waitFor(() => {
      expect(screen.getByText('Payment Successful!')).toBeInTheDocument();
    });
  });

  it('handles payment error', async () => {
    mockSecurePaymentService.processPayment.mockRejectedValue(
      new Error('Payment failed')
    );

    const user = userEvent.setup();
    render(<MarketplacePaymentModal {...defaultProps} />);

    // Complete payment flow
    const phoneInput = screen.getByPlaceholderText('Enter phone number');
    await user.type(phoneInput, '+1234567890');

    const continueButton = screen.getByText('Continue');
    await user.click(continueButton);

    await waitFor(() => {
      expect(screen.getByText('Confirm Payment')).toBeInTheDocument();
    });

    const confirmButton = screen.getByText('Confirm Payment');
    await user.click(confirmButton);

    await waitFor(() => {
      expect(screen.getByText('Payment Failed')).toBeInTheDocument();
    });
  });

  it('renders close button and handles close', async () => {
    const user = userEvent.setup();
    render(<MarketplacePaymentModal {...defaultProps} />);

    const closeButton = screen.getByRole('button', { name: /close/i });
    expect(closeButton).toBeInTheDocument();

    await user.click(closeButton);
    expect(defaultProps.onClose).toHaveBeenCalled();
  });

  it('handles quantity correctly', () => {
    render(<MarketplacePaymentModal {...defaultProps} quantity={3} />);

    expect(screen.getByText('$2,997.00')).toBeInTheDocument(); // 999 * 3
  });

  it('renders product information correctly', () => {
    render(<MarketplacePaymentModal {...defaultProps} />);

    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
    expect(
      screen.getByText('Latest iPhone with advanced features')
    ).toBeInTheDocument();
  });

  it('renders security features', () => {
    render(<MarketplacePaymentModal {...defaultProps} />);

    expect(screen.getByText('Secure Payment')).toBeInTheDocument();
    expect(
      screen.getByText('Your payment is protected by 256-bit SSL encryption')
    ).toBeInTheDocument();
  });

  it('handles different payment methods', async () => {
    const user = userEvent.setup();
    render(<MarketplacePaymentModal {...defaultProps} />);

    // Test MTN Mobile Money
    const mtnButton = screen.getByText('MTN Mobile Money');
    await user.click(mtnButton);

    expect(mtnButton).toHaveClass('ring-2', 'ring-blue-500');

    // Test Orange Money
    const orangeButton = screen.getByText('Orange Money');
    await user.click(orangeButton);

    expect(orangeButton).toHaveClass('ring-2', 'ring-orange-500');
  });

  it('validates phone number format', async () => {
    const user = userEvent.setup();
    render(<MarketplacePaymentModal {...defaultProps} />);

    const phoneInput = screen.getByPlaceholderText('Enter phone number');

    // Test invalid phone number
    await user.type(phoneInput, '123');

    const continueButton = screen.getByText('Continue');
    await user.click(continueButton);

    expect(
      screen.getByText('Please enter a valid phone number')
    ).toBeInTheDocument();
  });

  it('renders loading state during processing', async () => {
    const user = userEvent.setup();
    render(<MarketplacePaymentModal {...defaultProps} />);

    // Complete payment flow
    const phoneInput = screen.getByPlaceholderText('Enter phone number');
    await user.type(phoneInput, '+1234567890');

    const continueButton = screen.getByText('Continue');
    await user.click(continueButton);

    await waitFor(() => {
      expect(screen.getByText('Confirm Payment')).toBeInTheDocument();
    });

    const confirmButton = screen.getByText('Confirm Payment');
    await user.click(confirmButton);

    await waitFor(() => {
      expect(screen.getByText('Processing Payment...')).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /processing/i })
      ).toBeDisabled();
    });
  });

  it('calls onPaymentSuccess when payment succeeds', async () => {
    const user = userEvent.setup();
    render(<MarketplacePaymentModal {...defaultProps} />);

    // Complete payment flow
    const phoneInput = screen.getByPlaceholderText('Enter phone number');
    await user.type(phoneInput, '+1234567890');

    const continueButton = screen.getByText('Continue');
    await user.click(continueButton);

    await waitFor(() => {
      expect(screen.getByText('Confirm Payment')).toBeInTheDocument();
    });

    const confirmButton = screen.getByText('Confirm Payment');
    await user.click(confirmButton);

    await waitFor(() => {
      expect(defaultProps.onPaymentSuccess).toHaveBeenCalled();
    });
  });

  it('handles payment cancellation', async () => {
    const user = userEvent.setup();
    render(<MarketplacePaymentModal {...defaultProps} />);

    // Fill phone number and proceed
    const phoneInput = screen.getByPlaceholderText('Enter phone number');
    await user.type(phoneInput, '+1234567890');

    const continueButton = screen.getByText('Continue');
    await user.click(continueButton);

    await waitFor(() => {
      expect(screen.getByText('Confirm Payment')).toBeInTheDocument();
    });

    // Click back button
    const backButton = screen.getByText('Back');
    await user.click(backButton);

    // Should go back to details step
    expect(screen.getByText('Select Payment Method')).toBeInTheDocument();
  });
});
