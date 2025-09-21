import { render, screen } from '@testing-library/react';
import { AdvancedAnalytics } from '../AdvancedAnalytics';

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

describe('AdvancedAnalytics', () => {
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
    statistics: mockStatistics,
    userTickets: mockUserTickets,
    userGames: mockUserGames,
    formatCurrency: mockFormatCurrency,
    formatDate: mockFormatDate,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders advanced analytics component', () => {
    render(<AdvancedAnalytics {...defaultProps} />);

    expect(screen.getByText('profile.analytics.title')).toBeInTheDocument();
  });

  it('displays key statistics cards', () => {
    render(<AdvancedAnalytics {...defaultProps} />);

    expect(screen.getByText('50')).toBeInTheDocument(); // Total tickets
    expect(screen.getByText('$1,000.00')).toBeInTheDocument(); // Total spent
    expect(screen.getByText('$500.00')).toBeInTheDocument(); // Total winnings
    expect(screen.getByText('10')).toBeInTheDocument(); // Unique games
  });

  it('displays win rate and profit information', () => {
    render(<AdvancedAnalytics {...defaultProps} />);

    expect(screen.getByText('10%')).toBeInTheDocument(); // Win rate
    expect(screen.getByText('-$500.00')).toBeInTheDocument(); // Net profit
  });

  it('displays favorite category and current streak', () => {
    render(<AdvancedAnalytics {...defaultProps} />);

    expect(screen.getByText('Electronics')).toBeInTheDocument(); // Favorite category
    expect(screen.getByText('3')).toBeInTheDocument(); // Current streak
  });

  it('displays best month information', () => {
    render(<AdvancedAnalytics {...defaultProps} />);

    expect(screen.getByText('January')).toBeInTheDocument(); // Best month
  });

  it('renders analytics cards with correct structure', () => {
    render(<AdvancedAnalytics {...defaultProps} />);

    // Check for card titles
    expect(screen.getByText('profile.analytics.overview')).toBeInTheDocument();
    expect(
      screen.getByText('profile.analytics.performance')
    ).toBeInTheDocument();
    expect(screen.getByText('profile.analytics.trends')).toBeInTheDocument();
  });

  it('displays recent activity information', () => {
    render(<AdvancedAnalytics {...defaultProps} />);

    expect(screen.getByText('5')).toBeInTheDocument(); // Recent tickets
  });

  it('handles empty statistics gracefully', () => {
    const emptyStatistics = {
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

    render(
      <AdvancedAnalytics {...defaultProps} statistics={emptyStatistics} />
    );

    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByText('None')).toBeInTheDocument();
  });

  it('handles empty tickets and games arrays', () => {
    render(
      <AdvancedAnalytics {...defaultProps} userTickets={[]} userGames={[]} />
    );

    expect(screen.getByText('profile.analytics.title')).toBeInTheDocument();
  });

  it('displays average ticket price correctly', () => {
    render(<AdvancedAnalytics {...defaultProps} />);

    expect(screen.getByText('$20.00')).toBeInTheDocument(); // Average ticket price
  });

  it('renders with correct icons', () => {
    render(<AdvancedAnalytics {...defaultProps} />);

    // Check that icons are present (they should be in the DOM)
    const iconElements = screen.getAllByRole('img', { hidden: true });
    expect(iconElements.length).toBeGreaterThan(0);
  });

  it('displays winning tickets count', () => {
    render(<AdvancedAnalytics {...defaultProps} />);

    expect(screen.getByText('5')).toBeInTheDocument(); // Winning tickets
  });

  it('handles different currency formats', () => {
    const customFormatCurrency = (amount: number, currency = 'EUR') => {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
      }).format(amount);
    };

    render(
      <AdvancedAnalytics
        {...defaultProps}
        formatCurrency={customFormatCurrency}
      />
    );

    expect(screen.getByText('€1,000.00')).toBeInTheDocument();
  });

  it('displays trend information', () => {
    render(<AdvancedAnalytics {...defaultProps} />);

    expect(screen.getByText('profile.analytics.trends')).toBeInTheDocument();
  });

  it('handles large numbers correctly', () => {
    const largeStatistics = {
      ...mockStatistics,
      totalTickets: 10000,
      totalSpent: 100000,
      totalWinnings: 50000,
    };

    render(
      <AdvancedAnalytics {...defaultProps} statistics={largeStatistics} />
    );

    expect(screen.getByText('10,000')).toBeInTheDocument();
    expect(screen.getByText('$100,000.00')).toBeInTheDocument();
  });

  it('displays performance metrics', () => {
    render(<AdvancedAnalytics {...defaultProps} />);

    expect(
      screen.getByText('profile.analytics.performance')
    ).toBeInTheDocument();
  });

  it('handles zero win rate', () => {
    const zeroWinRateStats = {
      ...mockStatistics,
      winRate: 0,
      winningTickets: 0,
    };

    render(
      <AdvancedAnalytics {...defaultProps} statistics={zeroWinRateStats} />
    );

    expect(screen.getByText('0%')).toBeInTheDocument();
  });

  it('displays overview section', () => {
    render(<AdvancedAnalytics {...defaultProps} />);

    expect(screen.getByText('profile.analytics.overview')).toBeInTheDocument();
  });

  it('handles different date formats', () => {
    const customFormatDate = (timestamp: number) => {
      return new Date(timestamp).toLocaleDateString('en-GB');
    };

    render(
      <AdvancedAnalytics {...defaultProps} formatDate={customFormatDate} />
    );

    // Should render without errors
    expect(screen.getByText('profile.analytics.title')).toBeInTheDocument();
  });
});
