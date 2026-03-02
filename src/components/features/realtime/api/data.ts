// Realtime notification configurations and mock data

// Notification type configurations
export const NOTIFICATION_TYPES = {
  GAME_UPDATE: {
    id: 'game-update',
    name: 'Game Update',
    icon: '🎮',
    color: '#3B82F6',
    priority: 'medium',
    category: 'games',
  },
  PAYMENT_SUCCESS: {
    id: 'payment-success',
    name: 'Payment Success',
    icon: '💰',
    color: '#10B981',
    priority: 'high',
    category: 'payment',
  },
  PAYMENT_FAILED: {
    id: 'payment-failed',
    name: 'Payment Failed',
    icon: '❌',
    color: '#EF4444',
    priority: 'high',
    category: 'payment',
  },
  TICKET_PURCHASED: {
    id: 'ticket-purchased',
    name: 'Ticket Purchased',
    icon: '🎫',
    color: '#8B5CF6',
    priority: 'medium',
    category: 'tickets',
  },
  GAME_WON: {
    id: 'game-won',
    name: 'Game Won',
    icon: '🏆',
    color: '#F59E0B',
    priority: 'high',
    category: 'games',
  },
  VENDOR_APPROVED: {
    id: 'vendor-approved',
    name: 'Vendor Approved',
    icon: '✅',
    color: '#10B981',
    priority: 'high',
    category: 'vendor',
  },
  NEW_MESSAGE: {
    id: 'new-message',
    name: 'New Message',
    icon: '💬',
    color: '#6B7280',
    priority: 'low',
    category: 'social',
  },
  SYSTEM_MAINTENANCE: {
    id: 'system-maintenance',
    name: 'System Maintenance',
    icon: '🔧',
    color: '#F97316',
    priority: 'high',
    category: 'system',
  },
} as const;

// Priority configurations
export const NOTIFICATION_PRIORITIES = {
  low: {
    color: '#6B7280',
    weight: 1,
    ttl: 24 * 60 * 60 * 1000, // 24 hours
    sound: false,
    vibration: false,
  },
  medium: {
    color: '#3B82F6',
    weight: 2,
    ttl: 7 * 24 * 60 * 60 * 1000, // 7 days
    sound: true,
    vibration: false,
  },
  high: {
    color: '#EF4444',
    weight: 3,
    ttl: 30 * 24 * 60 * 60 * 1000, // 30 days
    sound: true,
    vibration: true,
  },
} as const;

// Category configurations
export const NOTIFICATION_CATEGORIES = {
  games: {
    name: 'Games',
    icon: '🎮',
    color: '#3B82F6',
    defaultEnabled: true,
  },
  payment: {
    name: 'Payments',
    icon: '💰',
    color: '#10B981',
    defaultEnabled: true,
  },
  tickets: {
    name: 'Tickets',
    icon: '🎫',
    color: '#8B5CF6',
    defaultEnabled: true,
  },
  vendor: {
    name: 'Vendor',
    icon: '🏪',
    color: '#F59E0B',
    defaultEnabled: true,
  },
  social: {
    name: 'Social',
    icon: '👥',
    color: '#6B7280',
    defaultEnabled: false,
  },
  system: {
    name: 'System',
    icon: '⚙️',
    color: '#F97316',
    defaultEnabled: true,
  },
} as const;

// Realtime connection configurations
export const REALTIME_CONFIG = {
  reconnectDelay: 1000, // 1 second
  maxReconnectAttempts: 10,
  heartbeatInterval: 30000, // 30 seconds
  connectionTimeout: 10000, // 10 seconds
  channels: {
    userNotifications: (userId: string) => `user-notifications-${userId}`,
    gameUpdates: (gameId: string) => `game-updates-${gameId}`,
    systemAnnouncements: 'system-announcements',
    vendorUpdates: (vendorId: string) => `vendor-updates-${vendorId}`,
  },
} as const;

// Mock notifications for development
export const MOCK_NOTIFICATIONS = [
  {
    id: 'notif_1',
    userId: 'user_1',
    type: 'payment-success',
    title: 'Payment Successful!',
    message: 'Your payment of 50,000 FCFA has been processed successfully.',
    data: {
      transactionId: 'txn_001',
      amount: 50000,
      currency: 'XAF',
    },
    priority: 'high',
    category: 'payment',
    read: false,
    timestamp: Date.now() - 3600000, // 1 hour ago
  },
  {
    id: 'notif_2',
    userId: 'user_1',
    type: 'ticket-purchased',
    title: 'Ticket Purchased',
    message: 'Your ticket for "Electronics Giveaway" has been purchased.',
    data: {
      gameId: 'game_1',
      ticketId: 'ticket_001',
    },
    priority: 'medium',
    category: 'tickets',
    read: false,
    timestamp: Date.now() - 7200000, // 2 hours ago
  },
  {
    id: 'notif_3',
    userId: 'vendor_1',
    type: 'vendor-approved',
    title: 'Vendor Application Approved!',
    message: 'Congratulations! Your vendor application has been approved.',
    data: {
      applicationId: 'app_001',
    },
    priority: 'high',
    category: 'vendor',
    read: true,
    timestamp: Date.now() - 86400000, // 1 day ago
  },
] as const;

// Game counter configurations
export const GAME_COUNTER_CONFIG = {
  updateInterval: 1000, // 1 second
  batchSize: 10,
  maxParticipants: 10000,
  warningThreshold: 0.8, // 80% full
  criticalThreshold: 0.95, // 95% full
} as const;

// System status configurations
export const SYSTEM_STATUS = {
  ONLINE: {
    status: 'online',
    color: 'green',
    icon: '🟢',
    message: 'All systems operational',
  },
  MAINTENANCE: {
    status: 'maintenance',
    color: 'orange',
    icon: '🟡',
    message: 'System under maintenance',
  },
  OFFLINE: {
    status: 'offline',
    color: 'red',
    icon: '🔴',
    message: 'System temporarily unavailable',
  },
} as const;

// Utility functions
export const getNotificationTypeInfo = (typeId: string) => {
  return NOTIFICATION_TYPES[typeId as keyof typeof NOTIFICATION_TYPES] || null;
};

export const getNotificationPriorityInfo = (priority: string) => {
  return (
    NOTIFICATION_PRIORITIES[priority as keyof typeof NOTIFICATION_PRIORITIES] ||
    NOTIFICATION_PRIORITIES.medium
  );
};

export const getNotificationCategoryInfo = (category: string) => {
  return (
    NOTIFICATION_CATEGORIES[category as keyof typeof NOTIFICATION_CATEGORIES] ||
    NOTIFICATION_CATEGORIES.games
  );
};

export const shouldNotificationExpire = (
  timestamp: number,
  priority: string
): boolean => {
  const priorityInfo = getNotificationPriorityInfo(priority);
  return Date.now() - timestamp > priorityInfo.ttl;
};

export const sortNotificationsByPriority = (notifications: any[]): any[] => {
  return notifications.sort((a, b) => {
    const priorityA = getNotificationPriorityInfo(a.priority);
    const priorityB = getNotificationPriorityInfo(b.priority);

    // First sort by priority weight (descending)
    if (priorityA.weight !== priorityB.weight) {
      return priorityB.weight - priorityA.weight;
    }

    // Then sort by timestamp (newest first)
    return b.timestamp - a.timestamp;
  });
};

export const filterNotificationsByCategory = (
  notifications: any[],
  categories: string[]
): any[] => {
  if (categories.length === 0) return notifications;
  return notifications.filter(notification =>
    categories.includes(notification.category)
  );
};

export const getUnreadNotificationsCount = (notifications: any[]): number => {
  return notifications.filter(notification => !notification.read).length;
};
