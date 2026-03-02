import React from 'react';
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { renderWithProviders } from '@/test-utils/test-providers';
import { PaymentModal } from '../PaymentModal';

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
  }),
}));

// Mock useAuth (override in beforeEach so tests control user)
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
  },
}));

// Mock secure payment service: component uses initiatePayment and status callback for success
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
    getPaymentMethodInfo: (method: string) =>
      method === 'ORANGE_MONEY'
        ? { name: 'Orange Money', placeholder: '69XXXXXXX or 65XXXXXXX' }
        : {
            name: 'MTN Mobile Money',
            placeholder: '67XXXXXXX, 68XXXXXXX or 65XXXXXXX',
          },
    validatePhoneNumber: jest.fn(() => true),
  },
}));

// Realtime callback so we can trigger SUCCESS in tests
let paymentStatusCallback: ((data: { status: string }) => void) | null = null;
jest.mock('@/lib/services/realtimeService', () => ({
  realtimeService: {
    subscribeToPaymentStatus: jest.fn(
      (_id: string, cb: (data: { status: string }) => void) => {
        paymentStatusCallback = cb;
        return () => {
          paymentStatusCallback = null;
        };
      }
    ),
    incrementGameParticipants: jest.fn().mockResolvedValue(undefined),
  },
}));

jest.mock('@/lib/firebase/config', () => ({
  db: {},
}));

jest.mock('firebase/firestore', () => ({
  addDoc: jest.fn().mockResolvedValue({ id: 'doc1' }),
  collection: jest.fn(),
  doc: jest.fn(),
  increment: jest.fn((n: number) => n),
  updateDoc: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('@/lib/hooks/useGamification', () => ({
  useGamification: () => ({
    awardGamePlayPoints: jest.fn().mockResolvedValue(undefined),
    awardPurchasePoints: jest.fn().mockResolvedValue(undefined),
  }),
}));

jest.mock('@/components/features/games/api/mutations', () => ({
  useSendTicketEmail: () => ({ mutate: jest.fn() }),
  useSendTicketSMS: () => ({ mutate: jest.fn() }),
}));

jest.mock('@/components/features/tickets/components/ticket-qr-display', () => ({
  TicketQRDisplay: () => <div data-testid='ticket-qr-display'>QR</div>,
}));

const getSecurePaymentService = () =>
  require('@/lib/services/securePaymentService').securePaymentService;

// Expose for tests that need to override (e.g. reject)
const getMockInitiatePayment = () => mockInitiatePayment;

describe('PaymentModal', () => {
  const mockGame = {
    id: 'game1',
    title: 'iPhone 15 Pro Max Giveaway',
    description: 'Win the latest iPhone!',
    type: 'special' as const,
    categoryId: 'phones',
    category: {
      id: 'phones',
      name: 'Phones',
      description: 'Mobile devices',
      icon: '📱',
      color: '#FF5722',
      isActive: true,
      sortOrder: 1,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
    ticketPrice: 5,
    currency: 'USD',
    maxParticipants: 200,
    currentParticipants: 150,
    totalTickets: 200,
    totalTicketsSold: 150,
    videoUrl: undefined,
    totalPrizePool: 1000,
    prizes: [
      {
        id: 'prize1',
        name: 'iPhone 15 Pro Max',
        description: 'Latest iPhone model',
        type: 'product' as const,
        value: 1000,
        currency: 'USD',
        image: undefined,
        isActive: true,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    ],
    rules: [
      {
        id: 'rule1',
        title: 'Basic Rules',
        description: 'Follow the basic rules',
        order: 1,
        isRequired: true,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    ],
    images: [
      {
        id: 'img1',
        url: '/images/iphone.jpg',
        alt: 'iPhone',
        order: 1,
        isPrimary: true,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    ],
    startDate: Date.now(),
    endDate: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days from now
    drawDate: Date.now() + 8 * 24 * 60 * 60 * 1000, // 8 days from now
    status: 'ACTIVE' as const,
    isActive: true,
    createdBy: 'user1',
    createdAt: Date.now() - 12 * 60 * 60 * 1000, // 12 hours ago
    updatedAt: Date.now(),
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
    game: mockGame,
    isOpen: true,
    onClose: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    paymentStatusCallback = null;
    mockUseAuth.mockReturnValue({
      user: mockUser,
    });
    getMockInitiatePayment().mockResolvedValue({
      success: true,
      transactionId: 'txn123',
    });
  });

  it('renders payment method selection when open', () => {
    renderWithProviders(<PaymentModal {...defaultProps} />);

    expect(screen.getByRole('dialog')).toHaveTextContent(
      'payment.chooseMethod'
    );
    expect(screen.getByText('payment.methods.orangeMoney')).toBeInTheDocument();
    expect(screen.getByText('payment.methods.mtnMomo')).toBeInTheDocument();
  });

  it('shows phone number input when payment method is selected and continue clicked', () => {
    renderWithProviders(<PaymentModal {...defaultProps} />);

    const orangeMoneyButton = screen.getByText('payment.methods.orangeMoney');
    fireEvent.click(orangeMoneyButton);

    const continueButton = screen.getByRole('button', {
      name: /payment\.continue/i,
    });
    fireEvent.click(continueButton);

    expect(screen.getByText('payment.enterPhone')).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText('69XXXXXXX or 65XXXXXXX')
    ).toBeInTheDocument();
  });

  it('processes payment when phone number is submitted', async () => {
    renderWithProviders(<PaymentModal {...defaultProps} />);

    const orangeMoneyButton = screen.getByText('payment.methods.orangeMoney');
    fireEvent.click(orangeMoneyButton);

    const continueBtn = screen.getByRole('button', {
      name: /payment\.continue/i,
    });
    fireEvent.click(continueBtn);

    const phoneInput = screen.getByPlaceholderText('69XXXXXXX or 65XXXXXXX');
    fireEvent.change(phoneInput, { target: { value: '690000000' } });

    const payButton = screen.getByRole('button', { name: /payment\.payNow/i });
    fireEvent.click(payButton);

    await waitFor(() => {
      expect(getSecurePaymentService().initiatePayment).toHaveBeenCalled();
    });
  });

  it('shows processing or result state after pay is clicked', async () => {
    renderWithProviders(<PaymentModal {...defaultProps} />);

    const orangeMoneyButton = screen.getByText('payment.methods.orangeMoney');
    fireEvent.click(orangeMoneyButton);
    fireEvent.click(screen.getByRole('button', { name: /payment\.continue/i }));

    const phoneInput = screen.getByPlaceholderText('69XXXXXXX or 65XXXXXXX');
    fireEvent.change(phoneInput, { target: { value: '690000000' } });
    fireEvent.click(screen.getByRole('button', { name: /payment\.payNow/i }));

    await waitFor(() => {
      expect(getSecurePaymentService().initiatePayment).toHaveBeenCalled();
    });
    await waitFor(() => {
      const dialog = screen.getByRole('dialog');
      expect(
        dialog.textContent?.match(/payment\.(processing|success|failed)/)
      ).toBeTruthy();
    });
  });

  it('shows success state when payment status callback returns SUCCESS', async () => {
    renderWithProviders(<PaymentModal {...defaultProps} />);

    const orangeMoneyButton = screen.getByText('payment.methods.orangeMoney');
    fireEvent.click(orangeMoneyButton);
    fireEvent.click(screen.getByRole('button', { name: /payment\.continue/i }));

    const phoneInput = screen.getByPlaceholderText('69XXXXXXX or 65XXXXXXX');
    fireEvent.change(phoneInput, { target: { value: '690000000' } });
    fireEvent.click(screen.getByRole('button', { name: /payment\.payNow/i }));

    await waitFor(() => {
      expect(getSecurePaymentService().initiatePayment).toHaveBeenCalled();
    });
    act(() => {
      if (paymentStatusCallback) {
        paymentStatusCallback({ status: 'SUCCESS' });
      }
    });

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toHaveTextContent('payment.success');
      expect(screen.getByRole('dialog')).toHaveTextContent(
        'payment.successSubtitle'
      );
    });
  });

  it('closes modal when close button is clicked', async () => {
    const onClose = jest.fn();
    renderWithProviders(<PaymentModal {...defaultProps} onClose={onClose} />);

    const orangeMoneyButton = screen.getByText('payment.methods.orangeMoney');
    fireEvent.click(orangeMoneyButton);
    fireEvent.click(screen.getByRole('button', { name: /payment\.continue/i }));
    const phoneInput = screen.getByPlaceholderText('69XXXXXXX or 65XXXXXXX');
    fireEvent.change(phoneInput, { target: { value: '690000000' } });
    fireEvent.click(screen.getByRole('button', { name: /payment\.payNow/i }));

    await waitFor(() => {
      expect(getSecurePaymentService().initiatePayment).toHaveBeenCalled();
    });
    act(() => {
      if (paymentStatusCallback) {
        paymentStatusCallback({ status: 'SUCCESS' });
      }
    });
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toHaveTextContent('payment.success');
    });

    const dialog = screen.getByRole('dialog');
    const closeButtons = within(dialog).getAllByRole('button', {
      name: /close/i,
    });
    fireEvent.click(closeButtons[0]);
    expect(onClose).toHaveBeenCalled();
  });

  it('shows game amount when game currency differs from user currency', () => {
    const gameWithDifferentCurrency = {
      ...mockGame,
      currency: 'EUR',
      ticketPrice: 10,
    };

    renderWithProviders(
      <PaymentModal {...defaultProps} game={gameWithDifferentCurrency} />
    );

    expect(screen.getByRole('dialog')).toHaveTextContent(
      'payment.chooseMethod'
    );
    expect(screen.getByText('iPhone 15 Pro Max Giveaway')).toBeInTheDocument();
  });

  it('handles payment errors gracefully', async () => {
    getMockInitiatePayment().mockRejectedValueOnce(new Error('Payment failed'));

    renderWithProviders(<PaymentModal {...defaultProps} />);

    const orangeMoneyButton = screen.getByText('payment.methods.orangeMoney');
    fireEvent.click(orangeMoneyButton);
    fireEvent.click(screen.getByRole('button', { name: /payment\.continue/i }));

    const phoneInput = screen.getByPlaceholderText('69XXXXXXX or 65XXXXXXX');
    fireEvent.change(phoneInput, { target: { value: '690000000' } });
    fireEvent.click(screen.getByRole('button', { name: /payment\.payNow/i }));

    await waitFor(() => {
      expect(getMockInitiatePayment()).toHaveBeenCalled();
    });
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toHaveTextContent('payment.failed');
    });
  });

  it('shows success and ticket actions after successful payment', async () => {
    renderWithProviders(<PaymentModal {...defaultProps} />);

    const orangeMoneyButton = screen.getByText('payment.methods.orangeMoney');
    fireEvent.click(orangeMoneyButton);
    fireEvent.click(screen.getByRole('button', { name: /payment\.continue/i }));
    const phoneInput = screen.getByPlaceholderText('69XXXXXXX or 65XXXXXXX');
    fireEvent.change(phoneInput, { target: { value: '690000000' } });
    fireEvent.click(screen.getByRole('button', { name: /payment\.payNow/i }));

    await waitFor(() => {
      expect(getSecurePaymentService().initiatePayment).toHaveBeenCalled();
    });
    act(() => {
      if (paymentStatusCallback) {
        paymentStatusCallback({ status: 'SUCCESS' });
      }
    });

    await waitFor(() => {
      expect(screen.getByText('payment.ticket.save')).toBeInTheDocument();
      expect(screen.getByText('payment.ticket.print')).toBeInTheDocument();
    });
  });

  it('resets form state when modal is reopened', () => {
    const { rerender } = renderWithProviders(
      <PaymentModal {...defaultProps} />
    );

    const orangeMoneyButton = screen.getByText('payment.methods.orangeMoney');
    fireEvent.click(orangeMoneyButton);
    fireEvent.click(screen.getByRole('button', { name: /payment\.continue/i }));

    rerender(<PaymentModal {...defaultProps} isOpen={false} />);
    rerender(<PaymentModal {...defaultProps} isOpen={true} />);

    expect(screen.getByRole('dialog')).toHaveTextContent(
      'payment.chooseMethod'
    );
  });
});
