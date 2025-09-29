import { renderWithProviders } from '@/test-utils/test-providers';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LiveNotifications } from '../live-notifications';

// Mock the realtime service
jest.mock('@/lib/services/realtimeService', () => ({
  realtimeService: {
    subscribeToUserNotifications: jest.fn(),
  },
}));

// Mock the realtime API mutations
jest.mock('../../api/mutations', () => ({
  useMarkNotificationAsRead: jest.fn(),
  useMarkAllNotificationsAsRead: jest.fn(),
}));

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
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

describe('LiveNotifications', () => {
  const mockUnsubscribe = jest.fn();
  const mockMarkAsRead = {
    mutateAsync: jest.fn(),
    isPending: false,
  };
  const mockMarkAllAsRead = {
    mutateAsync: jest.fn(),
    isPending: false,
  };

  const mockNotifications = [
    {
      id: 'notif-1',
      userId: 'test-user-1',
      type: 'GAME_WON',
      title: 'Congratulations!',
      message: 'You won the Tech Lottery!',
      priority: 'HIGH',
      read: false,
      createdAt: new Date().toISOString(),
      data: {
        gameId: 'game-1',
        prize: 'iPhone 15 Pro',
      },
    },
    {
      id: 'notif-2',
      userId: 'test-user-1',
      type: 'GAME_UPDATE',
      title: 'Game Update',
      message: 'New numbers drawn for Tech Lottery',
      priority: 'MEDIUM',
      read: true,
      createdAt: new Date(Date.now() - 3600000).toISOString(),
      data: {
        gameId: 'game-1',
        numbers: [1, 5, 10, 15, 20, 25],
      },
    },
    {
      id: 'notif-3',
      userId: 'test-user-1',
      type: 'SYSTEM',
      title: 'System Maintenance',
      message: 'Scheduled maintenance tonight',
      priority: 'LOW',
      read: false,
      createdAt: new Date(Date.now() - 7200000).toISOString(),
      data: {},
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();

    const {
      useMarkNotificationAsRead,
      useMarkAllNotificationsAsRead,
    } = await import('../../api/mutations');
    useMarkNotificationAsRead.mockReturnValue(mockMarkAsRead);
    useMarkAllNotificationsAsRead.mockReturnValue(mockMarkAllAsRead);

    const { realtimeService  } = await import("@/lib/services/realtimeService");
    realtimeService.subscribeToUserNotifications.mockReturnValue(
      mockUnsubscribe
    );
  });

  it('renders live notifications component', () => {
    renderWithProviders(<LiveNotifications />);

    expect(screen.getByText('notifications.title')).toBeInTheDocument();
  });

  it('displays notification bell icon', () => {
    renderWithProviders(<LiveNotifications />);

    const bellIcon = screen.getByRole('button', { name: /notifications/i });
    expect(bellIcon).toBeInTheDocument();
  });

  it('subscribes to user notifications on mount', () => {
    renderWithProviders(<LiveNotifications />);

    const { realtimeService  } = await import("@/lib/services/realtimeService");
    expect(realtimeService.subscribeToUserNotifications).toHaveBeenCalledWith(
      'test-user-1',
      expect.any(Function)
    );
  });

  it('unsubscribes from notifications on unmount', () => {
    const { unmount } = renderWithProviders(<LiveNotifications />);

    unmount();

    expect(mockUnsubscribe).toHaveBeenCalled();
  });

  it('displays unread count badge', () => {
    // Mock notifications with unread count
    const { realtimeService  } = await import("@/lib/services/realtimeService");
    realtimeService.subscribeToUserNotifications.mockImplementation(
      (userId, callback) => {
        // Simulate receiving notifications
        setTimeout(() => callback(mockNotifications), 0);
        return mockUnsubscribe;
      }
    );

    renderWithProviders(<LiveNotifications />);

    // Should show unread count (2 unread notifications)
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('handles notification bell click', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LiveNotifications />);

    const bellButton = screen.getByRole('button', { name: /notifications/i });
    await user.click(bellButton);

    expect(screen.getByText('notifications.recent')).toBeInTheDocument();
  });

  it('displays notifications when opened', () => {
    // Mock notifications
    const { realtimeService  } = await import("@/lib/services/realtimeService");
    realtimeService.subscribeToUserNotifications.mockImplementation(
      (userId, callback) => {
        setTimeout(() => callback(mockNotifications), 0);
        return mockUnsubscribe;
      }
    );

    renderWithProviders(<LiveNotifications />);

    // Open notifications
    const bellButton = screen.getByRole('button', { name: /notifications/i });
    bellButton.click();

    expect(screen.getByText('Congratulations!')).toBeInTheDocument();
    expect(screen.getByText('You won the Tech Lottery!')).toBeInTheDocument();
    expect(screen.getByText('Game Update')).toBeInTheDocument();
    expect(screen.getByText('System Maintenance')).toBeInTheDocument();
  });

  it('handles mark as read button click', async () => {
    const user = userEvent.setup();
    const { realtimeService  } = await import("@/lib/services/realtimeService");
    realtimeService.subscribeToUserNotifications.mockImplementation(
      (userId, callback) => {
        setTimeout(() => callback(mockNotifications), 0);
        return mockUnsubscribe;
      }
    );

    renderWithProviders(<LiveNotifications />);

    // Open notifications
    const bellButton = screen.getByRole('button', { name: /notifications/i });
    await user.click(bellButton);

    // Click mark as read button for first notification
    const markAsReadButtons = screen.getAllByRole('button', {
      name: /mark as read/i,
    });
    await user.click(markAsReadButtons[0]);

    expect(mockMarkAsRead.mutateAsync).toHaveBeenCalledWith('notif-1');
  });

  it('handles mark all as read button click', async () => {
    const user = userEvent.setup();
    const { realtimeService  } = await import("@/lib/services/realtimeService");
    realtimeService.subscribeToUserNotifications.mockImplementation(
      (userId, callback) => {
        setTimeout(() => callback(mockNotifications), 0);
        return mockUnsubscribe;
      }
    );

    renderWithProviders(<LiveNotifications />);

    // Open notifications
    const bellButton = screen.getByRole('button', { name: /notifications/i });
    await user.click(bellButton);

    // Click mark all as read button
    const markAllButton = screen.getByText('notifications.markAllRead');
    await user.click(markAllButton);

    expect(mockMarkAllAsRead.mutateAsync).toHaveBeenCalled();
  });

  it('displays notification timestamps', () => {
    const { realtimeService  } = await import("@/lib/services/realtimeService");
    realtimeService.subscribeToUserNotifications.mockImplementation(
      (userId, callback) => {
        setTimeout(() => callback(mockNotifications), 0);
        return mockUnsubscribe;
      }
    );

    renderWithProviders(<LiveNotifications />);

    // Open notifications
    const bellButton = screen.getByRole('button', { name: /notifications/i });
    bellButton.click();

    // Should display formatted timestamps
    expect(
      screen.getByText(/just now|minutes ago|hours ago/)
    ).toBeInTheDocument();
  });

  it('displays notification priorities', () => {
    const { realtimeService  } = await import("@/lib/services/realtimeService");
    realtimeService.subscribeToUserNotifications.mockImplementation(
      (userId, callback) => {
        setTimeout(() => callback(mockNotifications), 0);
        return mockUnsubscribe;
      }
    );

    renderWithProviders(<LiveNotifications />);

    // Open notifications
    const bellButton = screen.getByRole('button', { name: /notifications/i });
    bellButton.click();

    // Should display priority indicators
    expect(screen.getByText('notifications.priority.high')).toBeInTheDocument();
    expect(
      screen.getByText('notifications.priority.medium')
    ).toBeInTheDocument();
    expect(screen.getByText('notifications.priority.low')).toBeInTheDocument();
  });

  it('displays notification icons based on type', () => {
    const { realtimeService  } = await import("@/lib/services/realtimeService");
    realtimeService.subscribeToUserNotifications.mockImplementation(
      (userId, callback) => {
        setTimeout(() => callback(mockNotifications), 0);
        return mockUnsubscribe;
      }
    );

    renderWithProviders(<LiveNotifications />);

    // Open notifications
    const bellButton = screen.getByRole('button', { name: /notifications/i });
    bellButton.click();

    // Should display appropriate icons
    const trophyIcons = screen.getAllByRole('img');
    expect(trophyIcons.length).toBeGreaterThan(0);
  });

  it('handles close notifications', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LiveNotifications />);

    // Open notifications
    const bellButton = screen.getByRole('button', { name: /notifications/i });
    await user.click(bellButton);

    // Close notifications
    const closeButton = screen.getByRole('button', { name: /close/i });
    await user.click(closeButton);

    expect(screen.queryByText('notifications.recent')).not.toBeInTheDocument();
  });

  it('displays empty state when no notifications', () => {
    const { realtimeService  } = await import("@/lib/services/realtimeService");
    realtimeService.subscribeToUserNotifications.mockImplementation(
      (userId, callback) => {
        setTimeout(() => callback([]), 0);
        return mockUnsubscribe;
      }
    );

    renderWithProviders(<LiveNotifications />);

    // Open notifications
    const bellButton = screen.getByRole('button', { name: /notifications/i });
    bellButton.click();

    expect(screen.getByText('notifications.empty')).toBeInTheDocument();
    expect(
      screen.getByText('notifications.emptyDescription')
    ).toBeInTheDocument();
  });

  it('handles notification click', async () => {
    const user = userEvent.setup();
    const { realtimeService  } = await import("@/lib/services/realtimeService");
    realtimeService.subscribeToUserNotifications.mockImplementation(
      (userId, callback) => {
        setTimeout(() => callback(mockNotifications), 0);
        return mockUnsubscribe;
      }
    );

    renderWithProviders(<LiveNotifications />);

    // Open notifications
    const bellButton = screen.getByRole('button', { name: /notifications/i });
    await user.click(bellButton);

    // Click on a notification
    const notification = screen.getByText('Congratulations!');
    await user.click(notification);

    // Should mark as read
    expect(mockMarkAsRead.mutateAsync).toHaveBeenCalledWith('notif-1');
  });

  it('handles loading state during mark as read', async () => {
    const user = userEvent.setup();
    const { useMarkNotificationAsRead  } = await import("../../api/mutations");
    useMarkNotificationAsRead.mockReturnValue({
      mutateAsync: jest.fn(),
      isPending: true,
    });

    const { realtimeService  } = await import("@/lib/services/realtimeService");
    realtimeService.subscribeToUserNotifications.mockImplementation(
      (userId, callback) => {
        setTimeout(() => callback(mockNotifications), 0);
        return mockUnsubscribe;
      }
    );

    renderWithProviders(<LiveNotifications />);

    // Open notifications
    const bellButton = screen.getByRole('button', { name: /notifications/i });
    await user.click(bellButton);

    // Click mark as read button
    const markAsReadButtons = screen.getAllByRole('button', {
      name: /mark as read/i,
    });
    await user.click(markAsReadButtons[0]);

    expect(screen.getByText('notifications.marking')).toBeInTheDocument();
  });

  it('handles loading state during mark all as read', async () => {
    const user = userEvent.setup();
    const { useMarkAllNotificationsAsRead  } = await import("../../api/mutations");
    useMarkAllNotificationsAsRead.mockReturnValue({
      mutateAsync: jest.fn(),
      isPending: true,
    });

    const { realtimeService  } = await import("@/lib/services/realtimeService");
    realtimeService.subscribeToUserNotifications.mockImplementation(
      (userId, callback) => {
        setTimeout(() => callback(mockNotifications), 0);
        return mockUnsubscribe;
      }
    );

    renderWithProviders(<LiveNotifications />);

    // Open notifications
    const bellButton = screen.getByRole('button', { name: /notifications/i });
    await user.click(bellButton);

    // Click mark all as read button
    const markAllButton = screen.getByText('notifications.markAllRead');
    await user.click(markAllButton);

    expect(screen.getByText('notifications.markingAll')).toBeInTheDocument();
  });

  it('handles no user state', () => {
    const { useAuth  } = await import("@/lib/contexts/AuthContext");
    useAuth.mockReturnValue({
      user: null,
      loading: false,
    });

    renderWithProviders(<LiveNotifications />);

    // Should not subscribe to notifications
    const { realtimeService  } = await import("@/lib/services/realtimeService");
    expect(realtimeService.subscribeToUserNotifications).not.toHaveBeenCalled();
  });

  it('handles user loading state', () => {
    const { useAuth  } = await import("@/lib/contexts/AuthContext");
    useAuth.mockReturnValue({
      user: null,
      loading: true,
    });

    renderWithProviders(<LiveNotifications />);

    // Should not subscribe to notifications
    const { realtimeService  } = await import("@/lib/services/realtimeService");
    expect(realtimeService.subscribeToUserNotifications).not.toHaveBeenCalled();
  });

  it('applies custom max height', () => {
    renderWithProviders(<LiveNotifications maxHeight='max-h-64' />);

    // Should apply custom max height
    const notificationsContainer = screen
      .getByText('notifications.title')
      .closest('div');
    expect(notificationsContainer).toHaveClass('max-h-64');
  });

  it('applies default max height', () => {
    renderWithProviders(<LiveNotifications />);

    // Should apply default max height
    const notificationsContainer = screen
      .getByText('notifications.title')
      .closest('div');
    expect(notificationsContainer).toHaveClass('max-h-96');
  });

  it('displays notification data when available', () => {
    const { realtimeService  } = await import("@/lib/services/realtimeService");
    realtimeService.subscribeToUserNotifications.mockImplementation(
      (userId, callback) => {
        setTimeout(() => callback(mockNotifications), 0);
        return mockUnsubscribe;
      }
    );

    renderWithProviders(<LiveNotifications />);

    // Open notifications
    const bellButton = screen.getByRole('button', { name: /notifications/i });
    bellButton.click();

    // Should display additional data
    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
    expect(screen.getByText('1, 5, 10, 15, 20, 25')).toBeInTheDocument();
  });

  it('handles keyboard navigation', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LiveNotifications />);

    const bellButton = screen.getByRole('button', { name: /notifications/i });
    bellButton.focus();
    await user.keyboard('{Enter}');

    expect(screen.getByText('notifications.recent')).toBeInTheDocument();
  });

  it('handles escape key to close', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LiveNotifications />);

    // Open notifications
    const bellButton = screen.getByRole('button', { name: /notifications/i });
    await user.click(bellButton);

    // Press escape
    await user.keyboard('{Escape}');

    expect(screen.queryByText('notifications.recent')).not.toBeInTheDocument();
  });

  it('updates unread count when notifications change', () => {
    const { realtimeService  } = await import("@/lib/services/realtimeService");
    let notificationCallback: (notifications: unknown[]) => void;

    realtimeService.subscribeToUserNotifications.mockImplementation(
      (userId, callback) => {
        notificationCallback = callback;
        return mockUnsubscribe;
      }
    );

    renderWithProviders(<LiveNotifications />);

    // Initially no unread count
    expect(screen.queryByText('0')).not.toBeInTheDocument();

    // Simulate receiving notifications
    notificationCallback(mockNotifications);

    // Should show unread count
    expect(screen.getByText('2')).toBeInTheDocument();
  });
});
