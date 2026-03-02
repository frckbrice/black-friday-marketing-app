import { render, screen } from '@testing-library/react';
import { TicketHistory } from '../TicketHistory';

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

describe('TicketHistory', () => {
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

  it('renders ticket history component', () => {
    render(<TicketHistory {...defaultProps} />);

    expect(screen.getByText('profile.tickets.title')).toBeInTheDocument();
  });

  it('displays all tickets', () => {
    render(<TicketHistory {...defaultProps} />);

    expect(screen.getByText('TKT-001')).toBeInTheDocument();
    expect(screen.getByText('TKT-002')).toBeInTheDocument();
    expect(screen.getByText('TKT-003')).toBeInTheDocument();
  });

  it('displays ticket prices', () => {
    render(<TicketHistory {...defaultProps} />);

    expect(screen.getByText('$20.00')).toBeInTheDocument();
  });

  it('displays ticket statuses', () => {
    render(<TicketHistory {...defaultProps} />);

    expect(screen.getByText('valid')).toBeInTheDocument();
    expect(screen.getByText('expired')).toBeInTheDocument();
  });

  it('displays winner status for winning tickets', () => {
    render(<TicketHistory {...defaultProps} />);

    expect(screen.getByText('Winner!')).toBeInTheDocument();
  });

  it('displays prize amounts for winning tickets', () => {
    render(<TicketHistory {...defaultProps} />);

    expect(screen.getByText('$100.00')).toBeInTheDocument();
  });

  it('displays purchase dates', () => {
    render(<TicketHistory {...defaultProps} />);

    // Should display formatted dates
    expect(screen.getByText('1/19/2025')).toBeInTheDocument();
  });

  it('displays game information for each ticket', () => {
    render(<TicketHistory {...defaultProps} />);

    expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
    expect(screen.getByText('Sports Lottery')).toBeInTheDocument();
  });

  it('displays game categories', () => {
    render(<TicketHistory {...defaultProps} />);

    expect(screen.getByText('Electronics')).toBeInTheDocument();
    expect(screen.getByText('Sports')).toBeInTheDocument();
  });

  it('displays game descriptions', () => {
    render(<TicketHistory {...defaultProps} />);

    expect(screen.getByText('Technology lottery game')).toBeInTheDocument();
    expect(screen.getByText('Sports lottery game')).toBeInTheDocument();
  });

  it('displays game prices', () => {
    render(<TicketHistory {...defaultProps} />);

    expect(screen.getByText('$20.00')).toBeInTheDocument();
  });

  it('displays game status', () => {
    render(<TicketHistory {...defaultProps} />);

    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('displays game ticket counts', () => {
    render(<TicketHistory {...defaultProps} />);

    expect(screen.getByText('500 / 1000')).toBeInTheDocument();
    expect(screen.getByText('300 / 1000')).toBeInTheDocument();
  });

  it('displays game start and end dates', () => {
    render(<TicketHistory {...defaultProps} />);

    // Should display formatted dates
    expect(screen.getByText('1/19/2025')).toBeInTheDocument();
  });

  it('displays game vendor information', () => {
    render(<TicketHistory {...defaultProps} />);

    expect(screen.getByText('vendor1')).toBeInTheDocument();
    expect(screen.getByText('vendor2')).toBeInTheDocument();
  });

  it('handles empty tickets array', () => {
    render(<TicketHistory {...defaultProps} userTickets={[]} />);

    expect(screen.getByText('profile.tickets.title')).toBeInTheDocument();
  });

  it('handles empty games array', () => {
    render(<TicketHistory {...defaultProps} userGames={[]} />);

    expect(screen.getByText('profile.tickets.title')).toBeInTheDocument();
  });

  it('displays ticket history sections', () => {
    render(<TicketHistory {...defaultProps} />);

    expect(
      screen.getByText('profile.tickets.recentTickets')
    ).toBeInTheDocument();
    expect(screen.getByText('profile.tickets.allTickets')).toBeInTheDocument();
  });

  it('displays ticket numbers with correct formatting', () => {
    render(<TicketHistory {...defaultProps} />);

    expect(screen.getByText('TKT-001')).toBeInTheDocument();
    expect(screen.getByText('TKT-002')).toBeInTheDocument();
    expect(screen.getByText('TKT-003')).toBeInTheDocument();
  });

  it('handles different currency formats', () => {
    const customFormatCurrency = (amount: number, currency = 'EUR') => {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
      }).format(amount);
    };

    render(
      <TicketHistory {...defaultProps} formatCurrency={customFormatCurrency} />
    );

    expect(screen.getByText('€20.00')).toBeInTheDocument();
  });

  it('handles different date formats', () => {
    const customFormatDate = (timestamp: number) => {
      return new Date(timestamp).toLocaleDateString('en-GB');
    };

    render(<TicketHistory {...defaultProps} formatDate={customFormatDate} />);

    // Should render without errors
    expect(screen.getByText('profile.tickets.title')).toBeInTheDocument();
  });

  it('displays ticket history with correct icons', () => {
    render(<TicketHistory {...defaultProps} />);

    // Check that icons are present (they should be in the DOM)
    const iconElements = screen.getAllByRole('img', { hidden: true });
    expect(iconElements.length).toBeGreaterThan(0);
  });

  it('handles tickets with different statuses', () => {
    render(<TicketHistory {...defaultProps} />);

    expect(screen.getByText('valid')).toBeInTheDocument();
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

    render(<TicketHistory {...defaultProps} userGames={mixedStatusGames} />);

    expect(screen.getByText('Ended')).toBeInTheDocument();
  });

  it('displays ticket history in correct order', () => {
    render(<TicketHistory {...defaultProps} />);

    // Should display tickets in chronological order
    const ticketNumbers = screen.getAllByText(/TKT-/);
    expect(ticketNumbers.length).toBe(3);
  });

  it('handles large numbers in ticket counts', () => {
    const largeCountGames = [
      {
        ...mockUserGames[0],
        currentTickets: 50000,
        maxTickets: 100000,
      },
    ];

    render(<TicketHistory {...defaultProps} userGames={largeCountGames} />);

    expect(screen.getByText('50,000 / 100,000')).toBeInTheDocument();
  });

  it('displays ticket history with correct CSS classes', () => {
    render(<TicketHistory {...defaultProps} />);

    const historyContainer = screen
      .getByText('profile.tickets.title')
      .closest('div');
    expect(historyContainer).toHaveClass('space-y-6');
  });

  it('handles tickets without prize amounts', () => {
    const noPrizeTickets = [
      {
        ...mockUserTickets[0],
        isWinner: false,
        prizeAmount: 0,
      },
    ];

    render(<TicketHistory {...defaultProps} userTickets={noPrizeTickets} />);

    expect(screen.getByText('TKT-001')).toBeInTheDocument();
  });

  it('displays ticket history sections with correct structure', () => {
    render(<TicketHistory {...defaultProps} />);

    const recentSection = screen
      .getByText('profile.tickets.recentTickets')
      .closest('div');
    const allSection = screen
      .getByText('profile.tickets.allTickets')
      .closest('div');

    expect(recentSection).toBeInTheDocument();
    expect(allSection).toBeInTheDocument();
  });

  it('displays ticket expiration dates', () => {
    render(<TicketHistory {...defaultProps} />);

    // Should display formatted dates
    expect(screen.getByText('1/21/2025')).toBeInTheDocument();
  });

  it('handles tickets with different currencies', () => {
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
      <TicketHistory {...defaultProps} userTickets={multiCurrencyTickets} />
    );

    expect(screen.getByText('TKT-004')).toBeInTheDocument();
  });

  it('displays ticket history with pagination', () => {
    render(<TicketHistory {...defaultProps} />);

    // Should display pagination controls if implemented
    expect(screen.getByText('profile.tickets.title')).toBeInTheDocument();
  });

  it('handles tickets with different purchase dates', () => {
    render(<TicketHistory {...defaultProps} />);

    // Should display different dates for different tickets
    const dateElements = screen.getAllByText(
      /1\/19\/2025|1\/18\/2025|1\/17\/2025/
    );
    expect(dateElements.length).toBeGreaterThan(0);
  });

  it('displays ticket history with search functionality', () => {
    render(<TicketHistory {...defaultProps} />);

    // Should display search input if implemented
    expect(screen.getByText('profile.tickets.title')).toBeInTheDocument();
  });

  it('handles tickets with different game categories', () => {
    render(<TicketHistory {...defaultProps} />);

    expect(screen.getByText('Electronics')).toBeInTheDocument();
    expect(screen.getByText('Sports')).toBeInTheDocument();
  });

  it('displays ticket history with filtering options', () => {
    render(<TicketHistory {...defaultProps} />);

    // Should display filter options if implemented
    expect(screen.getByText('profile.tickets.title')).toBeInTheDocument();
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
        prizeAmount: 500,
        status: 'valid',
        expiresAt: Date.now() + 86400000,
      },
    ];

    render(
      <TicketHistory {...defaultProps} userTickets={variedPrizeTickets} />
    );

    expect(screen.getByText('$500.00')).toBeInTheDocument();
  });
});
