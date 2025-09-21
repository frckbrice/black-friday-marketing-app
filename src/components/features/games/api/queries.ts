import { db } from '@/lib/firebase/config';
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
  getMockCategories,
  getMockFeaturedGames,
  getMockGames,
  QUERY_KEYS,
} from './data';
import { GamesQueryParams, GamesResponse, GameStats } from './types';

// Enhanced caching layer for games
const GAMES_CACHE_KEY = 'lottery-games-cache';
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// Memory cache for immediate access
const gamesMemoryCache = new Map<
  string,
  { data: LotteryGame[]; timestamp: number }
>();

// Utility to get cached data
const getCachedGames = (cacheKey: string): LotteryGame[] | null => {
  // Check memory cache first
  const memoryData = gamesMemoryCache.get(cacheKey);
  if (memoryData && Date.now() - memoryData.timestamp < CACHE_DURATION) {
    console.log('📦 Using memory cache for games');
    return memoryData.data;
  }

  // Check localStorage for persistence across sessions
  try {
    const cached = localStorage.getItem(`${GAMES_CACHE_KEY}-${cacheKey}`);
    if (cached) {
      const { data, timestamp } = JSON.parse(cached);
      if (Date.now() - timestamp < CACHE_DURATION) {
        console.log('💾 Using localStorage cache for games');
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

// Games Query Hook with Enhanced Caching
export const useGames = (params: GamesQueryParams = {}) => {
  return useQuery({
    queryKey: QUERY_KEYS.gamesWithParams(params),
    queryFn: async (): Promise<GamesResponse> => {
      const cacheKey = JSON.stringify(params);

      // Check cache first for performance (with TTL)
      const cachedData = getCachedGames(cacheKey);
      if (cachedData && process.env.NODE_ENV === 'production') {
        console.log('Using cache for games: ', cachedData.length, 'games');
        return {
          data: cachedData,
          total: cachedData.length,
          page: params.page || 1,
          limit: params.limit || 12,
          hasMore: cachedData.length === (params.limit || 12),
        };
      }

      console.log('No cache found, fetching from Firebase');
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

          console.log('🔍 All games in database:', allGames);
          console.log(
            '🔍 Game statuses:',
            allGames.map(g => ({ id: g.id, status: g.status, title: g.title }))
          );

          // Now try the specific query
          let gamesQuery = query(
            collection(db, 'games'),
            where('status', 'in', ['ACTIVE', 'PENDING', 'DRAFT']),
            orderBy('createdAt', 'desc')
          );

          if (params.limit) {
            gamesQuery = query(gamesQuery, firestoreLimit(params.limit));
          }

          const gamesSnapshot = await getDocs(gamesQuery);
          adminGames = gamesSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
          })) as LotteryGame[];

          console.log(
            '📥 Fetched admin games from Firebase:',
            adminGames.length
          );
        } catch (firebaseError) {
          console.warn(
            '⚠️ Firebase query failed, using cached/mock data:',
            firebaseError
          );
        }

        // Only use mock games if no admin games exist
        let allGames: LotteryGame[];

        if (adminGames.length > 0) {
          // Use only admin games if they exist
          console.log('🎯 Using admin games only:', adminGames.length);
          allGames = adminGames;
        } else {
          // Fall back to mock games only if no admin games exist
          console.log('🎭 No admin games found, using mock games');
          allGames = getMockGames(params);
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

        return {
          data: allGames,
          total: allGames.length,
          page: params.page || 1,
          limit: params.limit || 12,
          hasMore: allGames.length === (params.limit || 12),
        };
      } catch (error) {
        console.error('❌ Games query error:', error);

        // Try cache as fallback
        const fallbackCache = getCachedGames(cacheKey);
        if (fallbackCache) {
          console.log('🔄 Using cache as fallback for games');
          return {
            data: fallbackCache,
            total: fallbackCache.length,
            page: params.page || 1,
            limit: params.limit || 12,
            hasMore: fallbackCache.length === (params.limit || 12),
          };
        }

        // Final fallback to mock data
        const games = getMockGames(params);
        return {
          data: games,
          total: games.length,
          page: params.page || 1,
          limit: params.limit || 12,
          hasMore: games.length === (params.limit || 12),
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

// Categories Query Hook (alias for compatibility)
export const useCategories = () => {
  return useQuery({
    queryKey: QUERY_KEYS.categories,
    queryFn: async (): Promise<GameCategory[]> => {
      try {
        // Fetch real admin-created categories from Firebase
        let adminCategories: GameCategory[] = [];

        try {
          const categoriesQuery = query(
            collection(db, 'categories'),
            where('status', '==', 'ACTIVE'),
            orderBy('name', 'asc')
          );

          const categoriesSnapshot = await getDocs(categoriesQuery);
          adminCategories = categoriesSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
          })) as GameCategory[];

          console.log(
            '📥 Fetched admin categories from Firebase:',
            adminCategories.length
          );
        } catch (firebaseError) {
          console.warn(
            '⚠️ Firebase categories query failed, using mock data:',
            firebaseError
          );
        }

        // Get mock categories for development/demo purposes
        const mockCategories = getMockCategories();

        // Merge admin categories with mock categories, giving priority to admin categories
        const allCategories = [...adminCategories, ...mockCategories];

        // Remove duplicates based on name (case-insensitive)
        const uniqueCategories = allCategories.filter(
          (category, index, self) =>
            index ===
            self.findIndex(
              c => c.name.toLowerCase() === category.name.toLowerCase()
            )
        );

        return uniqueCategories;
      } catch (error) {
        console.error('❌ Categories query error:', error);

        // Fallback to mock data
        return getMockCategories();
      }
    },
    staleTime: CATEGORIES_CACHE_TIME,
    gcTime: CATEGORIES_CACHE_TIME * 2,
    refetchOnWindowFocus: false,
    retry: 2,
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
      // In development, use mock data
      if (process.env.NODE_ENV === 'development') {
        return getMockFeaturedGames();
      }

      // Production: Real Firebase query
      // TODO: Implement real Firebase queries when ready
      return getMockFeaturedGames();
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

          console.log('📊 Fetched games for stats:', realGames.length);
        } catch (firebaseError) {
          console.warn(
            '⚠️ Firebase stats query failed, using mock data:',
            firebaseError
          );
        }

        // If no real games found, use mock data for demo
        const games = realGames.length > 0 ? realGames : getMockGames();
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

        // Fallback to mock data
        const games = getMockGames();
        const activeGames = games.filter(g => g.status === 'ACTIVE');

        return {
          totalGames: games.length,
          activeGames: activeGames.length,
          totalParticipants: games.reduce(
            (sum, game) => sum + game.currentParticipants,
            0
          ),
          totalPrizeValue: games.reduce(
            (sum, game) => sum + game.totalPrizePool,
            0
          ),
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
  const games = gamesResponse?.data || [];

  return useQuery({
    queryKey: ['categories-with-counts', games.length],
    queryFn: async () => {
      return getCategoriesWithCounts(games);
    },
    enabled: !!games.length,
    staleTime: CATEGORIES_CACHE_TIME,
    gcTime: CATEGORIES_CACHE_TIME * 2,
  });
};

// Search Games Hook with Debouncing
export const useSearchGames = (searchTerm: string, enabled: boolean = true) => {
  return useQuery({
    queryKey: ['search-games', searchTerm],
    queryFn: async (): Promise<LotteryGame[]> => {
      if (!searchTerm.trim()) return [];

      return getMockGames({ search: searchTerm, limit: 20 });
    },
    enabled: enabled && searchTerm.length > 2,
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 60 * 1000, // 1 minute
    retry: 1,
  });
};
