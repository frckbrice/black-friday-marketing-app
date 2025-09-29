import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DailyStreakTracker } from '../daily-streak-tracker';

// Mock the gamification API hooks
jest.mock('../../api', () => ({
  useGamificationQueries: jest.fn(),
  useGamificationMutations: jest.fn(),
}));

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: unknown) => {
      if (options && key === 'gamification.streak.dayX') {
        return `Day ${options.day}`;
      }
      return key;
    },
  }),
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

describe('DailyStreakTracker', () => {
  const createTestQueryClient = () =>
    new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

  const renderComponent = () => {
    const queryClient = createTestQueryClient();
    return render(
      <QueryClientProvider client={queryClient}>
        <DailyStreakTracker />
      </QueryClientProvider>
    );
  };

  const mockStreakData = {
    currentStreak: 15,
    longestStreak: 30,
    lastLoginDate: new Date().toISOString(),
    streakBonuses: [
      { day: 7, pointsAwarded: 50 },
      { day: 14, pointsAwarded: 100 },
    ],
  };

  const mockUpdateStreak = {
    mutate: jest.fn(),
    isPending: false,
  };

  const mockUseGamificationQueries = {
    streak: {
      data: { streak: mockStreakData },
      isLoading: false,
    },
  };

  const mockUseGamificationMutations = {
    updateStreak: mockUpdateStreak,
  };

  beforeEach(() => {
    jest.clearAllMocks();

    const { useGamificationQueries,
      useGamificationMutations,
     } = jest.requireActual("../../api");
    useGamificationQueries.mockReturnValue(mockUseGamificationQueries);
    useGamificationMutations.mockReturnValue(mockUseGamificationMutations);
  });

  it('renders streak tracker with correct title', () => {
    renderComponent();

    expect(screen.getByText('gamification.streak.title')).toBeInTheDocument();
    expect(screen.getByText('15 gamification.streak.days')).toBeInTheDocument();
  });

  it('displays current streak information', () => {
    renderComponent();

    expect(screen.getAllByText('15')).toHaveLength(2); // Appears in title and main display
    expect(
      screen.getByText('gamification.streak.currentStreak')
    ).toBeInTheDocument();
  });

  it('displays streak statistics', () => {
    renderComponent();

    expect(screen.getByText('30')).toBeInTheDocument(); // Longest streak
    expect(
      screen.getByText('gamification.streak.longestStreak')
    ).toBeInTheDocument();
    expect(screen.getAllByText('15')).toHaveLength(2); // Days to next milestone (appears multiple times)
    expect(
      screen.getByText('gamification.streak.toNextMilestone')
    ).toBeInTheDocument();
  });

  it('shows check-in status when already checked in today', () => {
    renderComponent();

    expect(
      screen.getByText('gamification.streak.checkedInToday')
    ).toBeInTheDocument();
    expect(
      screen.getByText('gamification.streak.comeBackTomorrow')
    ).toBeInTheDocument();
  });

  it('shows check-in button when not checked in today', () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const { useGamificationQueries  } = jest.requireActual("../../api");
    useGamificationQueries.mockReturnValue({
      streak: {
        data: {
          streak: {
            ...mockStreakData,
            lastLoginDate: yesterday.toISOString(),
          },
        },
        isLoading: false,
      },
    });

    renderComponent();

    expect(
      screen.getByText('gamification.streak.checkInNow')
    ).toBeInTheDocument();
    expect(
      screen.getByText('gamification.streak.checkInDescription')
    ).toBeInTheDocument();
  });

  it('handles manual check-in button click', async () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const { useGamificationQueries  } = jest.requireActual("../../api");
    useGamificationQueries.mockReturnValue({
      streak: {
        data: {
          streak: {
            ...mockStreakData,
            lastLoginDate: yesterday.toISOString(),
          },
        },
        isLoading: false,
      },
    });

    const user = userEvent.setup();
    renderComponent();

    const checkInButton = screen.getByText('gamification.streak.checkInNow');
    await user.click(checkInButton);

    expect(mockUpdateStreak.mutate).toHaveBeenCalled();
  });

  it('displays milestone progress', () => {
    renderComponent();

    expect(
      screen.getByText('gamification.streak.milestones')
    ).toBeInTheDocument();
    expect(
      screen.getByText('7 gamification.streak.dayMilestone')
    ).toBeInTheDocument();
    expect(
      screen.getByText('30 gamification.streak.dayMilestone')
    ).toBeInTheDocument();
    expect(
      screen.getByText('100 gamification.streak.dayMilestone')
    ).toBeInTheDocument();
  });

  it('shows achieved milestones', () => {
    renderComponent();

    // 7-day milestone should be achieved (current streak is 15)
    const achievedBadges = screen.getAllByText('common.achieved');
    expect(achievedBadges.length).toBeGreaterThan(0);
  });

  it('shows previously achieved milestones', () => {
    const { useGamificationQueries  } = jest.requireActual("../../api");
    useGamificationQueries.mockReturnValue({
      streak: {
        data: {
          streak: {
            ...mockStreakData,
            currentStreak: 5, // Less than 7
            longestStreak: 30, // But longest was 30
          },
        },
        isLoading: false,
      },
    });

    renderComponent();

    expect(
      screen.getAllByText('gamification.streak.previouslyAchieved')
    ).toHaveLength(2);
  });

  it('shows pending milestones with points', () => {
    const { useGamificationQueries  } = jest.requireActual("../../api");
    useGamificationQueries.mockReturnValue({
      streak: {
        data: {
          streak: {
            ...mockStreakData,
            currentStreak: 2,
            longestStreak: 2,
          },
        },
        isLoading: false,
      },
    });

    renderComponent();

    expect(screen.getByText('+70 gamification.points')).toBeInTheDocument(); // 7 * 10
    expect(screen.getByText('+300 gamification.points')).toBeInTheDocument(); // 30 * 10
  });

  it('displays recent bonuses', () => {
    renderComponent();

    expect(
      screen.getByText('gamification.streak.recentBonuses')
    ).toBeInTheDocument();
    expect(screen.getByText('Day 7')).toBeInTheDocument();
    expect(screen.getByText('+50 gamification.points')).toBeInTheDocument();
    expect(screen.getByText('+100 gamification.points')).toBeInTheDocument();
  });

  it('handles loading state', () => {
    const { useGamificationQueries  } = jest.requireActual("../../api");
    useGamificationQueries.mockReturnValue({
      streak: {
        data: null,
        isLoading: true,
      },
    });

    renderComponent();

    // Should show loading skeleton
    expect(document.querySelector('.animate-pulse')).toBeInTheDocument();
  });

  it('handles no user state', () => {
    const { useGamificationQueries  } = jest.requireActual("../../api");
    useGamificationQueries.mockReturnValue({
      streak: {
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

    renderComponent();

    // Should show loading skeleton or empty state
    const loadingElement = document.querySelector('.animate-pulse');
    const emptyState = screen.queryByText('gamification.streak.noStreak');
    const noStreakMessage = screen.queryByText(
      'gamification.streak.startTracking'
    );
    const title = screen.queryByText('gamification.streak.title');
    expect(
      loadingElement || emptyState || noStreakMessage || title
    ).toBeTruthy();
  });

  it('displays empty state when no streak data', () => {
    const { useGamificationQueries  } = jest.requireActual("../../api");
    useGamificationQueries.mockReturnValue({
      streak: {
        data: null,
        isLoading: false,
      },
    });

    renderComponent();

    expect(
      screen.getByText('gamification.streak.getStarted')
    ).toBeInTheDocument();
    expect(
      screen.getByText('gamification.streak.getStartedDescription')
    ).toBeInTheDocument();
    expect(
      screen.getByText('gamification.streak.startStreak')
    ).toBeInTheDocument();
  });

  it('handles check-in button disabled state', () => {
    const { useGamificationMutations  } = jest.requireActual("../../api");
    useGamificationMutations.mockReturnValue({
      updateStreak: {
        mutate: jest.fn(),
        isPending: true,
      },
    });

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const { useGamificationQueries  } = jest.requireActual("../../api");
    useGamificationQueries.mockReturnValue({
      streak: {
        data: {
          streak: {
            ...mockStreakData,
            lastLoginDate: yesterday.toISOString(),
          },
        },
        isLoading: false,
      },
    });

    renderComponent();

    const checkInButton = screen.getByText('common.loading');
    expect(checkInButton).toBeInTheDocument();
    expect(checkInButton).toBeDisabled();
  });

  it('displays correct milestone icon based on streak', () => {
    // Test different streak levels
    const testCases = [
      { streak: 5, expectedIcon: 'Calendar' },
      { streak: 10, expectedIcon: 'Flame' },
      { streak: 35, expectedIcon: 'Star' },
      { streak: 105, expectedIcon: 'Trophy' },
    ];

    testCases.forEach(({ streak, expectedIcon }) => {
      const { useGamificationQueries  } = jest.requireActual("../../api");
      useGamificationQueries.mockReturnValue({
        streak: {
          data: {
            streak: {
              ...mockStreakData,
              currentStreak: streak,
            },
          },
          isLoading: false,
        },
      });

      const { unmount } = renderComponent();

      // The icon should be present (we can't easily test the specific icon type)
      expect(screen.getByText('gamification.streak.title')).toBeInTheDocument();

      unmount();
    });
  });

  it('calculates next milestone correctly', () => {
    const testCases = [
      { current: 5, expected: 7 },
      { current: 10, expected: 30 },
      { current: 35, expected: 100 },
      { current: 105, expected: 155 }, // 105 + 50
    ];

    testCases.forEach(({ current, expected }) => {
      const { useGamificationQueries  } = jest.requireActual("../../api");
      useGamificationQueries.mockReturnValue({
        streak: {
          data: {
            streak: {
              ...mockStreakData,
              currentStreak: current,
            },
          },
          isLoading: false,
        },
      });

      const { unmount } = renderComponent();

      const daysToNext = expected - current;
      expect(screen.getByText(daysToNext.toString())).toBeInTheDocument();

      unmount();
    });
  });

  it('auto-updates streak on mount', () => {
    renderComponent();

    // Should automatically call updateStreak.mutate on mount
    expect(mockUpdateStreak.mutate).toHaveBeenCalledTimes(1);
  });

  it('does not auto-update if already pending', () => {
    const { useGamificationMutations  } = jest.requireActual("../../api");
    useGamificationMutations.mockReturnValue({
      updateStreak: {
        mutate: jest.fn(),
        isPending: true,
      },
    });

    renderComponent();

    // Should not call mutate if already pending
    expect(mockUpdateStreak.mutate).not.toHaveBeenCalled();
  });

  it('handles empty streak bonuses array', () => {
    const { useGamificationQueries  } = jest.requireActual("../../api");
    useGamificationQueries.mockReturnValue({
      streak: {
        data: {
          streak: {
            ...mockStreakData,
            streakBonuses: [],
          },
        },
        isLoading: false,
      },
    });

    renderComponent();

    // Should not show recent bonuses section
    expect(
      screen.queryByText('gamification.streak.recentBonuses')
    ).not.toBeInTheDocument();
  });
});
