import { db } from '@/lib/firebase/config';
import { logger } from '@/lib/utils/logger';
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
const GAMES_CACHE_KEY = 'lottery-games-cache';
const CATEGORIES_CACHE_KEY = 'lottery-categories-cache';
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
const CATEGORIES_CACHE_DURATION = 10 * 60 * 1000; // 10 minutes for categories

// Memory cache for immediate access
const gamesMemoryCache = new Map<
  string,
  { data: LotteryGame[]; timestamp: number }
>();

const categoriesMemoryCache = new Map<
  string,
  { data: GameCategory[]; timestamp: number }
>();

// Utility to get cached data
const getCachedGames = (cacheKey: string): LotteryGame[] | null => {
  // Check memory cache first
  const memoryData = gamesMemoryCache.get(cacheKey);
  if (memoryData && Date.now() - memoryData.timestamp < CACHE_DURATION) {
    logger.api('📦 Using memory cache for games');
    return memoryData.data;
  }

  // Check localStorage for persistence across sessions
  try {
    const cached = localStorage.getItem(`${GAMES_CACHE_KEY}-${cacheKey}`);
    if (cached) {
      const { data, timestamp } = JSON.parse(cached);
      if (Date.now() - timestamp < CACHE_DURATION) {
        logger.api('💾 Using localStorage cache for games');
        // Update memory cache
        gamesMemoryCache.set(cacheKey, { data, timestamp });
        return data;
      }
    }
  } catch (error) {
    console.warn('⚠️ Cache read error:', error);
  }

  return null;
};

// Utility to set cached data
const setCachedGames = (cacheKey: string, data: LotteryGame[]): void => {
  const cacheData = { data, timestamp: Date.now() };

  // Update memory cache
  gamesMemoryCache.set(cacheKey, cacheData);

  // Update localStorage
  try {
    localStorage.setItem(
      `${GAMES_CACHE_KEY}-${cacheKey}`,
      JSON.stringify(cacheData)
    );
  } catch (error) {
    console.warn('⚠️ Cache write error:', error);
  }
};

// Category cache utilities for better performance
const getCachedCategories = (cacheKey: string): GameCategory[] | null => {
  // Check memory cache first
  const memoryData = categoriesMemoryCache.get(cacheKey);
  if (
    memoryData &&
    Date.now() - memoryData.timestamp < CATEGORIES_CACHE_DURATION
  ) {
    logger.api('📦 Using memory cache for categories');
    return memoryData.data;
  }

  // Check localStorage for persistence across sessions
  try {
    const cached = localStorage.getItem(`${CATEGORIES_CACHE_KEY}-${cacheKey}`);
    if (cached) {
      const { data, timestamp } = JSON.parse(cached);
      if (Date.now() - timestamp < CATEGORIES_CACHE_DURATION) {
        logger.api('💾 Using localStorage cache for categories');
        // Update memory cache
        categoriesMemoryCache.set(cacheKey, { data, timestamp });
        return data;
      }
    }
  } catch (error) {
    console.warn('⚠️ Category cache read error:', error);
  }

  return null;
};

const setCachedCategories = (cacheKey: string, data: GameCategory[]): void => {
  const cacheData = { data, timestamp: Date.now() };

  // Update memory cache
  categoriesMemoryCache.set(cacheKey, cacheData);

  // Update localStorage
  try {
    localStorage.setItem(
      `${CATEGORIES_CACHE_KEY}-${cacheKey}`,
      JSON.stringify(cacheData)
    );
  } catch (error) {
    console.warn('⚠️ Category cache write error:', error);
  }
};

// Games Query Hook with Enhanced Caching
export const useGames = (params: GamesQueryParams = {}) => {
  return useQuery({
    queryKey: QUERY_KEYS.gamesWithParams(params),
    queryFn: async (): Promise<GamesResponse> => {
      const cacheKey = JSON.stringify(params);

      // Check cache first for performance (with TTL)
      const cachedData = getCachedGames(cacheKey);
      if (cachedData && process.env.NODE_ENV === 'production') {
        logger.api('Using cache for games: ', cachedData.length, 'games');
        return {
          data: cachedData,
          total: cachedData.length,
          page: params.page || 1,
          limit: params.limit || 12,
          hasMore: cachedData.length === (params.limit || 12),
        };
      }

      logger.api('No cache found, fetching from Firebase');

      // Calculate pagination
      const page = params.page || 1;
      const limit = params.limit || 12;
      const offset = (page - 1) * limit;

      try {
        // Fetch real admin-created games from Firebase
        let adminGames: LotteryGame[] = [];

        try {
          // First try to get all games to see what's in the database
          const allGamesQuery = query(collection(db, 'games'));
          const allGamesSnapshot = await getDocs(allGamesQuery);
          const allGames = allGamesSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
          })) as LotteryGame[];

          logger.api('🔍 All games in database:', allGames);
          logger.api(
            '🔍 Game statuses:',
            allGames.map(g => ({ id: g.id, status: g.status, title: g.title }))
          );

          // Build optimized query with direct Firebase calls for better performance
          let queryConstraints = [
            where('status', 'in', ['ACTIVE', 'DRAFT']),
            orderBy('createdAt', 'desc'),
          ];

          // Add category filter if specified (server-side filtering for better performance)
          if (params.category && params.category !== 'all') {
            queryConstraints.push(where('categoryId', '==', params.category));
          }

          // Add featured filter if specified (server-side filtering)
          if (params.featured) {
            queryConstraints.push(where('isFeatured', '==', true));
          }

          // Pagination already calculated above

          // Optimize fetch limit based on operation type
          let fetchLimit = limit;
          if (params.search && params.search.trim()) {
            // For search, fetch more data to allow for client-side filtering
            // This is a trade-off: more data transfer vs better search results
            fetchLimit = Math.min(limit * 3, 50); // Cap at 50 for performance
          } else {
            // For non-search queries, use proper pagination
            fetchLimit = offset + limit;
          }

          // Execute direct Firebase query for better performance
          const gamesQuery = query(
            collection(db, 'games'),
            ...queryConstraints,
            firestoreLimit(fetchLimit)
          );
          const gamesSnapshot = await getDocs(gamesQuery);
          let fetchedGames = gamesSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
          })) as LotteryGame[];

          // Apply client-side search filtering if search term is provided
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
          const totalCount = fetchedGames.length;
          const paginatedGames = fetchedGames.slice(offset, offset + limit);
          const hasMore = offset + limit < totalCount;

          adminGames = paginatedGames;

          logger.api(
            '📥 Fetched admin games from Firebase:',
            adminGames.length
          );
        } catch (firebaseError) {
          console.warn(
            '⚠️ Firebase query failed, using cached/mock data:',
            firebaseError
          );
        }

        // Use only real admin games from Firebase
        let allGames: LotteryGame[];

        if (adminGames.length > 0) {
          // Use only admin games if they exist
          logger.api('🎯 Using admin games only:', adminGames.length);
          allGames = adminGames;
        } else {
          // Return empty array in production when no games exist
          logger.api('📭 No admin games found, returning empty array');
          allGames = [];
        }

        // Cache the results for future use
        setCachedGames(cacheKey, allGames);

        // Pre-warm cache for common queries
        if (params.category === 'all' && !params.search && !params.limit) {
          // Cache popular category combinations
          const popularQueries = [
            { category: 'all', limit: 12 },
            { category: 'all', limit: 6 },
            { category: 'all', search: '', limit: 12 },
          ];

          popularQueries.forEach(query => {
            if (JSON.stringify(query) !== cacheKey) {
              setCachedGames(JSON.stringify(query), allGames);
            }
          });
        }

        // Calculate category counts for better scalability
        const categoryCounts: Record<string, number> = {};

        // Count games by category from the fetched data
        allGames.forEach(game => {
          if (game.categoryId) {
            categoryCounts[game.categoryId] =
              (categoryCounts[game.categoryId] || 0) + 1;
          }
        });

        // Add total count
        categoryCounts['all'] = allGames.length;

        // Return proper pagination response with category counts
        return {
          data: allGames,
          total: allGames.length,
          page: page,
          limit: limit,
          hasMore: false, // For now, we'll implement proper pagination later
          categoryCounts: categoryCounts,
        };
      } catch (error) {
        console.error('❌ Games query error:', error);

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
          };
        }

        // Return empty state in production when Firebase fails
        logger.api('❌ Firebase failed, returning empty games array');
        return {
          data: [],
          total: 0,
          page: params.page || 1,
          limit: params.limit || 12,
          hasMore: false,
        };
      }
    },
    staleTime: GAMES_CACHE_TIME,
    gcTime: GAMES_CACHE_TIME * 3, // Extended garbage collection time
    refetchOnWindowFocus: false,
    retry: 2,
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 10000),
  });
};

// Enhanced Categories Query Hook with Performance Optimizations
export const useCategories = () => {
  return useQuery({
    queryKey: QUERY_KEYS.categories,
    queryFn: async (): Promise<GameCategory[]> => {
      try {
        // Check memory cache first for immediate response
        const cacheKey = 'categories-cache';
        const cachedData = getCachedCategories(cacheKey);
        if (cachedData && process.env.NODE_ENV === 'production') {
          logger.api('📦 Using cached categories:', cachedData.length);
          return cachedData;
        }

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
          console.warn(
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
        console.error('❌ Categories query error:', error);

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
    retry: 2, // Reduced retries for better performance
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 5000), // Exponential backoff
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
        console.error('❌ Featured games query error:', error);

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
          console.warn(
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
        console.error('❌ Game stats query error:', error);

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
        console.error('❌ Search games error:', error);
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
