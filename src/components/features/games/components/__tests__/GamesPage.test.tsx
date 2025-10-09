import * as useApiHooks from '@/hooks/useApi';
import { useAuth } from '@/lib/contexts/AuthContext';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GamesPage } from '../games-page';

// Mock the hooks
jest.mock('@/lib/contexts/AuthContext');
jest.mock('@/hooks/useApi', () => ({
  useGames: jest.fn(),
  useCategories: jest.fn(),
  useShops: jest.fn(),
  useProducts: jest.fn(),
}));

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
  }),
  useSearchParams: () => ({
    get: jest.fn(),
  }),
}));

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

// Mock the game card component
jest.mock('../game-card', () => ({
  GameCard: ({ game, onJoin, onViewDetails }: unknown) => (
    <div data-testid='game-card' onClick={() => onViewDetails?.(game)}>
      <h3>{game.title}</h3>
      <p>{game.description}</p>
      <span>${game.ticketPrice}</span>
      <button
        onClick={e => {
          e.stopPropagation();
          onJoin?.(game);
        }}
      >
        Join Game
      </button>
    </div>
  ),
}));

// Mock the product card component
jest.mock('../ProductCard', () => ({
  ProductCard: ({ product, onViewDetails }: unknown) => (
    <div data-testid='product-card' onClick={() => onViewDetails?.(product)}>
      <h3>{product.name}</h3>
      <p>{product.description}</p>
      <span>${product.price}</span>
    </div>
  ),
}));

// Mock the top shops component
jest.mock('../TopShops', () => ({
  TopShops: () => <div data-testid='top-shops'>Top Shops</div>,
}));

// Mock the featured products component
jest.mock('../FeaturedProducts', () => ({
  FeaturedProducts: () => (
    <div data-testid='featured-products'>Featured Products</div>
  ),
}));

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;

describe('GamesPage', () => {
  const defaultUser = {
    id: '1',
    firstName: 'John',
    lastName: 'Doe',
    email: 'john@example.com',
    role: 'USER' as const,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    status: 'ACTIVE' as const,
    emailVerified: true,
    phoneVerified: false,
    socialMedia: {},
    phoneNumber: undefined,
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
  };

  const mockGames = [
    {
      id: '1',
      title: 'Tech Lottery',
      description: 'Win amazing tech prizes',
      productId: 'product1',
      categoryId: 'cat1',
      shopId: 'shop1',
      currency: 'USD' as const,
      ticketPrice: 10,
      maxParticipants: 100,
      startDate: '2024-01-01T00:00:00Z',
      endDate: '2024-01-31T23:59:59Z',
      imageUrl: 'https://example.com/game1.jpg',
      status: 'active' as const,
      participantsCount: 45,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-15'),
    },
    {
      id: '2',
      title: 'Fashion Giveaway',
      description: 'Win designer clothes',
      productId: 'product2',
      categoryId: 'cat2',
      shopId: 'shop2',
      currency: 'USD' as const,
      ticketPrice: 5,
      maxParticipants: 50,
      startDate: '2024-01-15T00:00:00Z',
      endDate: '2024-02-15T23:59:59Z',
      imageUrl: 'https://example.com/game2.jpg',
      status: 'active' as const,
      participantsCount: 23,
      createdAt: new Date('2024-01-15'),
      updatedAt: new Date('2024-01-20'),
    },
  ];

  const mockCategories = [
    { id: 'cat1', name: 'Electronics', status: 'active' },
    { id: 'cat2', name: 'Fashion', status: 'active' },
  ];

  const mockShops = [
    { id: 'shop1', name: 'Tech Store', status: 'active' },
    { id: 'shop2', name: 'Fashion Hub', status: 'active' },
  ];

  const mockProducts = [
    {
      id: 'product1',
      name: 'iPhone 15 Pro',
      price: 999,
      currency: 'USD',
      images: ['https://example.com/iphone.jpg'],
      isAvailable: true,
    },
    {
      id: 'product2',
      name: 'Designer Jacket',
      price: 299,
      currency: 'USD',
      images: ['https://example.com/jacket.jpg'],
      isAvailable: true,
    },
  ];

  const mockStats = {
    totalGames: 2,
    activeGames: 2,
    totalParticipants: 68,
    totalPrizeValue: 129800, // 999 + 299
  };

  beforeEach(() => {
    jest.clearAllMocks();

    // Mock auth context
    mockUseAuth.mockReturnValue({
      user: defaultUser,
      loading: false,
      firebaseUser: null,
      login: jest.fn(),
      register: jest.fn(),
      logout: jest.fn(),
      signInWithGoogle: jest.fn(),
      sendPhoneVerificationCode: jest.fn(),
      verifyPhoneCode: jest.fn(),
      sendPasswordResetEmail: jest.fn(),
      updatePassword: jest.fn(),
      updateProfile: jest.fn(),
      deleteAccount: jest.fn(),
    });

    // Mock API hooks
    (useApiHooks.useGames as jest.Mock).mockReturnValue({
      data: mockGames,
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    (useApiHooks.useCategories as jest.Mock).mockReturnValue({
      data: mockCategories,
      isLoading: false,
      error: null,
    });

    (useApiHooks.useShops as jest.Mock).mockReturnValue({
      data: mockShops,
      isLoading: false,
      error: null,
    });

    (useApiHooks.useProducts as jest.Mock).mockReturnValue({
      data: mockProducts,
      isLoading: false,
      error: null,
    });
  });

  it('renders loading state initially', () => {
    (useApiHooks.useGames as jest.Mock).mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
      refetch: jest.fn(),
    });

    render(<GamesPage />);

    expect(screen.getByText('common.loading')).toBeInTheDocument();
  });

  it('renders games list for authenticated users', async () => {
    render(<GamesPage />);

    await waitFor(() => {
      expect(screen.getByText('games.title')).toBeInTheDocument();
      expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
      expect(screen.getByText('Fashion Giveaway')).toBeInTheDocument();
    });
  });

  it('displays game statistics correctly', async () => {
    render(<GamesPage />);

    await waitFor(() => {
      expect(screen.getByText('games.stats.totalGames')).toBeInTheDocument();
      expect(screen.getByText('2')).toBeInTheDocument();
      expect(screen.getByText('games.stats.activeGames')).toBeInTheDocument();
      expect(
        screen.getByText('games.stats.totalParticipants')
      ).toBeInTheDocument();
      expect(screen.getByText('68')).toBeInTheDocument();
    });
  });

  it('displays total prize value correctly', async () => {
    render(<GamesPage />);

    await waitFor(() => {
      expect(
        screen.getByText('games.stats.totalPrizeValue')
      ).toBeInTheDocument();
      expect(screen.getByText('$1,298')).toBeInTheDocument(); // 129800 / 100
    });
  });

  it('renders game cards with correct information', async () => {
    render(<GamesPage />);

    await waitFor(() => {
      const gameCards = screen.getAllByTestId('game-card');
      expect(gameCards).toHaveLength(2);

      expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
      expect(screen.getByText('Win amazing tech prizes')).toBeInTheDocument();
      expect(screen.getByText('$10')).toBeInTheDocument();

      expect(screen.getByText('Fashion Giveaway')).toBeInTheDocument();
      expect(screen.getByText('Win designer clothes')).toBeInTheDocument();
      expect(screen.getByText('$5')).toBeInTheDocument();
    });
  });

  it('handles game card click to view details', async () => {
    const user = userEvent.setup();
    render(<GamesPage />);

    await waitFor(() => {
      expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
    });

    const gameCard = screen
      .getByText('Tech Lottery')
      .closest('[data-testid="game-card"]');
    await user.click(gameCard!);

    // Should trigger view details (this would typically open a modal)
    // The actual implementation would depend on how the modal is handled
  });

  it('handles join game button click', async () => {
    const user = userEvent.setup();
    render(<GamesPage />);

    await waitFor(() => {
      expect(screen.getByText('Join Game')).toBeInTheDocument();
    });

    const joinButtons = screen.getAllByText('Join Game');
    await user.click(joinButtons[0]);

    // Should trigger join game action
    // The actual implementation would depend on how joining is handled
  });

  it('renders featured products section', async () => {
    render(<GamesPage />);

    await waitFor(() => {
      expect(screen.getByTestId('featured-products')).toBeInTheDocument();
    });
  });

  it('renders top shops section', async () => {
    render(<GamesPage />);

    await waitFor(() => {
      expect(screen.getByTestId('top-shops')).toBeInTheDocument();
    });
  });

  it('handles search functionality', async () => {
    const user = userEvent.setup();
    render(<GamesPage />);

    await waitFor(() => {
      expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
      expect(screen.getByText('Fashion Giveaway')).toBeInTheDocument();
    });

    // Search for "Tech"
    const searchInput = screen.getByPlaceholderText('games.searchPlaceholder');
    await user.type(searchInput, 'Tech');

    await waitFor(() => {
      expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
      expect(screen.queryByText('Fashion Giveaway')).not.toBeInTheDocument();
    });
  });

  it('handles category filtering', async () => {
    const user = userEvent.setup();
    render(<GamesPage />);

    await waitFor(() => {
      expect(screen.getByText('games.filterByCategory')).toBeInTheDocument();
    });

    // Click category filter
    const categoryFilter = screen.getByText('games.filterByCategory');
    await user.click(categoryFilter);

    await waitFor(() => {
      expect(screen.getByText('Electronics')).toBeInTheDocument();
      expect(screen.getByText('Fashion')).toBeInTheDocument();
    });
  });

  it('handles sorting functionality', async () => {
    const user = userEvent.setup();
    render(<GamesPage />);

    await waitFor(() => {
      expect(screen.getByText('games.sortBy')).toBeInTheDocument();
    });

    // Click sort dropdown
    const sortButton = screen.getByText('games.sortBy');
    await user.click(sortButton);

    await waitFor(() => {
      expect(screen.getByText('games.sortByOptions.title')).toBeInTheDocument();
      expect(
        screen.getByText('games.sortByOptions.ticketPrice')
      ).toBeInTheDocument();
      expect(
        screen.getByText('games.sortByOptions.participants')
      ).toBeInTheDocument();
    });
  });

  it('displays error state when games fail to load', async () => {
    (useApiHooks.useGames as jest.Mock).mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error('Failed to load games'),
      refetch: jest.fn(),
    });

    render(<GamesPage />);

    await waitFor(() => {
      expect(screen.getByText('common.error')).toBeInTheDocument();
    });
  });

  it('handles empty state when no games are available', async () => {
    (useApiHooks.useGames as jest.Mock).mockReturnValue({
      data: [],
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    render(<GamesPage />);

    await waitFor(() => {
      expect(screen.getByText('games.noGamesFound')).toBeInTheDocument();
      expect(screen.getByText('games.noGamesDescription')).toBeInTheDocument();
    });
  });

  it('displays game status correctly', async () => {
    render(<GamesPage />);

    await waitFor(() => {
      expect(screen.getByText('games.status.active')).toBeInTheDocument();
    });
  });

  it('displays participant count correctly', async () => {
    render(<GamesPage />);

    await waitFor(() => {
      expect(screen.getByText('45')).toBeInTheDocument(); // participantsCount for first game
      expect(screen.getByText('23')).toBeInTheDocument(); // participantsCount for second game
    });
  });

  it('displays max participants correctly', async () => {
    render(<GamesPage />);

    await waitFor(() => {
      expect(screen.getByText('100')).toBeInTheDocument(); // maxParticipants for first game
      expect(screen.getByText('50')).toBeInTheDocument(); // maxParticipants for second game
    });
  });

  it('handles responsive design', async () => {
    render(<GamesPage />);

    await waitFor(() => {
      expect(screen.getByText('games.title')).toBeInTheDocument();
    });

    // Check if the layout is responsive
    const container = screen.getByText('games.title').closest('div');
    expect(container).toHaveClass('container');
  });

  it('displays currency correctly', async () => {
    render(<GamesPage />);

    await waitFor(() => {
      expect(screen.getByText('$10')).toBeInTheDocument();
      expect(screen.getByText('$5')).toBeInTheDocument();
    });
  });

  it('handles game date formatting', async () => {
    render(<GamesPage />);

    await waitFor(() => {
      // Check if dates are displayed in a readable format
      expect(screen.getByText('games.startDate')).toBeInTheDocument();
      expect(screen.getByText('games.endDate')).toBeInTheDocument();
    });
  });

  it('handles pagination when there are many games', async () => {
    // Mock many games
    const manyGames = Array.from({ length: 25 }, (_, i) => ({
      ...mockGames[0],
      id: `game-${i}`,
      title: `Game ${i + 1}`,
    }));

    (useApiHooks.useGames as jest.Mock).mockReturnValue({
      data: manyGames,
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    render(<GamesPage />);

    await waitFor(() => {
      expect(screen.getByText('Game 1')).toBeInTheDocument();
      expect(screen.getByText('Game 25')).toBeInTheDocument();
    });

    // Check if pagination controls are present
    expect(screen.getByText('common.previous')).toBeInTheDocument();
    expect(screen.getByText('common.next')).toBeInTheDocument();
  });
});
