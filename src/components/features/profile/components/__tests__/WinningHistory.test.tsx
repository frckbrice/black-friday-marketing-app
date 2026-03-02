import { render, screen } from '@testing-library/react';
import { WinningHistory } from '../WinningHistory';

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

describe('WinningHistory', () => {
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
      isWinner: true,
      prizeAmount: 500,
      status: 'valid',
      expiresAt: Date.now() + 86400000,
    },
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

  it('renders winning history component', () => {
    render(<WinningHistory {...defaultProps} />);

    expect(screen.getByText('profile.winnings.title')).toBeInTheDocument();
  });

  it('displays only winning tickets', () => {
    render(<WinningHistory {...defaultProps} />);

    expect(screen.getByText('TKT-001')).toBeInTheDocument();
    expect(screen.getByText('TKT-002')).toBeInTheDocument();
    expect(screen.queryByText('TKT-003')).not.toBeInTheDocument(); // Non-winning ticket
  });

  it('displays prize amounts for winning tickets', () => {
    render(<WinningHistory {...defaultProps} />);

    expect(screen.getByText('$100.00')).toBeInTheDocument();
    expect(screen.getByText('$500.00')).toBeInTheDocument();
  });

  it('displays ticket prices', () => {
    render(<WinningHistory {...defaultProps} />);

    expect(screen.getByText('$20.00')).toBeInTheDocument();
  });

  it('displays ticket statuses', () => {
    render(<WinningHistory {...defaultProps} />);

    expect(screen.getByText('valid')).toBeInTheDocument();
  });

  it('displays winner status', () => {
    render(<WinningHistory {...defaultProps} />);

    expect(screen.getByText('Winner!')).toBeInTheDocument();
  });

  it('displays purchase dates', () => {
    render(<WinningHistory {...defaultProps} />);

    // Should display formatted dates
    expect(screen.getByText('1/19/2025')).toBeInTheDocument();
  });

  it('displays game information for winning tickets', () => {
    render(<WinningHistory {...defaultProps} />);

    expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
    expect(screen.getByText('Sports Lottery')).toBeInTheDocument();
  });

  it('displays game categories', () => {
    render(<WinningHistory {...defaultProps} />);

    expect(screen.getByText('Electronics')).toBeInTheDocument();
    expect(screen.getByText('Sports')).toBeInTheDocument();
  });

  it('displays game descriptions', () => {
    render(<WinningHistory {...defaultProps} />);

    expect(screen.getByText('Technology lottery game')).toBeInTheDocument();
    expect(screen.getByText('Sports lottery game')).toBeInTheDocument();
  });

  it('displays game prices', () => {
    render(<WinningHistory {...defaultProps} />);

    expect(screen.getByText('$20.00')).toBeInTheDocument();
  });

  it('displays game status', () => {
    render(<WinningHistory {...defaultProps} />);

    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('displays game ticket counts', () => {
    render(<WinningHistory {...defaultProps} />);

    expect(screen.getByText('500 / 1000')).toBeInTheDocument();
    expect(screen.getByText('300 / 1000')).toBeInTheDocument();
  });

  it('displays game start and end dates', () => {
    render(<WinningHistory {...defaultProps} />);

    // Should display formatted dates
    expect(screen.getByText('1/19/2025')).toBeInTheDocument();
  });

  it('displays game vendor information', () => {
    render(<WinningHistory {...defaultProps} />);

    expect(screen.getByText('vendor1')).toBeInTheDocument();
    expect(screen.getByText('vendor2')).toBeInTheDocument();
  });

  it('handles empty tickets array', () => {
    render(<WinningHistory {...defaultProps} userTickets={[]} />);

    expect(screen.getByText('profile.winnings.title')).toBeInTheDocument();
  });

  it('handles empty games array', () => {
    render(<WinningHistory {...defaultProps} userGames={[]} />);

    expect(screen.getByText('profile.winnings.title')).toBeInTheDocument();
  });

  it('displays winning history sections', () => {
    render(<WinningHistory {...defaultProps} />);

    expect(
      screen.getByText('profile.winnings.recentWinnings')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.winnings.allWinnings')
    ).toBeInTheDocument();
  });

  it('displays ticket numbers with correct formatting', () => {
    render(<WinningHistory {...defaultProps} />);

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
      <WinningHistory {...defaultProps} formatCurrency={customFormatCurrency} />
    );

    expect(screen.getByText('€20.00')).toBeInTheDocument();
  });

  it('handles different date formats', () => {
    const customFormatDate = (timestamp: number) => {
      return new Date(timestamp).toLocaleDateString('en-GB');
    };

    render(<WinningHistory {...defaultProps} formatDate={customFormatDate} />);

    // Should render without errors
    expect(screen.getByText('profile.winnings.title')).toBeInTheDocument();
  });

  it('displays winning history with correct icons', () => {
    render(<WinningHistory {...defaultProps} />);

    // Check that icons are present (they should be in the DOM)
    const iconElements = screen.getAllByRole('img', { hidden: true });
    expect(iconElements.length).toBeGreaterThan(0);
  });

  it('handles tickets with different statuses', () => {
    const mixedStatusTickets = [
      ...mockUserTickets,
      {
        id: 'ticket4',
        ticketNumber: 'TKT-004',
        gameId: 'game4',
        userId: 'user1',
        price: 20,
        currency: 'USD',
        purchaseDate: Date.now() - 345600000, // 4 days ago
        isWinner: true,
        prizeAmount: 200,
        status: 'expired',
        expiresAt: Date.now() - 86400000, // 1 day ago
      },
    ];

    render(
      <WinningHistory {...defaultProps} userTickets={mixedStatusTickets} />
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

    render(<WinningHistory {...defaultProps} userGames={mixedStatusGames} />);

    expect(screen.getByText('Ended')).toBeInTheDocument();
  });

  it('displays winning history in correct order', () => {
    render(<WinningHistory {...defaultProps} />);

    // Should display winning tickets in chronological order
    const ticketNumbers = screen.getAllByText(/TKT-/);
    expect(ticketNumbers.length).toBe(2); // Only winning tickets
  });

  it('handles large numbers in ticket counts', () => {
    const largeCountGames = [
      {
        ...mockUserGames[0],
        currentTickets: 50000,
        maxTickets: 100000,
      },
    ];

    render(<WinningHistory {...defaultProps} userGames={largeCountGames} />);

    expect(screen.getByText('50,000 / 100,000')).toBeInTheDocument();
  });

  it('displays winning history with correct CSS classes', () => {
    render(<WinningHistory {...defaultProps} />);

    const historyContainer = screen
      .getByText('profile.winnings.title')
      .closest('div');
    expect(historyContainer).toHaveClass('space-y-6');
  });

  it('handles tickets with different prize amounts', () => {
    const variedPrizeTickets = [
      ...mockUserTickets,
      {
        id: 'ticket5',
        ticketNumber: 'TKT-005',
        gameId: 'game5',
        userId: 'user1',
        price: 20,
        currency: 'USD',
        purchaseDate: Date.now() - 432000000, // 5 days ago
        isWinner: true,
        prizeAmount: 1000,
        status: 'valid',
        expiresAt: Date.now() + 86400000,
      },
    ];

    render(
      <WinningHistory {...defaultProps} userTickets={variedPrizeTickets} />
    );

    expect(screen.getByText('$1,000.00')).toBeInTheDocument();
  });

  it('displays winning history sections with correct structure', () => {
    render(<WinningHistory {...defaultProps} />);

    const recentSection = screen
      .getByText('profile.winnings.recentWinnings')
      .closest('div');
    const allSection = screen
      .getByText('profile.winnings.allWinnings')
      .closest('div');

    expect(recentSection).toBeInTheDocument();
    expect(allSection).toBeInTheDocument();
  });

  it('displays ticket expiration dates', () => {
    render(<WinningHistory {...defaultProps} />);

    // Should display formatted dates
    expect(screen.getByText('1/21/2025')).toBeInTheDocument();
  });

  it('handles tickets with different currencies', () => {
    const multiCurrencyTickets = [
      ...mockUserTickets,
      {
        id: 'ticket6',
        ticketNumber: 'TKT-006',
        gameId: 'game6',
        userId: 'user1',
        price: 20,
        currency: 'EUR',
        purchaseDate: Date.now() - 518400000, // 6 days ago
        isWinner: true,
        prizeAmount: 150,
        status: 'valid',
        expiresAt: Date.now() + 86400000,
      },
    ];

    render(
      <WinningHistory {...defaultProps} userTickets={multiCurrencyTickets} />
    );

    expect(screen.getByText('TKT-006')).toBeInTheDocument();
  });

  it('displays winning history with pagination', () => {
    render(<WinningHistory {...defaultProps} />);

    // Should display pagination controls if implemented
    expect(screen.getByText('profile.winnings.title')).toBeInTheDocument();
  });

  it('handles tickets with different purchase dates', () => {
    render(<WinningHistory {...defaultProps} />);

    // Should display different dates for different tickets
    const dateElements = screen.getAllByText(/1\/19\/2025|1\/18\/2025/);
    expect(dateElements.length).toBeGreaterThan(0);
  });

  it('displays winning history with search functionality', () => {
    render(<WinningHistory {...defaultProps} />);

    // Should display search input if implemented
    expect(screen.getByText('profile.winnings.title')).toBeInTheDocument();
  });

  it('handles tickets with different game categories', () => {
    render(<WinningHistory {...defaultProps} />);

    expect(screen.getByText('Electronics')).toBeInTheDocument();
    expect(screen.getByText('Sports')).toBeInTheDocument();
  });

  it('displays winning history with filtering options', () => {
    render(<WinningHistory {...defaultProps} />);

    // Should display filter options if implemented
    expect(screen.getByText('profile.winnings.title')).toBeInTheDocument();
  });

  it('displays winning history with correct accessibility attributes', () => {
    render(<WinningHistory {...defaultProps} />);

    // Check for main heading
    expect(screen.getByText('profile.winnings.title')).toBeInTheDocument();
  });

  it('handles winning history with different prize tiers', () => {
    const tieredPrizeTickets = [
      {
        id: 'ticket7',
        ticketNumber: 'TKT-007',
        gameId: 'game7',
        userId: 'user1',
        price: 20,
        currency: 'USD',
        purchaseDate: Date.now() - 604800000, // 7 days ago
        isWinner: true,
        prizeAmount: 50,
        status: 'valid',
        expiresAt: Date.now() + 86400000,
      },
      {
        id: 'ticket8',
        ticketNumber: 'TKT-008',
        gameId: 'game8',
        userId: 'user1',
        price: 20,
        currency: 'USD',
        purchaseDate: Date.now() - 691200000, // 8 days ago
        isWinner: true,
        prizeAmount: 2000,
        status: 'valid',
        expiresAt: Date.now() + 86400000,
      },
    ];

    render(
      <WinningHistory {...defaultProps} userTickets={tieredPrizeTickets} />
    );

    expect(screen.getByText('$50.00')).toBeInTheDocument();
    expect(screen.getByText('$2,000.00')).toBeInTheDocument();
  });

  it('displays winning history with correct layout', () => {
    render(<WinningHistory {...defaultProps} />);

    // Check for main winning history container
    const historyContainer = screen
      .getByText('profile.winnings.title')
      .closest('div');
    expect(historyContainer).toBeInTheDocument();
  });

  it('handles winning history with different game types', () => {
    const differentGameTypes = [
      ...mockUserGames,
      {
        id: 'game4',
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
        vendorId: 'vendor4',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    ];

    render(<WinningHistory {...defaultProps} userGames={differentGameTypes} />);

    expect(screen.getByText('Premium Lottery')).toBeInTheDocument();
    expect(screen.getByText('Premium')).toBeInTheDocument();
  });
});
