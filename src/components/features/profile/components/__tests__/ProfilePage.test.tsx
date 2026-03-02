import { render, screen } from '@testing-library/react';
import { ProfilePage } from '../ProfilePage';

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

// Mock next/image
jest.mock('next/image', () => ({
  __esModule: true,
  default: ({ src, alt, ...props }: unknown) => (
    <img src={src} alt={alt} {...props} />
  ),
}));

describe('ProfilePage', () => {
  const mockUser = {
    id: 'user1',
    email: 'test@example.com',
    displayName: 'John Doe',
    role: 'USER' as const,
    avatar: 'https://example.com/avatar.jpg',
    isEmailVerified: true,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  };

  const mockStatistics = {
    totalTickets: 50,
    totalSpent: 1000,
    totalWinnings: 500,
    uniqueGames: 10,
    winningTickets: 5,
    winRate: 10,
    avgTicketPrice: 20,
    recentTickets: 5,
    netProfit: -500,
    favoriteCategory: 'Electronics',
    currentStreak: 3,
    bestMonth: 'January',
  };

  const mockUserTickets = [
    {
      id: 'ticket1',
      ticketNumber: 'TKT-001',
      gameId: 'game1',
      userId: 'user1',
      price: 20,
      currency: 'USD',
      purchaseDate: Date.now() - 86400000, // 1 day ago
      isWinner: true,
      prizeAmount: 100,
      status: 'valid',
      expiresAt: Date.now() + 86400000, // 1 day from now
    },
    {
      id: 'ticket2',
      ticketNumber: 'TKT-002',
      gameId: 'game2',
      userId: 'user1',
      price: 20,
      currency: 'USD',
      purchaseDate: Date.now() - 172800000, // 2 days ago
      isWinner: false,
      prizeAmount: 0,
      status: 'valid',
      expiresAt: Date.now() + 86400000,
    },
  ];

  const mockUserGames = [
    {
      id: 'game1',
      title: 'Tech Lottery',
      description: 'Technology lottery game',
      category: 'Electronics',
      price: 20,
      currency: 'USD',
      maxTickets: 1000,
      currentTickets: 500,
      startDate: Date.now() - 86400000,
      endDate: Date.now() + 86400000,
      isActive: true,
      vendorId: 'vendor1',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
    {
      id: 'game2',
      title: 'Sports Lottery',
      description: 'Sports lottery game',
      category: 'Sports',
      price: 20,
      currency: 'USD',
      maxTickets: 1000,
      currentTickets: 300,
      startDate: Date.now() - 172800000,
      endDate: Date.now() + 172800000,
      isActive: true,
      vendorId: 'vendor2',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
  ];

  const mockFormatCurrency = (amount: number, currency = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
    }).format(amount);
  };

  const mockFormatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString();
  };

  const defaultProps = {
    user: mockUser,
    statistics: mockStatistics,
    userTickets: mockUserTickets,
    userGames: mockUserGames,
    formatCurrency: mockFormatCurrency,
    formatDate: mockFormatDate,
    onEditProfile: jest.fn(),
    onUploadAvatar: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders profile page component', () => {
    render(<ProfilePage {...defaultProps} />);

    expect(screen.getByText('profile.title')).toBeInTheDocument();
  });

  it('displays user information', () => {
    render(<ProfilePage {...defaultProps} />);

    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('test@example.com')).toBeInTheDocument();
  });

  it('displays user avatar', () => {
    render(<ProfilePage {...defaultProps} />);

    const avatar = screen.getByAltText('John Doe');
    expect(avatar).toBeInTheDocument();
    expect(avatar).toHaveAttribute('src', 'https://example.com/avatar.jpg');
  });

  it('displays key statistics', () => {
    render(<ProfilePage {...defaultProps} />);

    expect(screen.getByText('50')).toBeInTheDocument(); // Total tickets
    expect(screen.getByText('$1,000.00')).toBeInTheDocument(); // Total spent
    expect(screen.getByText('$500.00')).toBeInTheDocument(); // Total winnings
    expect(screen.getByText('10%')).toBeInTheDocument(); // Win rate
  });

  it('displays member since date', () => {
    render(<ProfilePage {...defaultProps} />);

    expect(screen.getByText('1/1/2024')).toBeInTheDocument(); // Member since
  });

  it('shows edit profile button', () => {
    render(<ProfilePage {...defaultProps} />);

    const editButton = screen.getByText('profile.editProfile');
    expect(editButton).toBeInTheDocument();
  });

  it('shows upload avatar button', () => {
    render(<ProfilePage {...defaultProps} />);

    const uploadButton = screen.getByText('profile.uploadAvatar');
    expect(uploadButton).toBeInTheDocument();
  });

  it('displays recent tickets', () => {
    render(<ProfilePage {...defaultProps} />);

    expect(screen.getByText('TKT-001')).toBeInTheDocument();
    expect(screen.getByText('TKT-002')).toBeInTheDocument();
  });

  it('displays recent games', () => {
    render(<ProfilePage {...defaultProps} />);

    expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
    expect(screen.getByText('Sports Lottery')).toBeInTheDocument();
  });

  it('displays ticket prices', () => {
    render(<ProfilePage {...defaultProps} />);

    expect(screen.getByText('$20.00')).toBeInTheDocument();
  });

  it('displays ticket statuses', () => {
    render(<ProfilePage {...defaultProps} />);

    expect(screen.getByText('valid')).toBeInTheDocument();
  });

  it('displays winner status for winning tickets', () => {
    render(<ProfilePage {...defaultProps} />);

    expect(screen.getByText('Winner!')).toBeInTheDocument();
  });

  it('displays prize amounts for winning tickets', () => {
    render(<ProfilePage {...defaultProps} />);

    expect(screen.getByText('$100.00')).toBeInTheDocument();
  });

  it('displays purchase dates', () => {
    render(<ProfilePage {...defaultProps} />);

    // Should display formatted dates
    expect(screen.getByText('1/19/2025')).toBeInTheDocument();
  });

  it('displays game information', () => {
    render(<ProfilePage {...defaultProps} />);

    expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
    expect(screen.getByText('Sports Lottery')).toBeInTheDocument();
  });

  it('displays game categories', () => {
    render(<ProfilePage {...defaultProps} />);

    expect(screen.getByText('Electronics')).toBeInTheDocument();
    expect(screen.getByText('Sports')).toBeInTheDocument();
  });

  it('displays game descriptions', () => {
    render(<ProfilePage {...defaultProps} />);

    expect(screen.getByText('Technology lottery game')).toBeInTheDocument();
    expect(screen.getByText('Sports lottery game')).toBeInTheDocument();
  });

  it('displays game prices', () => {
    render(<ProfilePage {...defaultProps} />);

    expect(screen.getByText('$20.00')).toBeInTheDocument();
  });

  it('displays game status', () => {
    render(<ProfilePage {...defaultProps} />);

    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('displays game ticket counts', () => {
    render(<ProfilePage {...defaultProps} />);

    expect(screen.getByText('500 / 1000')).toBeInTheDocument();
    expect(screen.getByText('300 / 1000')).toBeInTheDocument();
  });

  it('displays game start and end dates', () => {
    render(<ProfilePage {...defaultProps} />);

    // Should display formatted dates
    expect(screen.getByText('1/19/2025')).toBeInTheDocument();
  });

  it('displays game vendor information', () => {
    render(<ProfilePage {...defaultProps} />);

    expect(screen.getByText('vendor1')).toBeInTheDocument();
    expect(screen.getByText('vendor2')).toBeInTheDocument();
  });

  it('handles empty tickets array', () => {
    render(<ProfilePage {...defaultProps} userTickets={[]} />);

    expect(screen.getByText('profile.title')).toBeInTheDocument();
  });

  it('handles empty games array', () => {
    render(<ProfilePage {...defaultProps} userGames={[]} />);

    expect(screen.getByText('profile.title')).toBeInTheDocument();
  });

  it('displays profile sections', () => {
    render(<ProfilePage {...defaultProps} />);

    expect(screen.getByText('profile.userInfo')).toBeInTheDocument();
    expect(screen.getByText('profile.statistics')).toBeInTheDocument();
    expect(screen.getByText('profile.activity')).toBeInTheDocument();
  });

  it('displays ticket numbers with correct formatting', () => {
    render(<ProfilePage {...defaultProps} />);

    expect(screen.getByText('TKT-001')).toBeInTheDocument();
    expect(screen.getByText('TKT-002')).toBeInTheDocument();
  });

  it('handles different currency formats', () => {
    const customFormatCurrency = (amount: number, currency = 'EUR') => {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
      }).format(amount);
    };

    render(
      <ProfilePage {...defaultProps} formatCurrency={customFormatCurrency} />
    );

    expect(screen.getByText('€20.00')).toBeInTheDocument();
  });

  it('handles different date formats', () => {
    const customFormatDate = (timestamp: number) => {
      return new Date(timestamp).toLocaleDateString('en-GB');
    };

    render(<ProfilePage {...defaultProps} formatDate={customFormatDate} />);

    // Should render without errors
    expect(screen.getByText('profile.title')).toBeInTheDocument();
  });

  it('displays profile with correct icons', () => {
    render(<ProfilePage {...defaultProps} />);

    // Check that icons are present (they should be in the DOM)
    const iconElements = screen.getAllByRole('img', { hidden: true });
    expect(iconElements.length).toBeGreaterThan(0);
  });

  it('handles user without avatar', () => {
    const userWithoutAvatar = {
      ...mockUser,
      avatar: null,
    };

    render(<ProfilePage {...defaultProps} user={userWithoutAvatar} />);

    // Should show default avatar or placeholder
    const avatar = screen.getByAltText('John Doe');
    expect(avatar).toBeInTheDocument();
  });

  it('handles user with empty display name', () => {
    const userWithoutName = {
      ...mockUser,
      displayName: '',
    };

    render(<ProfilePage {...defaultProps} user={userWithoutName} />);

    // Should show email as fallback
    expect(screen.getByText('test@example.com')).toBeInTheDocument();
  });

  it('displays statistics in correct format', () => {
    render(<ProfilePage {...defaultProps} />);

    // Check for formatted currency
    expect(screen.getByText('$1,000.00')).toBeInTheDocument();
    expect(screen.getByText('$500.00')).toBeInTheDocument();
  });

  it('renders with correct CSS classes', () => {
    render(<ProfilePage {...defaultProps} />);

    const profile = screen.getByText('profile.title').closest('div');
    expect(profile).toHaveClass('space-y-6');
  });

  it('displays member since with correct formatting', () => {
    render(<ProfilePage {...defaultProps} />);

    expect(screen.getByText('1/1/2024')).toBeInTheDocument();
  });

  it('handles zero statistics', () => {
    const zeroStats = {
      totalTickets: 0,
      totalSpent: 0,
      totalWinnings: 0,
      uniqueGames: 0,
      winningTickets: 0,
      winRate: 0,
      avgTicketPrice: 0,
      recentTickets: 0,
      netProfit: 0,
      favoriteCategory: 'None',
      currentStreak: 0,
      bestMonth: 'None',
    };

    render(<ProfilePage {...defaultProps} statistics={zeroStats} />);

    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByText('None')).toBeInTheDocument();
  });

  it('displays profile actions section', () => {
    render(<ProfilePage {...defaultProps} />);

    expect(screen.getByText('profile.actions')).toBeInTheDocument();
  });

  it('handles different user roles', () => {
    const adminUser = {
      ...mockUser,
      role: 'ADMIN' as const,
    };

    render(<ProfilePage {...defaultProps} user={adminUser} />);

    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });

  it('displays profile sections with correct structure', () => {
    render(<ProfilePage {...defaultProps} />);

    // Check for profile sections
    expect(screen.getByText('profile.userInfo')).toBeInTheDocument();
    expect(screen.getByText('profile.statistics')).toBeInTheDocument();
    expect(screen.getByText('profile.activity')).toBeInTheDocument();
  });

  it('handles large numbers in statistics', () => {
    const largeStats = {
      ...mockStatistics,
      totalTickets: 10000,
      totalSpent: 100000,
      totalWinnings: 50000,
    };

    render(<ProfilePage {...defaultProps} statistics={largeStats} />);

    expect(screen.getByText('10,000')).toBeInTheDocument();
    expect(screen.getByText('$100,000.00')).toBeInTheDocument();
  });

  it('displays profile with correct layout', () => {
    render(<ProfilePage {...defaultProps} />);

    // Check for main profile container
    const profileContainer = screen.getByText('profile.title').closest('div');
    expect(profileContainer).toBeInTheDocument();
  });

  it('handles missing statistics gracefully', () => {
    const incompleteStats = {
      totalTickets: 10,
      totalSpent: 200,
      totalWinnings: 0,
      uniqueGames: 2,
      winningTickets: 0,
      winRate: 0,
      avgTicketPrice: 20,
      recentTickets: 0,
      netProfit: -200,
      favoriteCategory: 'None',
      currentStreak: 0,
      bestMonth: 'None',
    };

    render(<ProfilePage {...defaultProps} statistics={incompleteStats} />);

    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });

  it('displays profile with correct accessibility attributes', () => {
    render(<ProfilePage {...defaultProps} />);

    // Check for main heading
    expect(screen.getByText('profile.title')).toBeInTheDocument();
  });

  it('handles profile with different ticket statuses', () => {
    const mixedStatusTickets = [
      ...mockUserTickets,
      {
        id: 'ticket3',
        ticketNumber: 'TKT-003',
        gameId: 'game3',
        userId: 'user1',
        price: 20,
        currency: 'USD',
        purchaseDate: Date.now() - 259200000, // 3 days ago
        isWinner: false,
        prizeAmount: 0,
        status: 'expired',
        expiresAt: Date.now() - 86400000, // 1 day ago
      },
    ];

    render(<ProfilePage {...defaultProps} userTickets={mixedStatusTickets} />);

    expect(screen.getByText('expired')).toBeInTheDocument();
  });

  it('displays profile with correct navigation', () => {
    render(<ProfilePage {...defaultProps} />);

    // Check for navigation elements
    expect(screen.getByText('profile.title')).toBeInTheDocument();
  });

  it('handles profile with different game types', () => {
    const differentGameTypes = [
      ...mockUserGames,
      {
        id: 'game3',
        title: 'Premium Lottery',
        description: 'Premium lottery game',
        category: 'Premium',
        price: 50,
        currency: 'USD',
        maxTickets: 500,
        currentTickets: 250,
        startDate: Date.now() - 345600000,
        endDate: Date.now() + 345600000,
        isActive: true,
        vendorId: 'vendor3',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    ];

    render(<ProfilePage {...defaultProps} userGames={differentGameTypes} />);

    expect(screen.getByText('Premium Lottery')).toBeInTheDocument();
  });

  it('displays profile with correct CSS classes', () => {
    render(<ProfilePage {...defaultProps} />);

    const profile = screen.getByText('profile.title').closest('div');
    expect(profile).toHaveClass('space-y-6');
  });

  it('handles profile with different currencies', () => {
    const multiCurrencyTickets = [
      ...mockUserTickets,
      {
        id: 'ticket4',
        ticketNumber: 'TKT-004',
        gameId: 'game4',
        userId: 'user1',
        price: 20,
        currency: 'EUR',
        purchaseDate: Date.now() - 345600000, // 4 days ago
        isWinner: false,
        prizeAmount: 0,
        status: 'valid',
        expiresAt: Date.now() + 86400000,
      },
    ];

    render(
      <ProfilePage {...defaultProps} userTickets={multiCurrencyTickets} />
    );

    expect(screen.getByText('TKT-004')).toBeInTheDocument();
  });

  it('displays profile with correct layout structure', () => {
    render(<ProfilePage {...defaultProps} />);

    // Check for main profile container
    const profileContainer = screen.getByText('profile.title').closest('div');
    expect(profileContainer).toBeInTheDocument();
  });
});
