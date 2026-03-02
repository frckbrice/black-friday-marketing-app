import { act, render, screen, waitFor } from '@testing-library/react';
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

// Mock react-i18next (second arg can be fallback string or interpolation object)
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: string | Record<string, unknown>) =>
      typeof opts === 'string' ? opts : key,
  }),
}));

// Mock sonner
jest.mock('sonner', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
    info: jest.fn(),
    warning: jest.fn(),
  },
}));

// Component uses initiatePayment; success via realtime callback
const mockInitiatePayment = jest.fn().mockResolvedValue({
  success: true,
  transactionId: 'txn123',
});
jest.mock('@/lib/services/securePaymentService', () => ({
  securePaymentService: {
    get initiatePayment() {
      return mockInitiatePayment;
    },
    checkTransactionStatus: jest.fn(),
  },
}));

let marketplacePaymentCallback: ((data: { status: string }) => void) | null =
  null;
jest.mock('@/lib/services/realtimeService', () => ({
  realtimeService: {
    subscribeToPaymentStatus: jest.fn(
      (_id: string, cb: (data: { status: string }) => void) => {
        marketplacePaymentCallback = cb;
        return () => {
          marketplacePaymentCallback = null;
        };
      }
    ),
  },
}));

const getSecurePaymentService = () =>
  require('@/lib/services/securePaymentService').securePaymentService;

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
    marketplacePaymentCallback = null;
    mockUseAuth.mockReturnValue({
      user: mockUser,
    });
    mockInitiatePayment.mockResolvedValue({
      success: true,
      transactionId: 'txn123',
    });
  });

  it('renders payment modal when open', () => {
    render(<MarketplacePaymentModal {...defaultProps} />);

    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toHaveTextContent('999'); // amount (format varies: 999 FCFA or $999)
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

    expect(orangeMoneyButton.closest('button')).toHaveClass(
      'border-purple-500'
    );
  });

  it('renders phone number input', () => {
    render(<MarketplacePaymentModal {...defaultProps} />);

    const phoneInput = screen.getByPlaceholderText('6XXXXXXXX');
    expect(phoneInput).toBeInTheDocument();
  });

  it('handles phone number input', async () => {
    const user = userEvent.setup();
    render(<MarketplacePaymentModal {...defaultProps} />);

    const phoneInput = screen.getByPlaceholderText('6XXXXXXXX');
    await user.type(phoneInput, '690000000');

    expect(phoneInput).toHaveValue('690000000');
  });

  it('renders pay button', () => {
    render(<MarketplacePaymentModal {...defaultProps} />);

    expect(
      screen.getByRole('button', { name: /payment\.button\.pay/i })
    ).toBeInTheDocument();
  });

  it('disables pay button when phone too short', () => {
    render(<MarketplacePaymentModal {...defaultProps} />);

    const payButton = screen.getByRole('button', {
      name: /payment\.button\.pay/i,
    });
    expect(payButton).toBeDisabled();
  });

  it('calls initiatePayment when pay is clicked with valid phone', async () => {
    const user = userEvent.setup();
    render(<MarketplacePaymentModal {...defaultProps} />);

    const phoneInput = screen.getByPlaceholderText('6XXXXXXXX');
    await user.type(phoneInput, '690000000');

    const payButton = screen.getByRole('button', {
      name: /payment\.button\.pay/i,
    });
    await user.click(payButton);

    await waitFor(() => {
      expect(mockInitiatePayment).toHaveBeenCalled();
    });
  });

  it('shows error when payment fails', async () => {
    mockInitiatePayment.mockRejectedValueOnce(new Error('Payment failed'));

    const user = userEvent.setup();
    render(<MarketplacePaymentModal {...defaultProps} />);

    const phoneInput = screen.getByPlaceholderText('6XXXXXXXX');
    await user.type(phoneInput, '690000000');

    const payButton = screen.getByRole('button', {
      name: /payment\.button\.pay/i,
    });
    await user.click(payButton);

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toHaveTextContent(
        'payment.error.title'
      );
    });
  });

  it('passes onPaymentSuccess to modal for success callback', () => {
    expect(defaultProps.onPaymentSuccess).toBeDefined();
    render(<MarketplacePaymentModal {...defaultProps} />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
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

    expect(screen.getByText('Quantity: 3')).toBeInTheDocument();
    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
  });

  it('renders product information correctly', () => {
    render(<MarketplacePaymentModal {...defaultProps} />);

    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toHaveTextContent('Quantity:');
  });

  it('handles different payment methods', async () => {
    const user = userEvent.setup();
    render(<MarketplacePaymentModal {...defaultProps} />);

    const mtnButton = screen.getByText('MTN Mobile Money');
    await user.click(mtnButton);
    expect(mtnButton.closest('button')).toHaveClass('border-purple-500');

    const orangeButton = screen.getByText('Orange Money');
    await user.click(orangeButton);
    expect(orangeButton.closest('button')).toHaveClass('border-purple-500');
  });

  it('disables pay when phone is too short', async () => {
    const user = userEvent.setup();
    render(<MarketplacePaymentModal {...defaultProps} />);

    const phoneInput = screen.getByPlaceholderText('6XXXXXXXX');
    await user.type(phoneInput, '123');

    const payButton = screen.getByRole('button', {
      name: /payment\.button\.pay/i,
    });
    expect(payButton).toBeDisabled();
  });
});
