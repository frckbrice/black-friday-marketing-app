import { render, screen } from '@testing-library/react';
import { ProfileStats } from '../ProfileStats';

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

describe('ProfileStats', () => {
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

  const mockFormatCurrency = (amount: number, currency = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
    }).format(amount);
  };

  const defaultProps = {
    statistics: mockStatistics,
    formatCurrency: mockFormatCurrency,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders profile stats component', () => {
    render(<ProfileStats {...defaultProps} />);

    expect(screen.getByText('profile.stats.title')).toBeInTheDocument();
  });

  it('displays total tickets', () => {
    render(<ProfileStats {...defaultProps} />);

    expect(screen.getByText('50')).toBeInTheDocument();
    expect(screen.getByText('profile.stats.totalTickets')).toBeInTheDocument();
  });

  it('displays total spent', () => {
    render(<ProfileStats {...defaultProps} />);

    expect(screen.getByText('$1,000.00')).toBeInTheDocument();
    expect(screen.getByText('profile.stats.totalSpent')).toBeInTheDocument();
  });

  it('displays total winnings', () => {
    render(<ProfileStats {...defaultProps} />);

    expect(screen.getByText('$500.00')).toBeInTheDocument();
    expect(screen.getByText('profile.stats.totalWinnings')).toBeInTheDocument();
  });

  it('displays unique games', () => {
    render(<ProfileStats {...defaultProps} />);

    expect(screen.getByText('10')).toBeInTheDocument();
    expect(screen.getByText('profile.stats.uniqueGames')).toBeInTheDocument();
  });

  it('displays winning tickets', () => {
    render(<ProfileStats {...defaultProps} />);

    expect(screen.getByText('5')).toBeInTheDocument();
    expect(
      screen.getByText('profile.stats.winningTickets')
    ).toBeInTheDocument();
  });

  it('displays win rate', () => {
    render(<ProfileStats {...defaultProps} />);

    expect(screen.getByText('10%')).toBeInTheDocument();
    expect(screen.getByText('profile.stats.winRate')).toBeInTheDocument();
  });

  it('displays average ticket price', () => {
    render(<ProfileStats {...defaultProps} />);

    expect(screen.getByText('$20.00')).toBeInTheDocument();
    expect(
      screen.getByText('profile.stats.avgTicketPrice')
    ).toBeInTheDocument();
  });

  it('displays recent tickets', () => {
    render(<ProfileStats {...defaultProps} />);

    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('profile.stats.recentTickets')).toBeInTheDocument();
  });

  it('displays net profit', () => {
    render(<ProfileStats {...defaultProps} />);

    expect(screen.getByText('-$500.00')).toBeInTheDocument();
    expect(screen.getByText('profile.stats.netProfit')).toBeInTheDocument();
  });

  it('displays favorite category', () => {
    render(<ProfileStats {...defaultProps} />);

    expect(screen.getByText('Electronics')).toBeInTheDocument();
    expect(
      screen.getByText('profile.stats.favoriteCategory')
    ).toBeInTheDocument();
  });

  it('displays current streak', () => {
    render(<ProfileStats {...defaultProps} />);

    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('profile.stats.currentStreak')).toBeInTheDocument();
  });

  it('displays best month', () => {
    render(<ProfileStats {...defaultProps} />);

    expect(screen.getByText('January')).toBeInTheDocument();
    expect(screen.getByText('profile.stats.bestMonth')).toBeInTheDocument();
  });

  it('renders stats in grid layout', () => {
    render(<ProfileStats {...defaultProps} />);

    const statsContainer = screen
      .getByText('profile.stats.title')
      .closest('div');
    expect(statsContainer).toHaveClass(
      'grid',
      'grid-cols-1',
      'md:grid-cols-2',
      'lg:grid-cols-3',
      'gap-4'
    );
  });

  it('displays positive net profit correctly', () => {
    const positiveProfitStats = {
      ...mockStatistics,
      netProfit: 250,
    };

    render(<ProfileStats {...defaultProps} statistics={positiveProfitStats} />);

    expect(screen.getByText('$250.00')).toBeInTheDocument();
  });

  it('displays zero net profit correctly', () => {
    const zeroProfitStats = {
      ...mockStatistics,
      netProfit: 0,
    };

    render(<ProfileStats {...defaultProps} statistics={zeroProfitStats} />);

    expect(screen.getByText('$0.00')).toBeInTheDocument();
  });

  it('handles zero win rate', () => {
    const zeroWinRateStats = {
      ...mockStatistics,
      winRate: 0,
      winningTickets: 0,
    };

    render(<ProfileStats {...defaultProps} statistics={zeroWinRateStats} />);

    expect(screen.getByText('0%')).toBeInTheDocument();
  });

  it('handles 100% win rate', () => {
    const perfectWinRateStats = {
      ...mockStatistics,
      winRate: 100,
      winningTickets: 50,
    };

    render(<ProfileStats {...defaultProps} statistics={perfectWinRateStats} />);

    expect(screen.getByText('100%')).toBeInTheDocument();
  });

  it('displays large numbers correctly', () => {
    const largeStats = {
      ...mockStatistics,
      totalTickets: 10000,
      totalSpent: 100000,
      totalWinnings: 50000,
    };

    render(<ProfileStats {...defaultProps} statistics={largeStats} />);

    expect(screen.getByText('10,000')).toBeInTheDocument();
    expect(screen.getByText('$100,000.00')).toBeInTheDocument();
    expect(screen.getByText('$50,000.00')).toBeInTheDocument();
  });

  it('handles empty favorite category', () => {
    const noCategoryStats = {
      ...mockStatistics,
      favoriteCategory: 'None',
    };

    render(<ProfileStats {...defaultProps} statistics={noCategoryStats} />);

    expect(screen.getByText('None')).toBeInTheDocument();
  });

  it('handles empty best month', () => {
    const noMonthStats = {
      ...mockStatistics,
      bestMonth: 'None',
    };

    render(<ProfileStats {...defaultProps} statistics={noMonthStats} />);

    expect(screen.getByText('None')).toBeInTheDocument();
  });

  it('displays stats with correct icons', () => {
    render(<ProfileStats {...defaultProps} />);

    // Check that icons are present (they should be in the DOM)
    const iconElements = screen.getAllByRole('img', { hidden: true });
    expect(iconElements.length).toBeGreaterThan(0);
  });

  it('handles different currency formats', () => {
    const customFormatCurrency = (amount: number, currency = 'EUR') => {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
      }).format(amount);
    };

    render(
      <ProfileStats {...defaultProps} formatCurrency={customFormatCurrency} />
    );

    expect(screen.getByText('€1,000.00')).toBeInTheDocument();
  });

  it('displays all required stat labels', () => {
    render(<ProfileStats {...defaultProps} />);

    const expectedLabels = [
      'profile.stats.totalTickets',
      'profile.stats.totalSpent',
      'profile.stats.totalWinnings',
      'profile.stats.uniqueGames',
      'profile.stats.winningTickets',
      'profile.stats.winRate',
      'profile.stats.avgTicketPrice',
      'profile.stats.recentTickets',
      'profile.stats.netProfit',
      'profile.stats.favoriteCategory',
      'profile.stats.currentStreak',
      'profile.stats.bestMonth',
    ];

    expectedLabels.forEach(label => {
      expect(screen.getByText(label)).toBeInTheDocument();
    });
  });

  it('handles zero values for all stats', () => {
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

    render(<ProfileStats {...defaultProps} statistics={zeroStats} />);

    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByText('None')).toBeInTheDocument();
  });

  it('renders with correct CSS classes for stat cards', () => {
    render(<ProfileStats {...defaultProps} />);

    const statCards = screen.getAllByText(/profile\.stats\./);
    statCards.forEach(card => {
      const cardElement = card.closest('div');
      expect(cardElement).toHaveClass(
        'bg-white',
        'p-4',
        'rounded-lg',
        'shadow'
      );
    });
  });

  it('displays percentage values correctly', () => {
    const percentageStats = {
      ...mockStatistics,
      winRate: 25.5,
    };

    render(<ProfileStats {...defaultProps} statistics={percentageStats} />);

    expect(screen.getByText('25.5%')).toBeInTheDocument();
  });

  it('handles decimal values in currency', () => {
    const decimalStats = {
      ...mockStatistics,
      totalSpent: 1234.56,
      totalWinnings: 789.12,
    };

    render(<ProfileStats {...defaultProps} statistics={decimalStats} />);

    expect(screen.getByText('$1,234.56')).toBeInTheDocument();
    expect(screen.getByText('$789.12')).toBeInTheDocument();
  });
});
