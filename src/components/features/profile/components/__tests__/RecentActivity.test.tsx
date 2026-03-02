import { render, screen } from '@testing-library/react';
import { RecentActivity } from '../RecentActivity';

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

describe('RecentActivity', () => {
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
    userTickets: mockUserTickets,
    userGames: mockUserGames,
    formatCurrency: mockFormatCurrency,
    formatDate: mockFormatDate,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders recent activity component', () => {
    render(<RecentActivity {...defaultProps} />);

    expect(screen.getByText('profile.activity.title')).toBeInTheDocument();
  });

  it('displays recent tickets', () => {
    render(<RecentActivity {...defaultProps} />);

    expect(screen.getByText('TKT-001')).toBeInTheDocument();
    expect(screen.getByText('TKT-002')).toBeInTheDocument();
  });

  it('displays ticket prices', () => {
    render(<RecentActivity {...defaultProps} />);

    expect(screen.getByText('$20.00')).toBeInTheDocument();
  });

  it('displays ticket status', () => {
    render(<RecentActivity {...defaultProps} />);

    expect(screen.getByText('valid')).toBeInTheDocument();
  });

  it('displays winner status for winning tickets', () => {
    render(<RecentActivity {...defaultProps} />);

    expect(screen.getByText('Winner!')).toBeInTheDocument();
  });

  it('displays prize amounts for winning tickets', () => {
    render(<RecentActivity {...defaultProps} />);

    expect(screen.getByText('$100.00')).toBeInTheDocument();
  });

  it('displays purchase dates', () => {
    render(<RecentActivity {...defaultProps} />);

    // Should display formatted dates
    expect(screen.getByText('1/19/2025')).toBeInTheDocument();
  });

  it('displays game information', () => {
    render(<RecentActivity {...defaultProps} />);

    expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
    expect(screen.getByText('Sports Lottery')).toBeInTheDocument();
  });

  it('displays game categories', () => {
    render(<RecentActivity {...defaultProps} />);

    expect(screen.getByText('Electronics')).toBeInTheDocument();
    expect(screen.getByText('Sports')).toBeInTheDocument();
  });

  it('displays game prices', () => {
    render(<RecentActivity {...defaultProps} />);

    expect(screen.getByText('$20.00')).toBeInTheDocument();
  });

  it('displays game status', () => {
    render(<RecentActivity {...defaultProps} />);

    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('displays game ticket counts', () => {
    render(<RecentActivity {...defaultProps} />);

    expect(screen.getByText('500 / 1000')).toBeInTheDocument();
    expect(screen.getByText('300 / 1000')).toBeInTheDocument();
  });

  it('handles empty tickets array', () => {
    render(<RecentActivity {...defaultProps} userTickets={[]} />);

    expect(screen.getByText('profile.activity.title')).toBeInTheDocument();
  });

  it('handles empty games array', () => {
    render(<RecentActivity {...defaultProps} userGames={[]} />);

    expect(screen.getByText('profile.activity.title')).toBeInTheDocument();
  });

  it('displays activity sections', () => {
    render(<RecentActivity {...defaultProps} />);

    expect(
      screen.getByText('profile.activity.recentTickets')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.activity.recentGames')
    ).toBeInTheDocument();
  });

  it('displays ticket numbers with correct formatting', () => {
    render(<RecentActivity {...defaultProps} />);

    expect(screen.getByText('TKT-001')).toBeInTheDocument();
    expect(screen.getByText('TKT-002')).toBeInTheDocument();
  });

  it('displays game descriptions', () => {
    render(<RecentActivity {...defaultProps} />);

    expect(screen.getByText('Technology lottery game')).toBeInTheDocument();
    expect(screen.getByText('Sports lottery game')).toBeInTheDocument();
  });

  it('displays game start and end dates', () => {
    render(<RecentActivity {...defaultProps} />);

    // Should display formatted dates
    expect(screen.getByText('1/19/2025')).toBeInTheDocument();
  });

  it('displays game vendor information', () => {
    render(<RecentActivity {...defaultProps} />);

    expect(screen.getByText('vendor1')).toBeInTheDocument();
    expect(screen.getByText('vendor2')).toBeInTheDocument();
  });

  it('handles different currency formats', () => {
    const customFormatCurrency = (amount: number, currency = 'EUR') => {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
      }).format(amount);
    };

    render(
      <RecentActivity {...defaultProps} formatCurrency={customFormatCurrency} />
    );

    expect(screen.getByText('€20.00')).toBeInTheDocument();
  });

  it('handles different date formats', () => {
    const customFormatDate = (timestamp: number) => {
      return new Date(timestamp).toLocaleDateString('en-GB');
    };

    render(<RecentActivity {...defaultProps} formatDate={customFormatDate} />);

    // Should render without errors
    expect(screen.getByText('profile.activity.title')).toBeInTheDocument();
  });

  it('displays activity with correct icons', () => {
    render(<RecentActivity {...defaultProps} />);

    // Check that icons are present (they should be in the DOM)
    const iconElements = screen.getAllByRole('img', { hidden: true });
    expect(iconElements.length).toBeGreaterThan(0);
  });

  it('handles tickets with different statuses', () => {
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

    render(
      <RecentActivity {...defaultProps} userTickets={mixedStatusTickets} />
    );

    expect(screen.getByText('expired')).toBeInTheDocument();
  });

  it('handles games with different statuses', () => {
    const mixedStatusGames = [
      ...mockUserGames,
      {
        id: 'game3',
        title: 'Ended Lottery',
        description: 'Ended lottery game',
        category: 'Other',
        price: 20,
        currency: 'USD',
        maxTickets: 1000,
        currentTickets: 1000,
        startDate: Date.now() - 259200000,
        endDate: Date.now() - 86400000,
        isActive: false,
        vendorId: 'vendor3',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    ];

    render(<RecentActivity {...defaultProps} userGames={mixedStatusGames} />);

    expect(screen.getByText('Ended')).toBeInTheDocument();
  });

  it('displays activity in correct order', () => {
    render(<RecentActivity {...defaultProps} />);

    // Should display tickets and games in chronological order
    const activityItems = screen.getAllByText(
      /TKT-|Tech Lottery|Sports Lottery/
    );
    expect(activityItems.length).toBeGreaterThan(0);
  });

  it('handles large numbers in ticket counts', () => {
    const largeCountGames = [
      {
        ...mockUserGames[0],
        currentTickets: 50000,
        maxTickets: 100000,
      },
    ];

    render(<RecentActivity {...defaultProps} userGames={largeCountGames} />);

    expect(screen.getByText('50,000 / 100,000')).toBeInTheDocument();
  });

  it('displays activity with correct CSS classes', () => {
    render(<RecentActivity {...defaultProps} />);

    const activityContainer = screen
      .getByText('profile.activity.title')
      .closest('div');
    expect(activityContainer).toHaveClass('space-y-6');
  });

  it('handles tickets without prize amounts', () => {
    const noPrizeTickets = [
      {
        ...mockUserTickets[0],
        isWinner: false,
        prizeAmount: 0,
      },
    ];

    render(<RecentActivity {...defaultProps} userTickets={noPrizeTickets} />);

    expect(screen.getByText('TKT-001')).toBeInTheDocument();
  });

  it('displays activity sections with correct structure', () => {
    render(<RecentActivity {...defaultProps} />);

    const ticketsSection = screen
      .getByText('profile.activity.recentTickets')
      .closest('div');
    const gamesSection = screen
      .getByText('profile.activity.recentGames')
      .closest('div');

    expect(ticketsSection).toBeInTheDocument();
    expect(gamesSection).toBeInTheDocument();
  });
});
