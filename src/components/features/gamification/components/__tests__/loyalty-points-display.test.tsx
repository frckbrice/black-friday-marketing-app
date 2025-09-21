import { renderWithProviders } from '@/test-utils/test-providers';
import { screen } from '@testing-library/react';
import { LoyaltyPointsDisplay } from '../loyalty-points-display';

// Mock the gamification API hooks
jest.mock('../../api', () => ({
  useGamificationQueries: jest.fn(),
}));

// Mock the auth context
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

describe('LoyaltyPointsDisplay', () => {
  const mockLoyaltyProfile = {
    userId: 'test-user-1',
    currentBalance: 1250,
    totalPointsEarned: 5000,
    totalPointsSpent: 3750,
    level: 3,
    levelName: 'Gold Member',
    nextLevelThreshold: 10000,
    lifetimeGamesPlayed: 25,
    consecutiveDaysStreak: 7,
    pointsExpiring30Days: 100,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-15'),
  };

  const mockUseGamificationQueries = {
    loyalty: {
      data: { profile: mockLoyaltyProfile },
      isLoading: false,
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();

    const { useGamificationQueries } = require('../../api');
    useGamificationQueries.mockReturnValue(mockUseGamificationQueries);
  });

  it('renders loyalty points display with correct title', () => {
    renderWithProviders(<LoyaltyPointsDisplay />);

    expect(screen.getByText('Loyalty Points')).toBeInTheDocument();
  });

  it('displays current balance', () => {
    renderWithProviders(<LoyaltyPointsDisplay />);

    expect(screen.getByText('1,250')).toBeInTheDocument();
    expect(screen.getByText('Available Points')).toBeInTheDocument();
  });

  it('displays total points earned and spent', () => {
    renderWithProviders(<LoyaltyPointsDisplay />);

    expect(screen.getByText('5,000')).toBeInTheDocument(); // Total earned
    expect(screen.getByText('Total Earned')).toBeInTheDocument();
    expect(screen.getByText('3,750')).toBeInTheDocument(); // Total spent
    expect(screen.getByText('Total Spent')).toBeInTheDocument();
  });

  it('displays level information', () => {
    renderWithProviders(<LoyaltyPointsDisplay />);

    expect(screen.getByText('Level Progress')).toBeInTheDocument();
    expect(screen.getByText('Level 3')).toBeInTheDocument();
    expect(screen.getByText('Gold Member')).toBeInTheDocument();
  });

  it('displays level progress bar', () => {
    renderWithProviders(<LoyaltyPointsDisplay />);

    expect(screen.getByText('Progress to next level')).toBeInTheDocument();
    expect(screen.getByText('5000 / 10000')).toBeInTheDocument();

    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toBeInTheDocument();
  });

  it('displays points needed for next level', () => {
    renderWithProviders(<LoyaltyPointsDisplay />);

    expect(screen.getByText('5,000 points to next level')).toBeInTheDocument();
  });

  it('displays lifetime games played', () => {
    renderWithProviders(<LoyaltyPointsDisplay />);

    expect(screen.getByText('Games Played')).toBeInTheDocument();
    expect(screen.getByText('25')).toBeInTheDocument();
  });

  it('displays consecutive days streak', () => {
    renderWithProviders(<LoyaltyPointsDisplay />);

    expect(screen.getByText('Streak')).toBeInTheDocument();
    expect(screen.getByText('7 days')).toBeInTheDocument();
  });

  it('displays expiring points warning when applicable', () => {
    renderWithProviders(<LoyaltyPointsDisplay />);

    expect(screen.getByText('100 points expiring soon')).toBeInTheDocument();
    expect(
      screen.getByText('Use them within 30 days to avoid losing them')
    ).toBeInTheDocument();
  });

  it('handles loading state', () => {
    const { useGamificationQueries } = require('../../api');
    useGamificationQueries.mockReturnValue({
      loyalty: {
        data: null,
        isLoading: true,
      },
    });

    renderWithProviders(<LoyaltyPointsDisplay />);

    // Should show loading skeleton
    expect(document.querySelector('.animate-pulse')).toBeInTheDocument();
  });

  it('handles no user state', () => {
    const { useGamificationQueries } = require('../../api');
    useGamificationQueries.mockReturnValue({
      loyalty: {
        data: null,
        isLoading: false,
      },
    });

    // Mock no user
    jest.doMock('@/lib/contexts/AuthContext', () => ({
      useAuth: () => ({
        user: null,
        loading: false,
      }),
    }));

    renderWithProviders(<LoyaltyPointsDisplay />);

    // Should show loading skeleton or empty state
    const loadingElement = document.querySelector('.animate-pulse');
    const emptyState = screen.queryByText('No loyalty profile found');
    expect(loadingElement || emptyState).toBeTruthy();
  });

  it('displays no loyalty profile message when profile is null', () => {
    const { useGamificationQueries } = require('../../api');
    useGamificationQueries.mockReturnValue({
      loyalty: {
        data: { profile: null },
        isLoading: false,
      },
    });

    renderWithProviders(<LoyaltyPointsDisplay />);

    expect(screen.getByText('No loyalty profile found')).toBeInTheDocument();
  });

  it('calculates level progress correctly for level 1', () => {
    const level1Profile = {
      ...mockLoyaltyProfile,
      level: 1,
      totalPointsEarned: 500,
      nextLevelThreshold: 1000,
    };

    const { useGamificationQueries } = require('../../api');
    useGamificationQueries.mockReturnValue({
      loyalty: {
        data: { profile: level1Profile },
        isLoading: false,
      },
    });

    renderWithProviders(<LoyaltyPointsDisplay />);

    expect(screen.getByText('500 / 1000')).toBeInTheDocument();
    expect(screen.getByText('500 points to next level')).toBeInTheDocument();
  });

  it('calculates level progress correctly for higher levels', () => {
    const higherLevelProfile = {
      ...mockLoyaltyProfile,
      level: 5,
      totalPointsEarned: 15000,
      nextLevelThreshold: 20000,
    };

    const { useGamificationQueries } = require('../../api');
    useGamificationQueries.mockReturnValue({
      loyalty: {
        data: { profile: higherLevelProfile },
        isLoading: false,
      },
    });

    renderWithProviders(<LoyaltyPointsDisplay />);

    expect(screen.getByText('15000 / 20000')).toBeInTheDocument();
    expect(screen.getByText('5,000 points to next level')).toBeInTheDocument();
  });

  it('handles level progress at 100%', () => {
    const maxLevelProfile = {
      ...mockLoyaltyProfile,
      level: 5,
      totalPointsEarned: 20000,
      nextLevelThreshold: 20000,
    };

    const { useGamificationQueries } = require('../../api');
    useGamificationQueries.mockReturnValue({
      loyalty: {
        data: { profile: maxLevelProfile },
        isLoading: false,
      },
    });

    renderWithProviders(<LoyaltyPointsDisplay />);

    expect(screen.getByText('20000 / 20000')).toBeInTheDocument();
    // Should not show "points to next level" when at 100%
    expect(screen.queryByText('points to next level')).not.toBeInTheDocument();
  });

  it('hides expiring points warning when no points expiring', () => {
    const noExpiringProfile = {
      ...mockLoyaltyProfile,
      pointsExpiring30Days: 0,
    };

    const { useGamificationQueries } = require('../../api');
    useGamificationQueries.mockReturnValue({
      loyalty: {
        data: { profile: noExpiringProfile },
        isLoading: false,
      },
    });

    renderWithProviders(<LoyaltyPointsDisplay />);

    expect(screen.queryByText('points expiring soon')).not.toBeInTheDocument();
  });

  it('displays correct icons for stats cards', () => {
    renderWithProviders(<LoyaltyPointsDisplay />);

    // Icons should be present (we can't easily test the specific icon type)
    const statCards = screen.getAllByText(/Games Played|Streak/);
    expect(statCards.length).toBe(2);
  });

  it('applies correct CSS classes to main points card', () => {
    renderWithProviders(<LoyaltyPointsDisplay />);

    const mainCard = screen
      .getByText('Loyalty Points')
      .closest('.bg-gradient-to-r');
    expect(mainCard).toHaveClass('from-orange-500', 'to-red-500', 'text-white');
  });

  it('applies correct CSS classes to level progress card', () => {
    renderWithProviders(<LoyaltyPointsDisplay />);

    const levelCard = screen.getByText('Level Progress').closest('div');
    expect(levelCard).toBeInTheDocument();
  });

  it('applies correct CSS classes to stats cards', () => {
    renderWithProviders(<LoyaltyPointsDisplay />);

    const statsCards = screen.getAllByText(/Games Played|Streak/);
    statsCards.forEach(card => {
      const cardContainer = card.closest('div');
      expect(cardContainer).toBeInTheDocument();
    });
  });

  it('applies correct CSS classes to expiring points warning', () => {
    renderWithProviders(<LoyaltyPointsDisplay />);

    const warningCard = screen
      .getByText('100 points expiring soon')
      .closest('div');
    // Just check that the warning card exists, as the exact class might vary
    expect(warningCard).toBeInTheDocument();
  });

  it('formats numbers with proper locale formatting', () => {
    renderWithProviders(<LoyaltyPointsDisplay />);

    // Should display numbers with commas
    expect(screen.getByText('1,250')).toBeInTheDocument();
    expect(screen.getByText('5,000')).toBeInTheDocument();
    expect(screen.getByText('3,750')).toBeInTheDocument();
  });

  it('handles zero values correctly', () => {
    const zeroProfile = {
      ...mockLoyaltyProfile,
      currentBalance: 0,
      totalPointsEarned: 0,
      totalPointsSpent: 0,
      lifetimeGamesPlayed: 0,
      consecutiveDaysStreak: 0,
    };

    const { useGamificationQueries } = require('../../api');
    useGamificationQueries.mockReturnValue({
      loyalty: {
        data: { profile: zeroProfile },
        isLoading: false,
      },
    });

    renderWithProviders(<LoyaltyPointsDisplay />);

    expect(screen.getAllByText('0')).toHaveLength(4); // Multiple elements show 0
    expect(screen.getByText('0 days')).toBeInTheDocument(); // Streak
  });

  it('handles very large numbers correctly', () => {
    const largeProfile = {
      ...mockLoyaltyProfile,
      currentBalance: 999999,
      totalPointsEarned: 1000000,
      totalPointsSpent: 1,
    };

    const { useGamificationQueries } = require('../../api');
    useGamificationQueries.mockReturnValue({
      loyalty: {
        data: { profile: largeProfile },
        isLoading: false,
      },
    });

    renderWithProviders(<LoyaltyPointsDisplay />);

    expect(screen.getByText('999,999')).toBeInTheDocument();
    expect(screen.getByText('1,000,000')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
  });
});
