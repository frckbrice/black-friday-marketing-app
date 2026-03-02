import { db, isFirebaseConfigured } from '@/lib/firebase/config';
import { apiLogger, logger } from '@/lib/utils/logger';
import { GameCategory, LotteryGame } from '@/types';
import { useQuery } from '@tanstack/react-query';
import {
  collection,
  limit as firestoreLimit,
  getDocs,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import {
  CATEGORIES_CACHE_TIME,
  GAMES_CACHE_TIME,
  getCategoriesWithCounts,
  getMockFeaturedGames,
  QUERY_KEYS,
} from './data';
import { GamesQueryParams, GamesResponse, GameStats } from './types';

// Enhanced caching layer for games and categories
// Note: React Query persistence plugin handles cross-session persistence via localStorage
// Memory cache is used for same-session performance optimization
const CACHE_DURATION = 2 * 60 * 1000; // 2 minutes for faster refresh
const CATEGORIES_CACHE_DURATION = 5 * 60 * 1000; // 5 minutes for categories

// Memory cache for immediate access
const gamesMemoryCache = new Map<
  string,
  { data: LotteryGame[]; timestamp: number }
>();

const categoriesMemoryCache = new Map<
  string,
  { data: GameCategory[]; timestamp: number }
>();

// Category counts cache to avoid recalculating
const categoryCountsCache = new Map<
  string,
  { counts: Record<string, number>; timestamp: number }
>();

// Utility to get cached data (memory cache only - React Query handles localStorage persistence)
const getCachedGames = (cacheKey: string): LotteryGame[] | null => {
  // Check memory cache first (same session only)
  const memoryData = gamesMemoryCache.get(cacheKey);
  if (memoryData && Date.now() - memoryData.timestamp < CACHE_DURATION) {
    logger.api('📦 Using memory cache for games');
    return memoryData.data;
  }

  return null;
};

// Utility to set cached data (memory cache only - React Query handles localStorage persistence)
const setCachedGames = (cacheKey: string, data: LotteryGame[]): void => {
  const cacheData = { data, timestamp: Date.now() };

  // Update memory cache (same session only)
  gamesMemoryCache.set(cacheKey, cacheData);

  // Note: React Query persistence plugin handles localStorage automatically
};

// Category cache utilities for better performance (memory cache only - React Query handles localStorage persistence)
const getCachedCategories = (cacheKey: string): GameCategory[] | null => {
  // Check memory cache first (same session only)
  const memoryData = categoriesMemoryCache.get(cacheKey);
  if (
    memoryData &&
    Date.now() - memoryData.timestamp < CATEGORIES_CACHE_DURATION
  ) {
    logger.api('📦 Using memory cache for categories');
    return memoryData.data;
  }

  return null;
};

const setCachedCategories = (cacheKey: string, data: GameCategory[]): void => {
  const cacheData = { data, timestamp: Date.now() };

  // Update memory cache (same session only)
  categoriesMemoryCache.set(cacheKey, cacheData);

  // Note: React Query persistence plugin handles localStorage automatically
};

// Category counts cache utilities
const getCachedCategoryCounts = (
  cacheKey: string
): Record<string, number> | null => {
  const cached = categoryCountsCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    logger.api('📦 Using cached category counts');
    return cached.counts;
  }
  return null;
};

const setCachedCategoryCounts = (
  cacheKey: string,
  counts: Record<string, number>
): void => {
  categoryCountsCache.set(cacheKey, { counts, timestamp: Date.now() });
};

// Background fetch function for optimistic loading
const fetchFreshGamesData = async (
  params: GamesQueryParams,
  cacheKey: string
): Promise<LotteryGame[]> => {
  try {
    // Check if db is initialized
    if (!db) {
      throw new Error('Firestore not initialized');
    }

    // Direct Firebase query - optimized for speed
    let queryConstraints = [
      where('status', 'in', ['ACTIVE', 'DRAFT']),
      orderBy('createdAt', 'desc'),
    ];

    // Add category filter if specified
    if (params.category && params.category !== 'all') {
      queryConstraints.push(where('categoryId', '==', params.category));
    }

    // Add featured filter if specified
    if (params.featured) {
      queryConstraints.push(where('isFeatured', '==', true));
    }

    const limit = params.limit || 12;
    const page = params.page || 1;
    const offset = (page - 1) * limit;

    // Fetch games directly from Firebase
    const gamesQuery = query(
      collection(db, 'games'),
      ...queryConstraints,
      firestoreLimit(offset + limit)
    );

    const gamesSnapshot = await getDocs(gamesQuery);
    let fetchedGames = gamesSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    })) as LotteryGame[];

    // Apply client-side search filtering if needed
    if (params.search && params.search.trim()) {
      const searchTerm = params.search.toLowerCase();
      fetchedGames = fetchedGames.filter(
        game =>
          game.title.toLowerCase().includes(searchTerm) ||
          game.description.toLowerCase().includes(searchTerm) ||
          (game.product?.name &&
            game.product.name.toLowerCase().includes(searchTerm))
      );
    }

    // Apply pagination
    const paginatedGames = fetchedGames.slice(offset, offset + limit);

    // Update cache with fresh data
    setCachedGames(cacheKey, paginatedGames);
    logger.api('🔄 Background refresh completed, cache updated');

    return paginatedGames;
  } catch (error: any) {
    // Don't throw Firestore auth errors - they'll be retried unnecessarily
    if (
      error?.code === 'permission-denied' ||
      error?.code === 'unauthenticated' ||
      error?.message?.includes('400')
    ) {
      apiLogger.warn('Firestore auth error (non-critical):', error.code);
      // Return empty array instead of throwing
      return [];
    }
    apiLogger.warn('Background refresh failed:', error);
    throw error;
  }
};

// Games Query Hook with Optimistic Loading and Direct Firebase
export const useGames = (params: GamesQueryParams = {}) => {
  const cacheKey = JSON.stringify(params);

  return useQuery({
    queryKey: QUERY_KEYS.gamesWithParams(params),
    queryFn: async (): Promise<GamesResponse> => {
      if (!isFirebaseConfigured || !db) {
        logger.api('⚠️ Firebase not configured, returning empty games');
        return {
          data: [],
          total: 0,
          page: params.page || 1,
          limit: params.limit || 12,
          hasMore: false,
          categoryCounts: {},
        };
      }
      logger.api('🔄 Fetching fresh games data from Firebase');

      // Direct Firebase fetch - optimized for speed
      return await fetchFreshGamesData(params, cacheKey)
        .then(async () => {
          // Return freshly cached data
          const freshData = getCachedGames(cacheKey) || [];

          return {
            data: freshData,
            total: freshData.length,
            page: params.page || 1,
            limit: params.limit || 12,
            hasMore: false,
            categoryCounts: {},
          };
        })
        .catch(async () => {
          // Fallback to simplified direct query if background fetch fails
          const page = params.page || 1;
          const limit = params.limit || 12;
          const offset = (page - 1) * limit;

          let queryConstraints = [
            where('status', 'in', ['ACTIVE', 'DRAFT']),
            orderBy('createdAt', 'desc'),
          ];

          if (params.category && params.category !== 'all') {
            queryConstraints.push(where('categoryId', '==', params.category));
          }

          const gamesQuery = query(
            collection(db, 'games'),
            ...queryConstraints,
            firestoreLimit(offset + limit)
          );

          const gamesSnapshot = await getDocs(gamesQuery);
          let allGames = gamesSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
          })) as LotteryGame[];

          // Apply search filter if needed
          if (params.search && params.search.trim()) {
            const searchTerm = params.search.toLowerCase();
            allGames = allGames.filter(
              game =>
                game.title.toLowerCase().includes(searchTerm) ||
                game.description.toLowerCase().includes(searchTerm) ||
                (game.product?.name &&
                  game.product.name.toLowerCase().includes(searchTerm))
            );
          }

          // Cache for next time
          setCachedGames(cacheKey, allGames);

          return {
            data: allGames,
            total: allGames.length,
            page: page,
            limit: limit,
            hasMore: false,
            categoryCounts: {},
          };
        })
        .catch(error => {
          apiLogger.error('❌ Games query error:', error);

          // Try cache as fallback
          const fallbackCache = getCachedGames(cacheKey);
          if (fallbackCache) {
            logger.api('🔄 Using cache as fallback for games');
            return {
              data: fallbackCache,
              total: fallbackCache.length,
              page: params.page || 1,
              limit: params.limit || 12,
              hasMore: fallbackCache.length === (params.limit || 12),
              categoryCounts: {},
            };
          }

          // Return empty state when all fails
          logger.api('❌ All fallbacks failed, returning empty games array');
          return {
            data: [],
            total: 0,
            page: params.page || 1,
            limit: params.limit || 12,
            hasMore: false,
            categoryCounts: {},
          };
        });
    },
    staleTime: 2 * 60 * 1000, // 2 minutes - data stays fresh
    gcTime: 10 * 60 * 1000, // 10 minutes - keep in memory longer
    refetchOnWindowFocus: false,
    retry: (failureCount, error: any) => {
      // Don't retry on Firestore auth/permission errors
      if (
        error?.code === 'permission-denied' ||
        error?.code === 'unauthenticated' ||
        error?.message?.includes('400')
      ) {
        return false;
      }
      return failureCount < 1;
    },
    retryDelay: 500,
    // ⭐ INSTANT LOADING: Show cached data immediately (no loader!)
    placeholderData: previousData => {
      // First check if we have previous query data
      if (previousData) {
        logger.api('⚡ INSTANT: Using previous query data');
        return previousData;
      }

      // If no previous data, check cache for first-time loads
      const cachedData = getCachedGames(cacheKey);
      if (cachedData && cachedData.length > 0) {
        logger.api('⚡ INSTANT: Using cached data (no loader on first visit)');
        return {
          data: cachedData,
          total: cachedData.length,
          page: params.page || 1,
          limit: params.limit || 12,
          hasMore: cachedData.length === (params.limit || 12),
          categoryCounts: {},
        };
      }

      return undefined;
    },
    // Only refetch if data is stale
    refetchOnMount: 'always',
  });
};

// Enhanced Categories Query Hook with Performance Optimizations
export const useCategories = () => {
  const cacheKey = 'categories-cache';

  return useQuery({
    queryKey: QUERY_KEYS.categories,
    queryFn: async (): Promise<GameCategory[]> => {
      if (!isFirebaseConfigured || !db) {
        logger.api('⚠️ Firebase not configured, returning empty categories');
        return [];
      }
      try {
        logger.api('🔄 Fetching fresh categories from Firebase');

        // Fetch real admin-created categories from Firebase
        let adminCategories: GameCategory[] = [];

        try {
          // Optimized query with better error handling
          const categoriesQuery = query(
            collection(db, 'categories'),
            where('isActive', '==', true),
            orderBy('sortOrder', 'asc')
          );

          const categoriesSnapshot = await getDocs(categoriesQuery);
          adminCategories = categoriesSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
          })) as GameCategory[];

          logger.api(
            '📥 Fetched admin categories from Firebase:',
            adminCategories.length
          );
          // Cache the results for better performance
          if (adminCategories.length > 0) {
            setCachedCategories(cacheKey, adminCategories);
          }

          // Fallback: try fetching all categories if no active ones found
          if (adminCategories.length === 0) {
            logger.api(
              '🔄 No active categories found, trying all categories...'
            );
            const allCategoriesQuery = query(collection(db, 'categories'));
            const allCategoriesSnapshot = await getDocs(allCategoriesQuery);
            const allCategories = allCategoriesSnapshot.docs.map(doc => ({
              id: doc.id,
              ...doc.data(),
            })) as GameCategory[];

            // Filter client-side for active categories
            adminCategories = allCategories.filter(
              cat => cat.isActive === true
            );
            logger.api(
              '🔄 Filtered active categories:',
              adminCategories.length,
              'from total:',
              allCategories.length
            );
            // Cache filtered results
            if (adminCategories.length > 0) {
              setCachedCategories(cacheKey, adminCategories);
            }
          }
        } catch (firebaseError) {
          apiLogger.warn(
            '⚠️ Firebase categories query failed, using cached/mock data:',
            firebaseError
          );
        }

        // Return admin categories if they exist
        if (adminCategories.length > 0) {
          logger.api('🎯 Using admin categories:', adminCategories.length);
          return adminCategories;
        } else {
          // In production, return empty array when no admin categories exist
          logger.api('📭 No admin categories found, returning empty array');
          return [];
        }
      } catch (error) {
        apiLogger.error('❌ Categories query error:', error);

        // Try to use cached data as fallback
        const cacheKey = 'categories-cache';
        const fallbackCache = getCachedCategories(cacheKey);
        if (fallbackCache) {
          logger.api('🔄 Using cached categories as fallback');
          return fallbackCache;
        }

        // In production, return empty array when all fallbacks fail
        logger.api('📭 All fallbacks failed, returning empty categories array');
        return [];
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes - categories don't change often
    gcTime: 10 * 60 * 1000, // 10 minutes garbage collection
    refetchOnWindowFocus: false, // Don't refetch on focus for better performance
    refetchOnMount: false, // Don't refetch on mount if data exists
    retry: (failureCount, error: any) => {
      // Don't retry on Firestore auth/permission errors
      if (
        error?.code === 'permission-denied' ||
        error?.code === 'unauthenticated' ||
        error?.message?.includes('400')
      ) {
        return false;
      }
      return failureCount < 2;
    },
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 5000), // Exponential backoff
    // ⭐ INSTANT LOADING: Show cached categories immediately (no loader!)
    placeholderData: previousData => {
      // First check if we have previous query data
      if (previousData) {
        logger.api('⚡ INSTANT: Using previous categories data');
        return previousData;
      }

      // If no previous data, check cache for first-time loads
      const cachedData = getCachedCategories(cacheKey);
      if (cachedData && cachedData.length > 0) {
        logger.api(
          '⚡ INSTANT: Using cached categories (no loader on first visit)'
        );
        return cachedData;
      }

      return undefined;
    },
  });
};

// Categories Query Hook
export const useGameCategories = () => {
  return useCategories();
};

// Featured Games Query Hook
export const useFeaturedGames = () => {
  return useQuery({
    queryKey: QUERY_KEYS.featuredGames,
    queryFn: async (): Promise<LotteryGame[]> => {
      if (!isFirebaseConfigured || !db) {
        logger.api(
          '⚠️ Firebase not configured, returning empty featured games'
        );
        return [];
      }
      try {
        // Real Firebase query for featured games
        const featuredQuery = query(
          collection(db, 'games'),
          where('status', '==', 'ACTIVE'),
          where('isFeatured', '==', true),
          orderBy('createdAt', 'desc'),
          firestoreLimit(6)
        );

        const featuredSnapshot = await getDocs(featuredQuery);
        const featuredGames = featuredSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        })) as LotteryGame[];

        logger.api('⭐ Featured games from Firebase:', featuredGames.length);
        return featuredGames;
      } catch (error) {
        apiLogger.error('❌ Featured games query error:', error);

        // In development, fall back to mock data
        if (process.env.NODE_ENV === 'development') {
          logger.api('🎭 Development mode: using mock featured games');
          return getMockFeaturedGames();
        }

        // In production, return empty array when Firebase fails
        logger.api('📭 Production: returning empty featured games array');
        return [];
      }
    },
    staleTime: GAMES_CACHE_TIME,
    gcTime: GAMES_CACHE_TIME * 2,
    refetchOnWindowFocus: false,
    retry: 2,
  });
};

// Game Statistics Hook
export const useGameStats = () => {
  return useQuery({
    queryKey: QUERY_KEYS.gameStats,
    queryFn: async (): Promise<GameStats> => {
      if (!isFirebaseConfigured || !db) {
        logger.api('⚠️ Firebase not configured, returning zero stats');
        return {
          totalGames: 0,
          activeGames: 0,
          totalParticipants: 0,
          totalPrizeValue: 0,
        };
      }
      try {
        // Fetch real game stats from Firebase
        let realGames: LotteryGame[] = [];

        try {
          const gamesQuery = query(
            collection(db, 'games'),
            where('status', 'in', ['ACTIVE', 'PENDING'])
          );

          const gamesSnapshot = await getDocs(gamesQuery);
          realGames = gamesSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
          })) as LotteryGame[];

          logger.api('📊 Fetched games for stats:', realGames.length);
        } catch (firebaseError) {
          apiLogger.warn(
            '⚠️ Firebase stats query failed, using mock data:',
            firebaseError
          );
        }

        // Use real games for stats
        const games = realGames;
        const activeGames = games.filter(g => g.status === 'ACTIVE');

        return {
          totalGames: games.length,
          activeGames: activeGames.length,
          totalParticipants: games.reduce(
            (sum, game) => sum + (game.currentParticipants || 0),
            0
          ),
          totalPrizeValue: games.reduce(
            (sum, game) => sum + (game.totalPrizePool || 0),
            0
          ),
        };
      } catch (error) {
        apiLogger.error('❌ Game stats query error:', error);

        // In production, return zero stats when Firebase fails
        logger.api('📭 Firebase failed, returning zero stats');
        return {
          totalGames: 0,
          activeGames: 0,
          totalParticipants: 0,
          totalPrizeValue: 0,
        };
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    refetchOnWindowFocus: false,
  });
};

// Categories with Game Counts Hook
export const useCategoriesWithCounts = () => {
  const { data: gamesResponse } = useGames();
  const { data: categories = [] } = useCategories();
  const games = gamesResponse?.data || [];

  return useQuery({
    queryKey: ['categories-with-counts', games.length, categories.length],
    queryFn: async () => {
      return getCategoriesWithCounts(games, categories);
    },
    enabled: !!games.length && !!categories.length,
    staleTime: CATEGORIES_CACHE_TIME,
    gcTime: CATEGORIES_CACHE_TIME * 2,
  });
};

// Category Counts Hook - Independent of filtering
export const useCategoryCounts = () => {
  return useQuery({
    queryKey: ['category-counts'],
    queryFn: async (): Promise<Record<string, number>> => {
      if (!isFirebaseConfigured || !db) {
        logger.api(
          '⚠️ Firebase not configured, returning empty category counts'
        );
        return {};
      }
      const countsKey = 'all-games-counts';
      const cachedCounts = getCachedCategoryCounts(countsKey);

      if (cachedCounts) {
        logger.api('📦 Using cached category counts');
        return cachedCounts;
      }

      try {
        // Fetch ALL games to calculate accurate category counts
        const allGamesQuery = query(
          collection(db, 'games'),
          where('status', 'in', ['ACTIVE', 'DRAFT']),
          orderBy('createdAt', 'desc')
        );
        const allGamesSnapshot = await getDocs(allGamesQuery);
        const allGames = allGamesSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        })) as LotteryGame[];

        // Calculate category counts
        const categoryCounts: Record<string, number> = {};

        allGames.forEach(game => {
          if (game.categoryId) {
            categoryCounts[game.categoryId] =
              (categoryCounts[game.categoryId] || 0) + 1;
          }
        });

        // Add total count
        categoryCounts['all'] = allGames.length;

        // Cache the results
        setCachedCategoryCounts(countsKey, categoryCounts);
        logger.api('✅ Calculated and cached category counts:', categoryCounts);

        return categoryCounts;
      } catch (error) {
        apiLogger.error('❌ Category counts query error:', error);
        return {};
      }
    },
    staleTime: 2 * 60 * 1000, // 2 minutes - fresher counts
    gcTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: false,
    retry: 1,
    retryDelay: 500,
    placeholderData: previousData => previousData, // Keep showing previous counts
  });
};

// Search Games Hook with Real Firebase Search
export const useSearchGames = (searchTerm: string, enabled: boolean = true) => {
  return useQuery({
    queryKey: ['search-games', searchTerm],
    queryFn: async (): Promise<LotteryGame[]> => {
      if (!searchTerm.trim()) return [];

      try {
        // Real Firebase search query
        const searchQuery = query(
          collection(db, 'games'),
          where('status', 'in', ['ACTIVE', 'DRAFT']),
          orderBy('createdAt', 'desc'),
          firestoreLimit(20)
        );

        const searchSnapshot = await getDocs(searchQuery);
        const allGames = searchSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        })) as LotteryGame[];

        // Client-side filtering for search (Firebase doesn't support full-text search)
        const searchTermLower = searchTerm.toLowerCase();
        const filteredGames = allGames.filter(
          game =>
            game.title.toLowerCase().includes(searchTermLower) ||
            game.description.toLowerCase().includes(searchTermLower) ||
            (game.product?.name &&
              game.product.name.toLowerCase().includes(searchTermLower))
        );

        logger.api(
          '🔍 Search results:',
          filteredGames.length,
          'games found for:',
          searchTerm
        );
        return filteredGames;
      } catch (error) {
        apiLogger.error('❌ Search games error:', error);
        // Return empty array in production when search fails
        return [];
      }
    },
    enabled: enabled && searchTerm.length > 2,
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 60 * 1000, // 1 minute
    retry: 1,
  });
};
