import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import ChatButton from '../ChatButton';

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => ({
    push: jest.fn(),
  })),
}));

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

// Mock sonner toast
jest.mock('sonner', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

// Mock useAuth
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

describe('ChatButton', () => {
  const createTestQueryClient = () =>
    new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

  const renderComponent = (props = {}) => {
    const queryClient = createTestQueryClient();
    const defaultProps = {
      targetId: 'test-target',
      targetType: 'USER' as const,
      targetName: 'Test Target',
      ...props,
    };

    return render(
      <QueryClientProvider client={queryClient}>
        <ChatButton {...defaultProps} />
      </QueryClientProvider>
    );
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders chat button correctly', () => {
    renderComponent();

    expect(screen.getByRole('button')).toBeInTheDocument();
    expect(screen.getByText('social.sendMessage')).toBeInTheDocument();
  });

  it('handles click to start chat with user', async () => {
    const user = userEvent.setup();
    const mockPush = jest.fn();

    const nextNavigation = require('next/navigation');
    nextNavigation.useRouter.mockReturnValue({
      push: mockPush,
    });

    renderComponent({
      targetType: 'USER',
      targetId: 'user-123',
      targetName: 'John Doe',
    });

    const button = screen.getByRole('button');
    await user.click(button);

    expect(mockPush).toHaveBeenCalledWith(
      '/chat/test-user-1_user-123?target=John Doe&type=USER'
    );
  });

  it('handles click to start chat with shop', async () => {
    const user = userEvent.setup();
    const mockPush = jest.fn();

    const nextNavigation = require('next/navigation');
    nextNavigation.useRouter.mockReturnValue({
      push: mockPush,
    });

    renderComponent({
      targetType: 'SHOP',
      targetId: 'shop-456',
      targetName: 'Test Shop',
    });

    const button = screen.getByRole('button');
    await user.click(button);

    expect(mockPush).toHaveBeenCalledWith('/shops/shop-456/chat');
  });

  it('shows success toast after successful navigation', async () => {
    const user = userEvent.setup();
    const mockPush = jest.fn();
    const sonner = require('sonner');
    const mockToast = sonner.toast;

    const nextNavigation = require('next/navigation');
    nextNavigation.useRouter.mockReturnValue({
      push: mockPush,
    });

    renderComponent({
      targetType: 'USER',
      targetId: 'user-123',
      targetName: 'John Doe',
    });

    const button = screen.getByRole('button');
    await user.click(button);

    expect(mockToast.success).toHaveBeenCalledWith('social.chatStarted');
  });

  it('applies custom className', () => {
    renderComponent({
      className: 'custom-class',
    });

    const button = screen.getByRole('button');
    expect(button).toHaveClass('custom-class');
  });

  it('shows different text for different target types', () => {
    renderComponent({
      targetType: 'SHOP',
    });

    expect(screen.getByText('social.contactShop')).toBeInTheDocument();
  });
});
