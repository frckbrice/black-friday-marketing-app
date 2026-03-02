import { LotteryGame, LotteryTicket } from '@/types';

// Import centralized utilities

// Enhanced ticket type with game info
export interface EnhancedTicket extends LotteryTicket {
  game?: LotteryGame;
  formattedPrice?: string;
  formattedPurchaseDate?: string;
  statusColor?: string;
}

/**
 * Format a timestamp to a detailed date string with year, month, and day
 */
export const formatDetailedDate = (timestamp: number): string => {
  return new Date(timestamp).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

/**
 * Get initials from first and last name
 */
export const getInitials = (firstName: string, lastName: string): string => {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
};

/**
 * Get status color variant for ticket status
 */
export const getStatusColor = (
  status: string
): 'default' | 'secondary' | 'destructive' | 'outline' => {
  switch (status) {
    case 'valid':
      return 'default';
    case 'used':
      return 'secondary';
    case 'expired':
      return 'destructive';
    case 'cancelled':
      return 'outline';
    default:
      return 'default';
  }
};

/**
 * Calculate the most played category from tickets
 */
export const getMostPlayedCategory = (tickets: EnhancedTicket[]): string => {
  const categoryCounts: Record<string, number> = {};
  tickets.forEach(ticket => {
    if (ticket.game?.category?.name) {
      categoryCounts[ticket.game.category.name] =
        (categoryCounts[ticket.game.category.name] || 0) + 1;
    }
  });

  const entries = Object.entries(categoryCounts);
  if (entries.length === 0) return 'N/A';

  const mostPlayed = entries.reduce((a, b) => (a[1] > b[1] ? a : b));
  return mostPlayed[0] || 'N/A';
};

/**
 * Calculate current playing streak from tickets
 */
export const getCurrentStreak = (tickets: LotteryTicket[]): number => {
  const sortedTickets = [...tickets].sort(
    (a, b) => b.purchaseDate - a.purchaseDate
  );
  let streak = 0;
  let currentDate = new Date();

  for (const ticket of sortedTickets) {
    const ticketDate = new Date(ticket.purchaseDate);
    const daysDiff = Math.floor(
      (currentDate.getTime() - ticketDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (daysDiff === streak) {
      streak++;
    } else {
      break;
    }
  }

  return streak;
};

/**
 * Calculate the best month for winnings from winning tickets
 */
export const getBestMonth = (winningTickets: LotteryTicket[]): string => {
  const monthlyWinnings: Record<string, number> = {};

  winningTickets.forEach(ticket => {
    if (ticket.prizeAmount) {
      const month = new Date(ticket.purchaseDate).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      });
      monthlyWinnings[month] =
        (monthlyWinnings[month] || 0) + ticket.prizeAmount;
    }
  });

  const entries = Object.entries(monthlyWinnings);
  if (entries.length === 0) return 'N/A';

  const bestMonth = entries.reduce((a, b) => (a[1] > b[1] ? a : b));
  return bestMonth[0] || 'N/A';
};

/**
 * Calculate statistics from tickets
 */
export const calculateTicketStatistics = (tickets: LotteryTicket[]) => {
  const totalTickets = tickets.length;
  const totalSpent = tickets.reduce((sum, ticket) => sum + ticket.price, 0);
  const winningTickets = tickets.filter(ticket => ticket.isWinner);
  const totalWinnings = winningTickets.reduce(
    (sum, ticket) => sum + (ticket.prizeAmount || 0),
    0
  );

  return {
    totalTickets,
    totalSpent,
    winningTickets: winningTickets.length,
    totalWinnings,
    winRate:
      totalTickets > 0 ? (winningTickets.length / totalTickets) * 100 : 0,
    averageTicketPrice: totalTickets > 0 ? totalSpent / totalTickets : 0,
  };
};

/**
 * Get status icon for vendor application status
 */
export const getStatusIcon = (status: string) => {
  switch (status) {
    case 'PENDING':
      return '⏳';
    case 'APPROVED':
      return '✅';
    case 'REJECTED':
      return '❌';
    case 'UNDER_REVIEW':
      return '🔍';
    default:
      return '❓';
  }
};

/**
 * Get status badge variant for vendor application status
 */
export const getStatusBadge = (
  status: string
): 'default' | 'secondary' | 'destructive' | 'outline' => {
  switch (status) {
    case 'PENDING':
      return 'secondary';
    case 'APPROVED':
      return 'default';
    case 'REJECTED':
      return 'destructive';
    case 'UNDER_REVIEW':
      return 'outline';
    default:
      return 'outline';
  }
};

/**
 * Generate a random ID for temporary use
 */
export const generateTempId = (): string => {
  return `temp_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
};
