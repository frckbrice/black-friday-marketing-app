import { firestoreService } from '@/lib/firebase/client-services';
import type { LotteryGame, LotteryTicket, User, Winner } from '@/types';
import { logger } from '@/lib/utils/logger';

// Enriched winner data for admin display
export interface EnrichedWinner extends Winner {
  user: {
    firstName: string;
    lastName: string;
    email: string;
    avatar?: string;
  };
  game: {
    title: string;
    category: string;
    endDate: number;
  };
  ticket: {
    ticketNumber: string;
    purchaseDate: number;
  };
  drawNumber: number;
}

// TTL Cache with automatic cleanup
interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

class TTLCache<T> {
  private cache = new Map<string, CacheEntry<T>>();
  private defaultTTL: number;

  constructor(defaultTTLMs: number = 300000) {
    // 5 minutes default
    this.defaultTTL = defaultTTLMs;
  }

  set(key: string, value: T, ttl?: number): void {
    this.cache.set(key, {
      data: value,
      timestamp: Date.now(),
      ttl: ttl || this.defaultTTL,
    });
  }

  get(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;

    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      return null;
    }

    return entry.data;
  }

  has(key: string): boolean {
    return this.get(key) !== null;
  }

  delete(key: string): void {
    this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }

  cleanupExpired(): void {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > entry.ttl) {
        this.cache.delete(key);
      }
    }
  }

  size(): number {
    this.cleanupExpired();
    return this.cache.size;
  }

  getStats() {
    this.cleanupExpired();
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
    };
  }
}

// Enhanced caches with TTL and request deduplication
const userCache = new TTLCache<User>(300000); // 5 minutes
const gameCache = new TTLCache<LotteryGame>(600000); // 10 minutes
const ticketCache = new TTLCache<LotteryTicket>(300000); // 5 minutes

// Request deduplication maps
const pendingUserRequests = new Map<string, Promise<User | null>>();
const pendingGameRequests = new Map<string, Promise<LotteryGame | null>>();
const pendingTicketRequests = new Map<string, Promise<LotteryTicket[]>>();

// Input validation
const validateWinner = (winner: Winner): boolean => {
  return !!(winner && winner.id && winner.userId && winner.gameId);
};

// Enhanced data fetching with request deduplication
const fetchUserData = async (userId: string): Promise<User | null> => {
  if (!userId) return null;

  // Check cache first
  const cached = userCache.get(userId);
  if (cached) return cached;

  // Check if request is already pending
  const pendingRequest = pendingUserRequests.get(userId);
  if (pendingRequest) return pendingRequest;

  // Create new request
  const request = (async () => {
    try {
      const user = await firestoreService.getUser(userId);
      if (user) {
        userCache.set(userId, user);
      }
      return user;
    } catch (error) {
      logger.warn(`Failed to fetch user ${userId}:`, error);
      return null;
    } finally {
      pendingUserRequests.delete(userId);
    }
  })();

  pendingUserRequests.set(userId, request);
  return request;
};

const fetchGameData = async (gameId: string): Promise<LotteryGame | null> => {
  if (!gameId) return null;

  // Check cache first
  const cached = gameCache.get(gameId);
  if (cached) return cached;

  // Check if request is already pending
  const pendingRequest = pendingGameRequests.get(gameId);
  if (pendingRequest) return pendingRequest;

  // Create new request
  const request = (async () => {
    try {
      const game = await firestoreService.getGame(gameId);
      if (game) {
        gameCache.set(gameId, game);
      }
      return game;
    } catch (error) {
      logger.warn(`Failed to fetch game ${gameId}:`, error);
      return null;
    } finally {
      pendingGameRequests.delete(gameId);
    }
  })();

  pendingGameRequests.set(gameId, request);
  return request;
};

const fetchTicketData = async (
  userId: string,
  gameId: string
): Promise<LotteryTicket | null> => {
  if (!userId || !gameId) return null;

  const ticketKey = `${userId}-${gameId}`;

  // Check cache first
  const cached = ticketCache.get(ticketKey);
  if (cached) return cached;

  // Check if request is already pending
  const pendingRequest = pendingTicketRequests.get(userId);
  if (pendingRequest) {
    try {
      const tickets = await pendingRequest;
      const winningTicket = tickets.find(
        t => t.gameId === gameId && t.isWinner === true
      );
      if (winningTicket) {
        ticketCache.set(ticketKey, winningTicket);
        return winningTicket;
      }
    } catch (error) {
      logger.warn(
        `Failed to get ticket from pending request for user ${userId}:`,
        error
      );
    }
  }

  // Create new request
  const request = (async () => {
    try {
      const tickets = await firestoreService.getTickets(userId);
      // Cache all tickets for this user
      tickets.forEach(ticket => {
        const key = `${ticket.userId}-${ticket.gameId}`;
        ticketCache.set(key, ticket);
      });
      return tickets;
    } catch (error) {
      logger.warn(`Failed to fetch tickets for user ${userId}:`, error);
      return [];
    } finally {
      pendingTicketRequests.delete(userId);
    }
  })();

  pendingTicketRequests.set(userId, request);

  try {
    const tickets = await request;
    const winningTicket = tickets.find(
      t => t.gameId === gameId && t.isWinner === true
    );
    return winningTicket || null;
  } catch (error) {
    logger.warn(
      `Failed to get ticket for user ${userId}, game ${gameId}:`,
      error
    );
    return null;
  }
};

// Create fallback ticket with proper vendorId from game
const createFallbackTicket = (
  winner: Winner,
  game: LotteryGame | null
): LotteryTicket => ({
  id: `ticket-${winner.id}`,
  gameId: winner.gameId,
  userId: winner.userId,
  vendorId: game?.createdBy || 'system',
  ticketNumber: `TKT-${winner.id.slice(-8)}`,
  purchaseDate: winner.createdAt,
  price: game?.ticketPrice || 0,
  currency: game?.currency || 'XAF',
  status: 'valid' as const,
  isWinner: true,
  createdAt: winner.createdAt,
  updatedAt: winner.updatedAt,
});

// Calculate draw number with better algorithm
const calculateDrawNumber = (
  winner: Winner,
  game: LotteryGame | null
): number => {
  if (game && game.endDate && game.createdAt) {
    const gameDuration = game.endDate - game.createdAt;
    return Math.max(1, Math.floor(gameDuration / (1000 * 60 * 60 * 24)) + 1);
  }

  // Improved hash function for consistent draw numbers
  let hash = 0;
  const str = winner.id + winner.gameId;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return (Math.abs(hash) % 1000) + 1;
};

// Create fallback enriched winner
const createFallbackEnrichedWinner = (winner: Winner): EnrichedWinner => ({
  ...winner,
  user: {
    firstName: 'User',
    lastName: `#${winner.userId.slice(-4)}`,
    email: `user-${winner.userId.slice(-8)}@lottery.app`,
  },
  game: {
    title: `Game #${winner.gameId.slice(-4)}`,
    category: 'General',
    endDate: winner.createdAt,
  },
  ticket: {
    ticketNumber: `TKT-${winner.id.slice(-8)}`,
    purchaseDate: winner.createdAt,
  },
  drawNumber: 1,
});

/**
 * Enriches basic Winner data with user, game, and ticket information
 * Optimized with concurrent fetching, caching, and request deduplication
 */
export const enrichWinnerData = async (
  winner: Winner
): Promise<EnrichedWinner> => {
  // Input validation
  if (!validateWinner(winner)) {
    logger.warn('Invalid winner data provided:', winner);
    return createFallbackEnrichedWinner(winner);
  }

  try {
    // Concurrent data fetching for better performance
    const [userResult, gameResult, ticketResult] = await Promise.allSettled([
      fetchUserData(winner.userId),
      fetchGameData(winner.gameId),
      fetchTicketData(winner.userId, winner.gameId),
    ]);

    // Extract results with proper error handling
    const user = userResult.status === 'fulfilled' ? userResult.value : null;
    const game = gameResult.status === 'fulfilled' ? gameResult.value : null;
    let ticket =
      ticketResult.status === 'fulfilled' ? ticketResult.value : null;

    // Log failed requests for monitoring
    if (userResult.status === 'rejected') {
      logger.warn(
        `User data fetch failed for ${winner.userId}:`,
        userResult.reason
      );
    }
    if (gameResult.status === 'rejected') {
      logger.warn(
        `Game data fetch failed for ${winner.gameId}:`,
        gameResult.reason
      );
    }
    if (ticketResult.status === 'rejected') {
      logger.warn(
        `Ticket data fetch failed for ${winner.userId}-${winner.gameId}:`,
        ticketResult.reason
      );
    }

    // Use fallback ticket if none found
    if (!ticket) {
      ticket = createFallbackTicket(winner, game);
      const ticketKey = `${winner.userId}-${winner.gameId}`;
      ticketCache.set(ticketKey, ticket);
    }

    const drawNumber = calculateDrawNumber(winner, game);

    return {
      ...winner,
      user: {
        firstName: user?.firstName || 'User',
        lastName: user?.lastName || `#${winner.userId.slice(-4)}`,
        email: user?.email || `user-${winner.userId.slice(-8)}@lottery.app`,
        avatar: user?.avatar,
      },
      game: {
        title: game?.title || `Game #${winner.gameId.slice(-4)}`,
        category: game?.category?.name || 'General',
        endDate: game?.endDate || winner.createdAt,
      },
      ticket: {
        ticketNumber: ticket.ticketNumber,
        purchaseDate: ticket.purchaseDate,
      },
      drawNumber,
    };
  } catch (error) {
    logger.error('Error enriching winner data:', error);
    return createFallbackEnrichedWinner(winner);
  }
};

/**
 * Enriches multiple winners data with batch processing and error resilience
 * Optimized for large datasets with configurable batch size
 */
export const enrichWinnersData = async (
  winners: Winner[],
  options: { batchSize?: number } = {}
): Promise<EnrichedWinner[]> => {
  const { batchSize = 10 } = options;

  if (!Array.isArray(winners) || winners.length === 0) {
    return [];
  }

  // Filter out invalid winners
  const validWinners = winners.filter(validateWinner);
  if (validWinners.length !== winners.length) {
    logger.warn(
      `Filtered out ${winners.length - validWinners.length} invalid winners`
    );
  }

  const results: EnrichedWinner[] = [];
  const errors: Error[] = [];

  // Process in batches to avoid overwhelming the system
  for (let i = 0; i < validWinners.length; i += batchSize) {
    const batch = validWinners.slice(i, i + batchSize);

    try {
      const batchResults = await Promise.allSettled(
        batch.map(winner => enrichWinnerData(winner))
      );

      // Collect successful results and log errors
      const successfulResults = batchResults
        .filter(result => result.status === 'fulfilled')
        .map(result => result.value);

      const failedResults = batchResults
        .filter(result => result.status === 'rejected')
        .map(result => result.reason);

      results.push(...successfulResults);
      errors.push(...failedResults);

      // Add a small delay between batches to be nice to the API
      if (i + batchSize < validWinners.length) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    } catch (error) {
      logger.error(
        `Batch processing failed for winners ${i}-${i + batchSize}:`,
        error
      );
      errors.push(error as Error);
    }
  }

  if (errors.length > 0) {
    logger.warn(
      `${errors.length} errors occurred during winner enrichment:`,
      errors
    );
  }

  return results;
};

/**
 * Preload data for better performance
 * Useful for warming up caches before displaying winners
 */
export const preloadWinnerData = async (
  userIds: string[],
  gameIds: string[]
): Promise<void> => {
  try {
    // Preload unique user and game data concurrently
    const uniqueUserIds = [...new Set(userIds)];
    const uniqueGameIds = [...new Set(gameIds)];

    const [userPromises, gamePromises] = await Promise.allSettled([
      Promise.allSettled(uniqueUserIds.map(id => fetchUserData(id))),
      Promise.allSettled(uniqueGameIds.map(id => fetchGameData(id))),
    ]);

    // Log any preload failures for monitoring
    const userFailures =
      userPromises.status === 'fulfilled'
        ? userPromises.value.filter(r => r.status === 'rejected').length
        : 1;
    const gameFailures =
      gamePromises.status === 'fulfilled'
        ? gamePromises.value.filter(r => r.status === 'rejected').length
        : 1;

    if (userFailures > 0 || gameFailures > 0) {
      logger.warn(
        `Preload completed with ${userFailures} user failures and ${gameFailures} game failures`
      );
    }
  } catch (error) {
    logger.error('Error during data preload:', error);
  }
};

/**
 * Enhanced cache management with memory optimization
 */
export const clearWinnerEnrichmentCache = () => {
  userCache.clear();
  gameCache.clear();
  ticketCache.clear();

  // Clear pending requests to prevent memory leaks
  pendingUserRequests.clear();
  pendingGameRequests.clear();
  pendingTicketRequests.clear();
};

/**
 * Clean up expired cache entries (call periodically)
 */
export const cleanupExpiredEntries = () => {
  userCache.cleanupExpired();
  gameCache.cleanupExpired();
  ticketCache.cleanupExpired();
};

/**
 * Get cache statistics for monitoring
 */
export const getCacheStats = () => {
  return {
    users: userCache.getStats(),
    games: gameCache.getStats(),
    tickets: ticketCache.getStats(),
    pendingRequests: {
      users: pendingUserRequests.size,
      games: pendingGameRequests.size,
      tickets: pendingTicketRequests.size,
    },
  };
};

// Automatic cleanup on page unload/hide events
if (typeof window !== 'undefined') {
  const cleanup = () => {
    cleanupExpiredEntries();
    // Don't clear caches on page hide to maintain performance
  };

  window.addEventListener('beforeunload', cleanup);
  window.addEventListener('pagehide', cleanup);
}

// Periodic cleanup every 5 minutes
if (typeof window !== 'undefined') {
  setInterval(cleanupExpiredEntries, 300000); // 5 minutes
}
