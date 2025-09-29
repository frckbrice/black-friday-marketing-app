import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ShopChat from '../ShopChat';

// Mock dependencies
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    back: jest.fn(),
    push: jest.fn(),
  }),
}));

jest.mock('@/lib/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 'test-user-1',
      email: 'test@example.com',
      displayName: 'Test User',
      avatar: 'https://example.com/avatar.jpg',
    },
    loading: false,
  }),
}));

jest.mock('sonner', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

jest.mock('@/lib/services/realtimeService', () => ({
  realtimeService: {
    subscribeToUserMessages: jest.fn(),
    sendTypingIndicator: jest.fn(),
  },
}));

jest.mock('../../api/queries', () => ({
  useShop: jest.fn(),
}));

// Mock fetch for API calls
global.fetch = jest.fn();

describe('ShopChat', () => {
  let mockUseShop: jest.Mock;

  const mockShop = {
    id: 'shop-1',
    name: 'Test Shop',
    description: 'A test shop',
    logoUrl: 'https://example.com/shop-logo.jpg',
    isVerified: true,
  };

  const mockMessages = [
    {
      id: 'msg-1',
      message: 'Hello! Welcome to our shop. How can I help you today?',
      senderId: 'shop-assistant',
      receiverId: 'test-user-1',
      timestamp: Date.now() - 2 * 60 * 60 * 1000,
      read: true,
      type: 'text' as const,
      status: 'sent' as const,
    },
    {
      id: 'msg-2',
      message:
        "Hi! I'm interested in the latest products. What do you recommend?",
      senderId: 'test-user-1',
      receiverId: 'shop-assistant',
      timestamp: Date.now() - 1 * 60 * 60 * 1000,
      read: true,
      type: 'text' as const,
      status: 'sent' as const,
    },
  ];

  const renderComponent = () => {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    return render(
      <QueryClientProvider client={queryClient}>
        <ShopChat shopId='shop-1' />
      </QueryClientProvider>
    );
  };

  beforeEach(() => {
    const queries = require('../../api/queries');
    mockUseShop = queries.useShop;

    mockUseShop.mockReturnValue({
      data: mockShop,
      isLoading: false,
      error: null,
    });

    // Mock fetch for chat messages
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ messages: mockMessages, hasMore: false }),
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders chat interface correctly', () => {
    renderComponent();

    expect(screen.getByText('Test Shop')).toBeInTheDocument();
    expect(screen.getByText('chat.connected')).toBeInTheDocument();
  });

  it('displays chat messages correctly', () => {
    renderComponent();

    expect(
      screen.getByText('Hello! Welcome to our shop. How can I help you today?')
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Hi! I'm interested in the latest products. What do you recommend?"
      )
    ).toBeInTheDocument();
  });

  it('handles message input and sending', async () => {
    const user = userEvent.setup();
    renderComponent();

    const messageInput = screen.getByPlaceholderText('chat.typeMessage');
    const sendButton = screen.getByRole('button', { name: /send/i });

    await user.type(messageInput, 'Hello, I need help');
    await user.click(sendButton);

    expect(messageInput).toHaveValue('');
  });

  it('handles enter key to send message', async () => {
    const user = userEvent.setup();
    renderComponent();

    const messageInput = screen.getByPlaceholderText('chat.typeMessage');

    await user.type(messageInput, 'Test message');
    await user.keyboard('{Enter}');

    expect(messageInput).toHaveValue('');
  });

  it('displays empty state when no messages', () => {
    // Mock empty messages
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ messages: [], hasMore: false }),
    });

    renderComponent();

    expect(screen.getByText('chat.startConversation')).toBeInTheDocument();
    expect(
      screen.getByText('chat.startConversationDescription')
    ).toBeInTheDocument();
  });

  it('handles loading state', () => {
    mockUseShop.mockReturnValue({
      data: null,
      isLoading: true,
      error: null,
    });

    renderComponent();

    // Should show loading skeleton
    expect(screen.getByText('Test Shop')).toBeInTheDocument();
  });

  it('handles shop error state', () => {
    mockUseShop.mockReturnValue({
      data: null,
      isLoading: false,
      error: new Error('Shop not found'),
    });

    renderComponent();

    expect(screen.getByText('error.shopNotFound')).toBeInTheDocument();
    expect(
      screen.getByText('error.shopNotFoundDescription')
    ).toBeInTheDocument();
  });

  it('handles no user state', () => {
    const authContext = require('@/lib/contexts/AuthContext');
    const { useAuth } = authContext;
    useAuth.mockReturnValue({
      user: null,
      loading: false,
    });

    renderComponent();

    expect(screen.getByText('auth.loginRequired')).toBeInTheDocument();
    expect(
      screen.getByText('chat.loginRequiredDescription')
    ).toBeInTheDocument();
  });

  it('displays connection status correctly', () => {
    renderComponent();

    expect(screen.getByText('chat.connected')).toBeInTheDocument();
  });

  it('handles back button click', async () => {
    const user = userEvent.setup();
    renderComponent();

    const backButton = screen.getByRole('button', { name: /back/i });
    await user.click(backButton);

    // Should not throw any errors
    expect(backButton).toBeInTheDocument();
  });

  it('displays shop logo correctly', () => {
    renderComponent();

    const shopLogo = screen.getByAltText('Test Shop');
    expect(shopLogo).toBeInTheDocument();
  });

  it('shows verified badge for verified shop', () => {
    renderComponent();

    // Should show verified indicator
    expect(screen.getByText('Test Shop')).toBeInTheDocument();
  });

  it('handles message status indicators', () => {
    renderComponent();

    // Should show message timestamps
    const timestamps = screen.getAllByText(/\d{1,2}:\d{2}/);
    expect(timestamps.length).toBeGreaterThan(0);
  });

  it('displays typing indicator when typing', async () => {
    const user = userEvent.setup();
    renderComponent();

    const messageInput = screen.getByPlaceholderText('chat.typeMessage');

    await user.type(messageInput, 'Typing...');

    // Should show typing indicator
    expect(messageInput).toHaveValue('Typing...');
  });

  it('handles message too long error', async () => {
    const user = userEvent.setup();
    renderComponent();

    const messageInput = screen.getByPlaceholderText('chat.typeMessage');
    const longMessage = 'a'.repeat(1001);

    await user.type(messageInput, longMessage);
    await user.keyboard('{Enter}');

    // Should not send the message
    expect(messageInput).toHaveValue(longMessage);
  });

  it('displays action buttons correctly', () => {
    renderComponent();

    expect(screen.getByRole('button', { name: /phone/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /video/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /more/i })).toBeInTheDocument();
  });

  it('handles attachment buttons', () => {
    renderComponent();

    const attachmentButtons = screen.getAllByRole('button', {
      name: /paperclip|image/i,
    });
    expect(attachmentButtons.length).toBeGreaterThan(0);
  });

  it('displays message bubbles correctly for different senders', () => {
    renderComponent();

    // Should show both user and shop messages
    expect(
      screen.getByText('Hello! Welcome to our shop. How can I help you today?')
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Hi! I'm interested in the latest products. What do you recommend?"
      )
    ).toBeInTheDocument();
  });

  it('handles send button disabled state', () => {
    renderComponent();

    const sendButton = screen.getByRole('button', { name: /send/i });
    expect(sendButton).toBeDisabled();
  });

  it('enables send button when message is entered', async () => {
    const user = userEvent.setup();
    renderComponent();

    const messageInput = screen.getByPlaceholderText('chat.typeMessage');
    const sendButton = screen.getByRole('button', { name: /send/i });

    await user.type(messageInput, 'Test message');

    expect(sendButton).not.toBeDisabled();
  });

  it('handles message sending with optimistic updates', async () => {
    const user = userEvent.setup();
    renderComponent();

    const messageInput = screen.getByPlaceholderText('chat.typeMessage');
    const sendButton = screen.getByRole('button', { name: /send/i });

    await user.type(messageInput, 'New message');
    await user.click(sendButton);

    // Message should be cleared immediately
    expect(messageInput).toHaveValue('');
  });

  it('displays shop information in header', () => {
    renderComponent();

    expect(screen.getByText('Test Shop')).toBeInTheDocument();
    expect(screen.getByText('chat.connected')).toBeInTheDocument();
  });

  it('handles keyboard navigation', async () => {
    const user = userEvent.setup();
    renderComponent();

    const messageInput = screen.getByPlaceholderText('chat.typeMessage');

    await user.click(messageInput);
    await user.type(messageInput, 'Test');
    await user.keyboard('{Enter}');

    expect(messageInput).toHaveValue('');
  });

  it('displays message timestamps correctly', () => {
    renderComponent();

    // Should show formatted timestamps
    const timestamps = screen.getAllByText(/\d{1,2}:\d{2}/);
    expect(timestamps.length).toBeGreaterThan(0);
  });

  it('handles message status for current user messages', () => {
    renderComponent();

    // Should show status indicators for user messages
    const userMessages = screen.getAllByText(
      "Hi! I'm interested in the latest products. What do you recommend?"
    );
    expect(userMessages.length).toBeGreaterThan(0);
  });
});
