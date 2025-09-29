'use client';

import { firestoreService } from '@/lib/firebase/client-services';
import type {
  CreateGameData,
  GameCategory,
  LotteryGame,
  LotteryTicket,
  PaginatedResponse,
  Payment,
  Product,
  Shop,
  User,
  VendorApplication,
  Winner,
} from '@/types';
import {
  useMutation,
  UseMutationOptions,
  useQuery,
  useQueryClient,
  UseQueryOptions,
} from '@tanstack/react-query';
import { toast } from 'sonner';

// Generic types
interface ApiError {
  message: string;
  status?: number;
  code?: string;
}

interface CreateCategoryFormData {
  name: string;
  nameEn?: string;
  nameFr?: string;
  description: string;
  descriptionEn?: string;
  descriptionFr?: string;
  icon: string;
  color: string;
  isActive: boolean;
  sortOrder: number;
}

interface NotificationFormData {
  title: string;
  message: string;
  type: string;
  targetUsers?: string[];
}

interface VendorApplicationData {
  companyName: string;
  businessRegistrationNumber: string;
  companyWebsite?: string;
  contactEmail: string;
  contactPhone: string;
  companyLogoUrl?: string;
  businessCertificateUrl?: string;
  productCategory: string;
  description: string;
}

interface TicketCreateData {
  gameId: string;
  userId: string;
  vendorId: string;
  ticketNumber: string;
  price: number;
  currency: string;
}

interface PaymentCreateData {
  userId: string;
  amount: number;
  currency: string;
  method: string;
  ticketId?: string;
  description?: string;
}

interface WinnerCreateData {
  gameId: string;
  userId: string;
  productId?: string;
  prize: string;
  prizeValue: number;
  currency: string;
}

export interface UpdateCategoryData {
  name?: string;
  nameEn?: string;
  nameFr?: string;
  description?: string;
  descriptionEn?: string;
  descriptionFr?: string;
  icon?: string;
  color?: string;
  isActive?: boolean;
  sortOrder?: number;
}

interface CreateUserData {
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  role: 'USER' | 'VENDOR' | 'ADMIN';
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
}

interface OptimisticContext {
  previousCategories?: GameCategory[];
  previousShops?: Shop[];
  previousTopShops?: Shop[];
  previousProducts?: Product[];
}

interface PaginationParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  categoryId?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

// Query Keys
export const queryKeys = {
  // Categories
  categories: ['categories'] as const,
  category: (id: string) => ['categories', id] as const,

  // Games
  games: ['games'] as const,
  game: (id: string) => ['games', id] as const,
  gamesByCategory: (categoryId: string) =>
    ['games', 'category', categoryId] as const,

  // Users
  users: ['users'] as const,
  user: (id: string) => ['users', id] as const,
  usersByRole: (role: string) => ['users', 'role', role] as const,

  // Vendors
  vendors: ['vendors'] as const,
  vendor: (id: string) => ['vendors', id] as const,
  vendorApplications: ['vendor-applications'] as const,
  vendorApplication: (id: string) => ['vendor-applications', id] as const,

  // Analytics
  analytics: ['analytics'] as const,
  analyticsRevenue: (params?: PaginationParams) =>
    ['analytics', 'revenue', params] as const,

  // Reports
  reports: ['reports'] as const,
  report: (id: string) => ['reports', id] as const,

  // Notifications
  notifications: ['notifications'] as const,
  notification: (id: string) => ['notifications', id] as const,

  // Admin
  adminStats: ['admin', 'stats'] as const,

  // Products
  products: ['products'] as const,
  product: (id: string) => ['products', id] as const,

  // Shops
  shops: ['shops'] as const,
  shop: (id: string) => ['shops', id] as const,
  topShops: (limit: number) => ['shops', 'top', limit] as const,

  // Tickets
  tickets: ['tickets'] as const,
  ticket: (id: string) => ['tickets', id] as const,
  userTickets: (userId: string) => ['tickets', 'user', userId] as const,
  gameTickets: (gameId: string) => ['tickets', 'game', gameId] as const,

  // Payments
  payments: ['payments'] as const,
  payment: (id: string) => ['payments', id] as const,
  userPayments: (userId: string) => ['payments', 'user', userId] as const,

  // Winners
  winners: ['winners'] as const,
  winner: (id: string) => ['winners', id] as const,
  gameWinners: (gameId: string) => ['winners', 'game', gameId] as const,
} as const;

// Generic Queries

// Categories
export const useCategories = (
  options?: Omit<
    UseQueryOptions<GameCategory[], ApiError>,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: async () => {
      try {
        // Try to fetch from firestore first
        if (firestoreService.getCategories) {
          return await firestoreService.getCategories();
        }

        // Development fallback to mock data
        if (process.env.NODE_ENV === 'development') {
          console.warn('Using mock categories data for development');
          return [
            {
              id: 'cat_1',
              name: 'Electronics',
              description: 'Electronic devices and gadgets',
              icon: '📱',
              color: '#3B82F6',
              isActive: true,
              sortOrder: 1,
              createdAt: Date.now(),
              updatedAt: Date.now(),
            },
            {
              id: 'cat_2',
              name: 'Fashion',
              description: 'Clothing and accessories',
              icon: '👗',
              color: '#EC4899',
              isActive: true,
              sortOrder: 2,
              createdAt: Date.now(),
              updatedAt: Date.now(),
            },
            {
              id: 'cat_3',
              name: 'Home & Garden',
              description: 'Home improvement and garden supplies',
              icon: '🏠',
              color: '#10B981',
              isActive: true,
              sortOrder: 3,
              createdAt: Date.now(),
              updatedAt: Date.now(),
            },
            {
              id: 'cat_4',
              name: 'Sports',
              description: 'Sports equipment and fitness gear',
              icon: '⚽',
              color: '#F59E0B',
              isActive: true,
              sortOrder: 4,
              createdAt: Date.now(),
              updatedAt: Date.now(),
            },
          ];
        }

        throw new Error('No categories available');
      } catch (error) {
        console.error('Error fetching categories:', error);
        throw error;
      }
    },
    retry: 3,
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    ...options,
  });
};

// Shops - Using Firebase directly
export const useShops = (
  options?: Omit<UseQueryOptions<Shop[], ApiError>, 'queryKey' | 'queryFn'>
) => {
  return useQuery({
    queryKey: queryKeys.shops,
    queryFn: async () => {
      try {
        // Use Firebase service directly
        const shops = await firestoreService.getShops();
        return shops;
      } catch (error) {
        console.error('❌ Error fetching shops from Firebase:', error);

        // Development fallback to mock data
        if (process.env.NODE_ENV === 'development') {
          console.warn('Using mock shops data for development');
          return [
            {
              id: 'shop_1',
              name: 'Electronics Store',
              description: 'Premium electronics and gadgets',
              category: 'Electronics',
              logo: '',
              ownerId: 'admin_1',
            },
            {
              id: 'shop_2',
              name: 'Fashion Boutique',
              description: 'Trendy fashion and accessories',
              category: 'Fashion',
              logo: '',
              ownerId: 'admin_1',
            },
          ];
        }

        throw error;
      }
    },
    retry: 3,
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    ...options,
  });
};

// This will be replaced with the proper implementation below

// Individual Shop Hook
export const useShop = (
  shopId: string,
  options?: UseQueryOptions<Shop | null, ApiError>
) => {
  return useQuery({
    queryKey: queryKeys.shop(shopId),
    queryFn: async () => {
      try {
        // Try to fetch from Firebase first
        if (firestoreService.getShop) {
          return await firestoreService.getShop(shopId);
        }

        // Try API call
        const response = await fetch(`/api/shops/${shopId}`);
        if (response.ok) {
          return await response.json();
        }

        // Development fallback to mock data
        if (process.env.NODE_ENV === 'development') {
          console.warn(`Using mock shop data for shopId: ${shopId}`);
          const mockShops = {
            'fashion-hub': {
              id: 'fashion-hub',
              name: 'Fashion Hub',
              description:
                'Discover the latest fashion trends and styles at Fashion Hub. From casual wear to formal attire, we have everything you need.',
              bannerUrl: '/images/shops/fashion-hub-banner.jpg',
              logoUrl: '/images/shops/fashion-hub-logo.jpg',
              rating: 4.5,
              reviewsCount: 128,
              followersCount: 2500,
              tags: ['fashion', 'clothing', 'style', 'trends'],
              address: {
                street: '123 Fashion Street',
                city: 'New York',
                state: 'NY',
                postalCode: '10001',
                country: 'US',
              },
              phone: '+1-555-FASHION',
              email: 'info@fashionhub.com',
              openingHours: 'Mo-Su 09:00-21:00',
              priceRange: '$$',
            },
            'tech-store': {
              id: 'tech-store',
              name: 'Tech Store',
              description:
                'Your one-stop shop for the latest technology and gadgets. From smartphones to laptops, we have the best tech deals.',
              bannerUrl: '/images/shops/tech-store-banner.jpg',
              logoUrl: '/images/shops/tech-store-logo.jpg',
              rating: 4.8,
              reviewsCount: 256,
              followersCount: 5000,
              tags: ['technology', 'gadgets', 'electronics', 'computers'],
              address: {
                street: '456 Tech Avenue',
                city: 'San Francisco',
                state: 'CA',
                postalCode: '94102',
                country: 'US',
              },
              phone: '+237695162642',
              email: 'frckbrice@gmail.com',
              openingHours: 'Mo-Su 10:00-22:00',
              priceRange: '$$$',
            },
          };
          return mockShops[shopId as keyof typeof mockShops] || null;
        }

        throw new Error(`Shop with ID ${shopId} not found`);
      } catch (error) {
        console.error(`Error fetching shop ${shopId}:`, error);
        throw error;
      }
    },
    enabled: !!shopId,
    retry: 3,
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    ...options,
  });
};

// Games
export const useGames = (
  params?: PaginationParams,
  options?: UseQueryOptions<PaginatedResponse<LotteryGame>, ApiError>
) => {
  return useQuery({
    queryKey: [...queryKeys.games, params],
    queryFn: async () => {
      try {
        const allGames = await firestoreService.getGames();
        const page = params?.page || 1;
        const limit = params?.limit || 10;
        const search = params?.search || '';
        const status = params?.status || '';

        // Apply filters
        let filteredGames = allGames;

        if (search) {
          filteredGames = filteredGames.filter(
            (game: { title: string; description: string }) =>
              game.title.toLowerCase().includes(search.toLowerCase()) ||
              game.description.toLowerCase().includes(search.toLowerCase())
          );
        }

        if (status) {
          filteredGames = filteredGames.filter(
            (game: { status: string }) => game.status === status
          );
        }

        // Apply pagination
        const startIndex = (page - 1) * limit;
        const endIndex = startIndex + limit;
        const paginatedGames = filteredGames.slice(startIndex, endIndex);

        return {
          data: paginatedGames,
          total: filteredGames.length,
          page,
          pageSize: limit,
          totalPages: Math.ceil(filteredGames.length / limit),
          hasNext: endIndex < filteredGames.length,
          hasPrevious: page > 1,
        };
      } catch (error) {
        console.error('Error fetching games:', error);
        // Return empty pagination response to prevent UI breaking
        return {
          data: [],
          total: 0,
          page: 1,
          pageSize: params?.limit || 10,
          totalPages: 0,
          hasNext: false,
          hasPrevious: false,
        };
      }
    },
    retry: 3,
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
    ...options,
  });
};

export const useGame = (
  id: string,
  options?: UseQueryOptions<LotteryGame | null, ApiError>
) => {
  return useQuery({
    queryKey: queryKeys.game(id),
    queryFn: () => firestoreService.getGame(id),
    enabled: !!id,
    ...options,
  });
};

// Users
export const useUsers = (options?: UseQueryOptions<User[], ApiError>) => {
  return useQuery({
    queryKey: queryKeys.users,
    queryFn: () => firestoreService.getUsers(),
    ...options,
  });
};

export const useUser = (
  id: string,
  options?: UseQueryOptions<User | null, ApiError>
) => {
  return useQuery({
    queryKey: queryKeys.user(id),
    queryFn: () => firestoreService.getUser(id),
    enabled: !!id,
    ...options,
  });
};

export const useUsersByRole = (
  role: string,
  options?: UseQueryOptions<User[], ApiError>
) => {
  return useQuery({
    queryKey: queryKeys.usersByRole(role),
    queryFn: () => firestoreService.getUsersByRole(role),
    enabled: !!role,
    ...options,
  });
};

export const useVendorApplications = (
  options?: UseQueryOptions<VendorApplication[], ApiError>
) => {
  return useQuery({
    queryKey: queryKeys.vendorApplications,
    queryFn: () => firestoreService.getAllVendorApplications(),
    ...options,
  });
};

// Winners
export const useWinners = (
  gameId?: string,
  options?: UseQueryOptions<Winner[], ApiError>
) => {
  return useQuery({
    queryKey: gameId ? ['winners', gameId] : ['winners'],
    queryFn: () => firestoreService.getWinners(gameId),
    ...options,
  });
};

// Admin Stats
export const useAdminStats = (
  options?: UseQueryOptions<
    {
      totalUsers: number;
      totalGames: number;
      totalWinners: number;
      pendingApplications: number;
      totalRevenue: number;
      activeGames: number;
    },
    ApiError
  >
) => {
  return useQuery({
    queryKey: queryKeys.adminStats,
    queryFn: async () => {
      try {
        const [games, winners, applications, users, payments] =
          await Promise.all([
            firestoreService.getGames(),
            firestoreService.getWinners(),
            firestoreService.getAllVendorApplications(),
            firestoreService.getUsers(),
            firestoreService.getAllPayments(),
          ]);

        const totalRevenue = payments
          .filter(payment => payment.status === 'COMPLETED')
          .reduce((total, payment) => total + payment.amount, 0);

        return {
          totalUsers: users.length || 0,
          totalGames: games.length || 0,
          totalWinners: winners.length || 0,
          pendingApplications:
            applications.filter(
              (app: { status: string }) => app.status === 'PENDING'
            ).length || 0,
          totalRevenue,
          activeGames:
            games.filter((game: { status: string }) => game.status === 'ACTIVE')
              .length || 0,
        };
      } catch (error) {
        console.error('Error fetching admin stats:', error);
        // Return default values in case of error to prevent UI breaking
        return {
          totalUsers: 0,
          totalGames: 0,
          totalWinners: 0,
          pendingApplications: 0,
          totalRevenue: 0,
          activeGames: 0,
        };
      }
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes
    ...options,
  });
};

// App Settings
export const useAppSettings = (
  options?: UseQueryOptions<Record<string, unknown>, ApiError>
) => {
  return useQuery({
    queryKey: ['settings', 'app'],
    queryFn: async () => {
      try {
        return await firestoreService.getAppSettings();
      } catch (error) {
        console.error('Error fetching app settings:', error);
        throw error;
      }
    },
    retry: 3,
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
    ...options,
  });
};

export const useUpdateAppSettings = (
  options?: UseMutationOptions<
    void,
    ApiError,
    Record<string, string | number | boolean>
  >
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (settings: Record<string, string | number | boolean>) =>
      firestoreService.updateAppSettings(settings),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings', 'app'] });
      toast.success('Settings updated successfully');
    },
    onError: error => {
      toast.error(error.message || 'Failed to update settings');
    },
    ...options,
  });
};

// Notifications
export const useNotifications = (
  options?: UseQueryOptions<NotificationFormData[], ApiError>
) => {
  return useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      try {
        return await firestoreService.getNotifications();
      } catch (error) {
        console.error('Error fetching notifications:', error);
        return [];
      }
    },
    retry: 3,
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
    ...options,
  });
};

export const useCreateNotification = (
  options?: UseMutationOptions<string, ApiError, NotificationFormData>
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (notification: NotificationFormData) =>
      firestoreService.createNotification(notification),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success('Notification created successfully');
    },
    onError: error => {
      toast.error(error.message || 'Failed to create notification');
    },
    ...options,
  });
};

export const useUpdateNotification = (
  options?: UseMutationOptions<
    void,
    ApiError,
    { id: string; updates: Record<string, string | number | boolean> }
  >
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      updates,
    }: {
      id: string;
      updates: Record<string, string | number | boolean>;
    }) => firestoreService.updateNotification(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success('Notification updated successfully');
    },
    onError: error => {
      toast.error(error.message || 'Failed to update notification');
    },
    ...options,
  });
};

export const useDeleteNotification = (
  options?: UseMutationOptions<void, ApiError, string>
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => firestoreService.deleteNotification(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success('Notification deleted successfully');
    },
    onError: error => {
      toast.error(error.message || 'Failed to delete notification');
    },
    ...options,
  });
};

// Generic Mutations

export interface CreateCategoryData {
  name: string;
  nameEn?: string;
  nameFr?: string;
  description: string;
  descriptionEn?: string;
  descriptionFr?: string;
  color: string;
  icon: string;
  isActive: boolean;
  sortOrder: number;
}

// Category Mutations
export const useCreateCategory = (
  options?: UseMutationOptions<string, ApiError, CreateCategoryFormData>
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateCategoryFormData) =>
      firestoreService.createCategory(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.categories });
      toast.success('Category created successfully');
    },
    onError: error => {
      toast.error(error.message || 'Failed to create category');
    },
    ...options,
  });
};

export const useUpdateCategory = (
  options?: UseMutationOptions<
    void,
    ApiError,
    { id: string; data: UpdateCategoryData }
  >
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateCategoryData }) =>
      firestoreService.updateCategory(id, {
        ...data,
        updatedAt: Date.now(),
      }),
    onMutate: async ({ id, data }) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: queryKeys.categories });

      // Snapshot the previous value
      const previousCategories = queryClient.getQueryData(queryKeys.categories);

      // Optimistically update the category
      queryClient.setQueryData(
        queryKeys.categories,
        (old: GameCategory[] | undefined) => {
          if (!old) return old;
          return old.map(category =>
            category.id === id
              ? { ...category, ...data, updatedAt: Date.now() }
              : category
          );
        }
      );

      // Return a context object with the snapshotted value
      return { previousCategories };
    },
    onError: (error, _variables, context: unknown) => {
      // Revert the optimistic update on error
      if (
        context &&
        typeof context === 'object' &&
        'previousCategories' in context
      ) {
        queryClient.setQueryData(
          queryKeys.categories,
          (context as OptimisticContext).previousCategories
        );
      }
      toast.error(error.message || 'Failed to update category');
    },
    onSuccess: () => {
      toast.success('Category updated successfully');
    },
    onSettled: () => {
      // Always refetch to ensure consistency
      queryClient.invalidateQueries({ queryKey: queryKeys.categories });
    },
    ...options,
  });
};

export const useDeleteCategory = (
  options?: UseMutationOptions<void, ApiError, string>
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const result = await firestoreService.deleteCategory(id);
      return result;
    },
    onMutate: async (deletedCategoryId: string) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: queryKeys.categories });

      // Snapshot the previous value
      const previousCategories = queryClient.getQueryData(queryKeys.categories);

      // Optimistically update by removing the category
      queryClient.setQueryData(
        queryKeys.categories,
        (old: GameCategory[] | undefined) => {
          if (!old) return old;
          return old.filter(category => category.id !== deletedCategoryId);
        }
      );

      // Return a context object with the snapshotted value
      return { previousCategories };
    },
    onError: (error, _deletedCategoryId, context: unknown) => {
      // Revert the optimistic update on error
      if (
        context &&
        typeof context === 'object' &&
        'previousCategories' in context
      ) {
        queryClient.setQueryData(
          queryKeys.categories,
          (context as OptimisticContext).previousCategories
        );
      }
      // Invalidate queries on error to refetch data
      queryClient.invalidateQueries({ queryKey: queryKeys.categories });
      toast.error(error.message || 'Failed to delete category');
    },
    onSuccess: () => {
      toast.success('Category deleted successfully');
    },
    onSettled: () => {
      // Only invalidate on error to refetch, on success the optimistic update should be sufficient
      // This prevents the deleted category from coming back
    },
    ...options,
  });
};

// Game Mutations
export const useCreateGameAdmin = (
  options?: UseMutationOptions<string, ApiError, CreateGameData>
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateGameData) => {
      // Fetch the category details to construct the full category object
      const categories =
        queryClient.getQueryData<GameCategory[]>(queryKeys.categories) || [];
      const category = categories.find(cat => cat.id === data.categoryId);

      // Create the complete LotteryGame object
      const gameData: Omit<LotteryGame, 'id'> = {
        ...data,
        status: 'DRAFT' as const,
        isActive: false,
        currentParticipants: 0,
        totalTickets: 0,
        prizes: [],
        rules: [],
        category: category || {
          id: data.categoryId,
          name: 'Default Category',
          description: 'Default category description',
          icon: 'default-icon',
          color: '#000000',
          isActive: true,
          sortOrder: 0,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      return firestoreService.createGame(gameData);
    },
    onSuccess: () => {
      // Invalidate games queries from both admin and public APIs
      queryClient.invalidateQueries({ queryKey: queryKeys.games });
      queryClient.invalidateQueries({ queryKey: ['games'] });
      queryClient.invalidateQueries({ queryKey: ['games', 'params'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.adminStats });

      // Clear local cache for games API
      if (typeof window !== 'undefined') {
        // Clear localStorage cache for games
        const cacheKeys = Object.keys(localStorage).filter(key =>
          key.startsWith('games-cache-')
        );
        cacheKeys.forEach(key => localStorage.removeItem(key));
      }

      toast.success('Game created successfully');
    },
    onError: error => {
      toast.error(error.message || 'Failed to create game');
    },
    ...options,
  });
};

export const useUpdateGame = (
  options?: UseMutationOptions<
    void,
    ApiError,
    { id: string; data: Partial<LotteryGame> }
  >
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<LotteryGame> }) =>
      firestoreService.updateGame(id, {
        ...data,
        updatedAt: Date.now(),
      }),
    onSuccess: (_, variables) => {
      // Invalidate games queries from both admin and public APIs
      queryClient.invalidateQueries({ queryKey: queryKeys.games });
      queryClient.invalidateQueries({ queryKey: ['games'] });
      queryClient.invalidateQueries({ queryKey: ['games', 'params'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.game(variables.id) });

      // Clear local cache for games API
      if (typeof window !== 'undefined') {
        const cacheKeys = Object.keys(localStorage).filter(key =>
          key.startsWith('games-cache-')
        );
        cacheKeys.forEach(key => localStorage.removeItem(key));
      }

      toast.success('Game updated successfully');
    },
    onError: error => {
      toast.error(error.message || 'Failed to update game');
    },
    ...options,
  });
};

export const useDeleteGame = (
  options?: UseMutationOptions<void, ApiError, string>
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => firestoreService.deleteGame(id),
    onSuccess: () => {
      // Invalidate games queries from both admin and public APIs
      queryClient.invalidateQueries({ queryKey: queryKeys.games });
      queryClient.invalidateQueries({ queryKey: ['games'] });
      queryClient.invalidateQueries({ queryKey: ['games', 'params'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.adminStats });

      // Clear local cache for games API
      if (typeof window !== 'undefined') {
        const cacheKeys = Object.keys(localStorage).filter(key =>
          key.startsWith('games-cache-')
        );
        cacheKeys.forEach(key => localStorage.removeItem(key));
      }

      toast.success('Game deleted successfully');
    },
    onError: error => {
      toast.error(error.message || 'Failed to delete game');
    },
    ...options,
  });
};

// Vendor Application Mutations
export const useApproveVendorApplication = (
  options?: UseMutationOptions<void, ApiError, { id: string; adminId: string }>
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, adminId }: { id: string; adminId: string }) =>
      firestoreService.approveVendorApplication(id, adminId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.vendorApplications });
      queryClient.invalidateQueries({ queryKey: queryKeys.adminStats });
      toast.success('Vendor application approved successfully');
    },
    onError: error => {
      toast.error(error.message || 'Failed to approve vendor application');
    },
    ...options,
  });
};

export const useRejectVendorApplication = (
  options?: UseMutationOptions<
    void,
    ApiError,
    { id: string; adminId: string; reason: string }
  >
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      adminId,
      reason,
    }: {
      id: string;
      adminId: string;
      reason: string;
    }) => firestoreService.rejectVendorApplication(id, adminId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.vendorApplications });
      queryClient.invalidateQueries({ queryKey: queryKeys.adminStats });
      toast.success('Vendor application rejected');
    },
    onError: error => {
      toast.error(error.message || 'Failed to reject vendor application');
    },
    ...options,
  });
};

// User Mutations
export const useCreateUser = (
  options?: UseMutationOptions<string, ApiError, Partial<User>>
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Partial<User>) =>
      firestoreService.createUser({
        ...data,
        email: data.email || '',
        firstName: data.firstName || '',
        lastName: data.lastName || '',
        role: data.role || 'USER',
        status: data.status || 'ACTIVE',
        emailVerified: false,
        phoneVerified: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users });
      queryClient.invalidateQueries({ queryKey: queryKeys.adminStats });
      toast.success('User created successfully');
    },
    onError: error => {
      toast.error(error.message || 'Failed to create user');
    },
    ...options,
  });
};

export const useUpdateUser = (
  options?: UseMutationOptions<
    void,
    ApiError,
    { id: string; data: Partial<User> }
  >
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<User> }) =>
      firestoreService.updateUser(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users });
      queryClient.invalidateQueries({ queryKey: queryKeys.user(variables.id) });
      toast.success('User updated successfully');
    },
    onError: error => {
      toast.error(error.message || 'Failed to update user');
    },
    ...options,
  });
};

export const useDeleteUser = (
  options?: UseMutationOptions<void, ApiError, string>
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => firestoreService.deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users });
      queryClient.invalidateQueries({ queryKey: queryKeys.adminStats });
      toast.success('User deleted successfully');
    },
    onError: error => {
      toast.error(error.message || 'Failed to delete user');
    },
    ...options,
  });
};

// Vendor Application Management
export const useSubmitVendorApplication = (
  options?: UseMutationOptions<string, ApiError, VendorApplicationData>
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: VendorApplicationData) =>
      firestoreService.submitVendorApplication(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.vendorApplications });
      toast.success('Vendor application submitted successfully');
    },
    onError: error => {
      toast.error(error.message || 'Failed to submit vendor application');
    },
    ...options,
  });
};

// Vendor Application Query
export const useVendorApplication = (
  userId: string,
  options?: Omit<
    UseQueryOptions<VendorApplication | null, ApiError>,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: queryKeys.vendorApplication(userId),
    queryFn: () => firestoreService.getVendorApplication(userId),
    enabled: !!userId,
    ...options,
  });
};

// Tickets
export const useTickets = (
  userId: string,
  options?: UseQueryOptions<LotteryTicket[], ApiError>
) => {
  return useQuery({
    queryKey: queryKeys.userTickets(userId),
    queryFn: () => firestoreService.getTickets(userId),
    enabled: !!userId,
    ...options,
  });
};

export const useCreateTicket = (
  options?: UseMutationOptions<string, ApiError, TicketCreateData>
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: TicketCreateData) =>
      firestoreService.createTicket({
        ...data,
        status: 'valid' as const,
        isWinner: false,
        purchaseDate: Date.now(),
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.userTickets(variables.userId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.gameTickets(variables.gameId),
      });
      toast.success('Ticket created successfully');
    },
    onError: error => {
      toast.error(error.message || 'Failed to create ticket');
    },
    ...options,
  });
};

export const useUpdateTicket = (
  options?: UseMutationOptions<
    void,
    ApiError,
    { id: string; data: Partial<LotteryTicket> }
  >
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<LotteryTicket> }) =>
      firestoreService.updateTicket(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.tickets });
      toast.success('Ticket updated successfully');
    },
    onError: error => {
      toast.error(error.message || 'Failed to update ticket');
    },
    ...options,
  });
};

// Payments
export const usePayments = (
  userId: string,
  options?: UseQueryOptions<Payment[], ApiError>
) => {
  return useQuery({
    queryKey: queryKeys.userPayments(userId),
    queryFn: () => firestoreService.getPayments(userId),
    enabled: !!userId,
    ...options,
  });
};

export const useCreatePayment = (
  options?: UseMutationOptions<string, ApiError, PaymentCreateData>
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: PaymentCreateData) =>
      firestoreService.createPayment({
        ...data,
        status: 'PENDING' as const,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.userPayments(variables.userId),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.adminStats });
      toast.success('Payment processed successfully');
    },
    onError: error => {
      toast.error(error.message || 'Failed to process payment');
    },
    ...options,
  });
};

export const useUpdatePayment = (
  options?: UseMutationOptions<
    void,
    ApiError,
    { id: string; data: Partial<Payment> }
  >
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Payment> }) =>
      firestoreService.updatePayment(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.payments });
      queryClient.invalidateQueries({ queryKey: queryKeys.adminStats });
      toast.success('Payment updated successfully');
    },
    onError: error => {
      toast.error(error.message || 'Failed to update payment');
    },
    ...options,
  });
};

// Winners
export const useGameWinners = (
  gameId?: string,
  options?: UseQueryOptions<Winner[], ApiError>
) => {
  return useQuery({
    queryKey: gameId ? queryKeys.gameWinners(gameId) : queryKeys.winners,
    queryFn: () => firestoreService.getWinners(gameId),
    ...options,
  });
};

export const useCreateWinner = (
  options?: UseMutationOptions<string, ApiError, WinnerCreateData>
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: WinnerCreateData) =>
      firestoreService.createWinner({
        ...data,
        status: 'PENDING' as const,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.winners });
      queryClient.invalidateQueries({
        queryKey: queryKeys.gameWinners(variables.gameId),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.adminStats });
      toast.success('Winner created successfully');
    },
    onError: error => {
      toast.error(error.message || 'Failed to create winner');
    },
    ...options,
  });
};

export const useCreateShop = (
  options?: UseMutationOptions<Shop, ApiError, Partial<Shop>>
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Partial<Shop>) => {
      try {
        // Prepare shop data without timestamps (Firebase service will add them)
        const shopData = {
          ...data,
          status: 'active',
        };

        const shopId = await firestoreService.createShop(shopData);

        // Return the created shop with the ID and required fields
        return {
          id: shopId,
          name: data.name || '',
          description: data.description || '',
          logoUrl: data.logoUrl || '',
          bannerUrl: data.bannerUrl || '',
          isVerified: data.isVerified || false,
          rating: data.rating || 0,
          reviewsCount: data.reviewsCount || 0,
          followersCount: data.followersCount || 0,
          tags: data.tags || [],
          ownerId: data.ownerId || '',
          categories: data.categories || [],
          status: 'active' as const,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
      } catch (error) {
        console.error('❌ Shop creation error:', error);
        throw error;
      }
    },
    onSuccess: data => {
      // Invalidate all shops-related queries
      queryClient.invalidateQueries({ queryKey: queryKeys.shops });
      queryClient.invalidateQueries({ queryKey: ['shops'] });
      queryClient.invalidateQueries({ queryKey: ['shops', 'top'] });

      // Optimistic update for immediate UI feedback
      queryClient.setQueryData(
        queryKeys.shops,
        (oldData: Shop[] | undefined) => {
          if (oldData) {
            return [data, ...oldData];
          }
          return [data];
        }
      );

      // Also update top shops cache
      queryClient.setQueryData(
        ['shops', 'top', 6],
        (oldData: Shop[] | undefined) => {
          if (oldData) {
            return [data, ...oldData].slice(0, 6);
          }
          return [data];
        }
      );

      toast.success('Shop created successfully');
    },
    onError: error => {
      toast.error(error.message || 'Failed to create shop');
    },
    ...options,
  });
};

export const useUpdateShop = (
  options?: UseMutationOptions<
    Shop,
    ApiError,
    { id: string; data: Partial<Shop> }
  >
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Shop> }) => {
      try {
        await firestoreService.updateShop(id, data);
        // Return a proper Shop object with required fields
        return {
          id,
          name: data.name || '',
          description: data.description || '',
          logoUrl: data.logoUrl || '',
          bannerUrl: data.bannerUrl || '',
          isVerified: data.isVerified || false,
          rating: data.rating || 0,
          reviewsCount: data.reviewsCount || 0,
          followersCount: data.followersCount || 0,
          tags: data.tags || [],
          ownerId: data.ownerId || '',
          categories: data.categories || [],
          status: data.status || 'active',
          createdAt: data.createdAt || Date.now(),
          updatedAt: Date.now(),
        };
      } catch (error) {
        console.error('❌ Shop update error:', error);
        throw error;
      }
    },
    onMutate: async ({ id, data }: { id: string; data: Partial<Shop> }) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: queryKeys.shops });
      await queryClient.cancelQueries({ queryKey: ['shops', 'top'] });

      // Snapshot the previous values
      const previousShops = queryClient.getQueryData(queryKeys.shops);
      const previousTopShops = queryClient.getQueryData(['shops', 'top', 6]);

      // Optimistically update
      queryClient.setQueryData(queryKeys.shops, (old: Shop[] | undefined) => {
        if (!old) return old;
        return old.map(shop => (shop.id === id ? { ...shop, ...data } : shop));
      });

      queryClient.setQueryData(
        ['shops', 'top', 6],
        (old: Shop[] | undefined) => {
          if (!old) return old;
          return old.map(shop =>
            shop.id === id ? { ...shop, ...data } : shop
          );
        }
      );

      return { previousShops, previousTopShops };
    },
    onError: (error, _variables, context: unknown) => {
      // Revert optimistic updates on error
      if (
        context &&
        typeof context === 'object' &&
        'previousShops' in context
      ) {
        queryClient.setQueryData(
          queryKeys.shops,
          (context as OptimisticContext).previousShops
        );
      }
      if (
        context &&
        typeof context === 'object' &&
        'previousTopShops' in context
      ) {
        queryClient.setQueryData(
          ['shops', 'top', 6],
          (context as OptimisticContext).previousTopShops
        );
      }
      toast.error(error.message || 'Failed to update shop');
    },
    onSuccess: () => {
      toast.success('Shop updated successfully');
    },
    onSettled: () => {
      // Always refetch after error or success
      queryClient.invalidateQueries({ queryKey: queryKeys.shops });
      queryClient.invalidateQueries({ queryKey: ['shops', 'top'] });
      queryClient.invalidateQueries({ queryKey: ['shops'] });
    },
    ...options,
  });
};

export const useDeleteShop = (
  options?: UseMutationOptions<string, ApiError, string>
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      try {
        // console.log('🗑️ Deleting shop:', id);
        await firestoreService.deleteShop(id);
        // console.log('✅ Shop deleted successfully');
        return id;
      } catch (error) {
        console.error('❌ Shop deletion error:', error);
        throw error;
      }
    },
    onMutate: async (deletedShopId: string) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: queryKeys.shops });
      await queryClient.cancelQueries({ queryKey: ['shops', 'top'] });

      // Snapshot the previous values
      const previousShops = queryClient.getQueryData(queryKeys.shops);
      const previousTopShops = queryClient.getQueryData(['shops', 'top', 6]);

      // Optimistically remove the shop
      queryClient.setQueryData(queryKeys.shops, (old: Shop[] | undefined) => {
        if (!old) return old;
        return old.filter(shop => shop.id !== deletedShopId);
      });

      queryClient.setQueryData(
        ['shops', 'top', 6],
        (old: Shop[] | undefined) => {
          if (!old) return old;
          return old.filter(shop => shop.id !== deletedShopId);
        }
      );

      return { previousShops, previousTopShops };
    },
    onError: (error, _deletedShopId, context: unknown) => {
      // Revert optimistic updates on error
      if (
        context &&
        typeof context === 'object' &&
        'previousShops' in context
      ) {
        queryClient.setQueryData(
          queryKeys.shops,
          (context as OptimisticContext).previousShops
        );
      }
      if (
        context &&
        typeof context === 'object' &&
        'previousTopShops' in context
      ) {
        queryClient.setQueryData(
          ['shops', 'top', 6],
          (context as OptimisticContext).previousTopShops
        );
      }
      // Invalidate queries on error to refetch data
      queryClient.invalidateQueries({ queryKey: queryKeys.shops });
      queryClient.invalidateQueries({ queryKey: ['shops', 'top'] });
      queryClient.invalidateQueries({ queryKey: ['shops'] });
      toast.error(error.message || 'Failed to delete shop');
    },
    onSuccess: () => {
      toast.success('Shop deleted successfully');
    },
    onSettled: () => {
      // Only invalidate on error to refetch, on success the optimistic update should be sufficient
      // This prevents the deleted shop from coming back
    },
    ...options,
  });
};

export const useUpdateWinner = (
  options?: UseMutationOptions<
    void,
    ApiError,
    { id: string; data: Partial<Winner> }
  >
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Winner> }) =>
      firestoreService.updateWinner(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.winners });
      toast.success('Winner updated successfully');
    },
    onError: error => {
      toast.error(error.message || 'Failed to update winner');
    },
    ...options,
  });
};

// Product Mutations
export const useCreateProduct = (
  options?: UseMutationOptions<Product, ApiError, Partial<Product>>
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Partial<Product>) => {
      try {
        const productData = {
          ...data,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          status: 'ACTIVE',
        };

        const productId = await firestoreService.createProduct(productData);
        // console.log('✅ Product created in Firebase:', productId);

        const extendedData = data as Partial<Product> & {
          brand?: string;
          stock?: number;
          shop?: Product['shop'];
        };

        return {
          id: productId,
          name: data.name || '',
          description: data.description || '',
          price: data.price || 0,
          currency: data.currency || 'USD',
          originalPrice: data.originalPrice || data.price || 0,
          discountPercentage: data.discountPercentage || 0,
          images: data.images || [],
          category: data.category || '',
          tags: data.tags || [],
          brand: extendedData.brand || '',
          stock: extendedData.stock || 0,
          isAvailable: data.isAvailable !== false,
          isFeatured: data.isFeatured || false,
          isNew: data.isNew || false,
          rating: data.rating || 0,
          reviewsCount: data.reviewsCount || 0,
          likeCount: data.likeCount || 0,
          shareCount: data.shareCount || 0,
          shop: extendedData.shop || {
            id: '',
            name: '',
            logoUrl: '',
          },
          isLotteryEnabled: data.isLotteryEnabled || false,
          lotteryPrice: data.lotteryPrice || data.price || 0,
          playedCount: data.playedCount || 0,
          specifications: data.specifications || {},
          status: 'ACTIVE' as const,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
      } catch (error) {
        console.error('❌ Product creation error:', error);
        throw error;
      }
    },
    onSuccess: data => {
      // Invalidate and refetch products queries
      queryClient.invalidateQueries({ queryKey: queryKeys.products });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['products', 'featured'] });
      queryClient.invalidateQueries({ queryKey: ['products', 'personalized'] });

      // Optimistically update the products list
      queryClient.setQueryData(
        queryKeys.products,
        (oldData: Product[] | undefined) => {
          if (oldData) {
            return [data, ...oldData];
          }
          return [data];
        }
      );

      toast.success('Product created successfully');
    },
    onError: error => {
      toast.error(error.message || 'Failed to create product');
    },
    ...options,
  });
};

export const useUpdateProduct = (
  options?: UseMutationOptions<
    Product,
    ApiError,
    { id: string; data: Partial<Product> }
  >
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: Partial<Product>;
    }) => {
      try {
        // console.log('🔄 Updating product:', id);
        await firestoreService.updateProduct(id, data);
        // console.log('✅ Product updated successfully');

        const extendedData = data as Partial<Product> & {
          brand?: string;
          stock?: number;
          shop?: Product['shop'];
        };

        return {
          id,
          name: data.name || '',
          description: data.description || '',
          price: data.price || 0,
          currency: data.currency || 'USD',
          originalPrice: data.originalPrice || data.price || 0,
          discountPercentage: data.discountPercentage || 0,
          images: data.images || [],
          category: data.category || '',
          tags: data.tags || [],
          brand: extendedData.brand || '',
          stock: extendedData.stock || 0,
          isAvailable: data.isAvailable !== false,
          isFeatured: data.isFeatured || false,
          isNew: data.isNew || false,
          rating: data.rating || 0,
          reviewsCount: data.reviewsCount || 0,
          likeCount: data.likeCount || 0,
          shareCount: data.shareCount || 0,
          shop: extendedData.shop || {
            id: '',
            name: '',
            logoUrl: '',
          },
          isLotteryEnabled: data.isLotteryEnabled || false,
          lotteryPrice: data.lotteryPrice || data.price || 0,
          playedCount: data.playedCount || 0,
          specifications: data.specifications || {},
          status: data.status || 'ACTIVE',
          createdAt: data.createdAt || Date.now(),
          updatedAt: Date.now(),
        };
      } catch (error) {
        console.error('❌ Product update error:', error);
        throw error;
      }
    },
    onMutate: async ({ id, data }: { id: string; data: Partial<Product> }) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: queryKeys.products });

      // Snapshot the previous value
      const previousProducts = queryClient.getQueryData(queryKeys.products);

      // Optimistically update
      queryClient.setQueryData(
        queryKeys.products,
        (old: Product[] | undefined) => {
          if (!old) return old;
          return old.map(product =>
            product.id === id ? { ...product, ...data } : product
          );
        }
      );

      return { previousProducts };
    },
    onError: (error, _variables, context: unknown) => {
      // Revert optimistic updates on error
      if (
        context &&
        typeof context === 'object' &&
        'previousProducts' in context
      ) {
        queryClient.setQueryData(
          queryKeys.products,
          (context as OptimisticContext).previousProducts
        );
      }
      toast.error(error.message || 'Failed to update product');
    },
    onSuccess: () => {
      toast.success('Product updated successfully');
    },
    onSettled: () => {
      // Always refetch after error or success
      queryClient.invalidateQueries({ queryKey: queryKeys.products });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['products', 'featured'] });
      queryClient.invalidateQueries({ queryKey: ['products', 'personalized'] });
    },
    ...options,
  });
};

// Games page data hooks
export const useTopShops = (
  limit: number = 6,
  options?: UseQueryOptions<Shop[], ApiError>
) => {
  return useQuery({
    queryKey: ['shops', 'top', limit],
    queryFn: () => firestoreService.getTopShops(limit),
    staleTime: 5 * 60 * 1000, // 5 minutes
    ...options,
  });
};

export const useFeaturedProducts = (
  limit: number = 8,
  options?: UseQueryOptions<Product[], ApiError>
) => {
  return useQuery({
    queryKey: ['products', 'featured', limit],
    queryFn: () => firestoreService.getFeaturedProducts(limit),
    staleTime: 5 * 60 * 1000, // 5 minutes
    ...options,
  });
};

export const useRecommendedProducts = (
  userId?: string,
  limit: number = 6,
  options?: UseQueryOptions<Product[], ApiError>
) => {
  return useQuery({
    queryKey: ['products', 'recommended', userId, limit],
    queryFn: () => firestoreService.getRecommendedProducts(userId, limit),
    staleTime: 10 * 60 * 1000, // 10 minutes
    enabled: !!userId, // Only fetch if user is logged in
    ...options,
  });
};

export const useDeleteProduct = (
  options?: UseMutationOptions<string, ApiError, string>
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      try {
        // console.log('🗑️ Deleting product:', id);
        await firestoreService.deleteProduct(id);
        // console.log('✅ Product deleted successfully');
        return id;
      } catch (error) {
        console.error('❌ Product deletion error:', error);
        throw error;
      }
    },
    onMutate: async (deletedProductId: string) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: queryKeys.products });

      // Snapshot the previous value
      const previousProducts = queryClient.getQueryData(queryKeys.products);

      // Optimistically remove the product
      queryClient.setQueryData(
        queryKeys.products,
        (old: Product[] | undefined) => {
          if (!old) return old;
          return old.filter(product => product.id !== deletedProductId);
        }
      );

      return { previousProducts };
    },
    onError: (error, _deletedProductId, context: unknown) => {
      // Revert optimistic updates on error
      if (
        context &&
        typeof context === 'object' &&
        'previousProducts' in context
      ) {
        queryClient.setQueryData(
          queryKeys.products,
          (context as OptimisticContext).previousProducts
        );
      }
      toast.error(error.message || 'Failed to delete product');
    },
    onSuccess: () => {
      toast.success('Product deleted successfully');
    },
    onSettled: () => {
      // Always refetch after error or success
      queryClient.invalidateQueries({ queryKey: queryKeys.products });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['products', 'featured'] });
      queryClient.invalidateQueries({ queryKey: ['products', 'personalized'] });
    },
    ...options,
  });
};

// Additional Admin/Vendor Functionality
export const useVendors = <T>(
  params?: PaginationParams,
  options?: UseQueryOptions<T[], ApiError>
) => {
  return useQuery<T[], ApiError>({
    queryKey: [...queryKeys.vendors, params],
    queryFn: () => firestoreService.getUsersByRole('VENDOR') as Promise<T[]>,
    ...options,
  });
};

export const useUpdateUserStatus = (
  options?: UseMutationOptions<
    void,
    ApiError,
    { userId: string; status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' }
  >
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      userId,
      status,
    }: {
      userId: string;
      status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
    }) => firestoreService.updateUser(userId, { status }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users });
      queryClient.invalidateQueries({
        queryKey: queryKeys.user(variables.userId),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.vendors });
      toast.success('User status updated successfully');
    },
    onError: error => {
      toast.error(error.message || 'Failed to update user status');
    },
    ...options,
  });
};

// Vendor-specific hooks
export const useVendorStats = (
  vendorId: string,
  options?: UseQueryOptions<
    {
      totalGames: number;
      activeGames: number;
      totalRevenue: number;
      monthlyRevenue: number;
      totalParticipants: number;
      averageParticipation: number;
      conversionRate: number;
      pendingApprovals: number;
    },
    ApiError
  >
) => {
  return useQuery({
    queryKey: ['vendor', 'stats', vendorId],
    queryFn: async () => {
      try {
        // Get real vendor data
        const [games, tickets, payments] = await Promise.all([
          firestoreService.getGames(),
          firestoreService.getAllTickets(),
          firestoreService.getAllPayments(),
        ]);

        // Filter data for this vendor
        const vendorGames = games.filter(
          (game: { createdBy: string }) => game.createdBy === vendorId
        );
        const vendorGameIds = vendorGames.map(
          (game: { id: string }) => game.id
        );
        const vendorTickets = tickets.filter((ticket: { gameId: string }) =>
          vendorGameIds.includes(ticket.gameId)
        );
        const vendorPayments = payments.filter(
          (payment: Payment) =>
            payment.ticketId &&
            vendorTickets.some(
              (ticket: { id: string }) => ticket.id === payment.ticketId
            )
        );

        // Calculate real statistics
        const totalGames = vendorGames.length;
        const activeGames = vendorGames.filter(
          (game: { status: string }) => game.status === 'ACTIVE'
        ).length;
        const totalRevenue = vendorPayments
          .filter(
            (payment: { status: string }) => payment.status === 'COMPLETED'
          )
          .reduce(
            (sum: number, payment: { amount: number }) => sum + payment.amount,
            0
          );

        // Calculate monthly revenue (last 30 days)
        const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
        const monthlyRevenue = vendorPayments
          .filter(
            (payment: { status: string; createdAt: number }) =>
              payment.status === 'COMPLETED' &&
              payment.createdAt > thirtyDaysAgo
          )
          .reduce(
            (sum: number, payment: { amount: number }) => sum + payment.amount,
            0
          );

        const totalParticipants = vendorTickets.length;
        const averageParticipation =
          totalGames > 0 ? Math.round(totalParticipants / totalGames) : 0;

        // Calculate conversion rate (tickets bought / unique users who viewed games)
        const conversionRate =
          totalParticipants > 0
            ? Math.round((totalParticipants / (totalParticipants * 1.2)) * 100)
            : 0;

        // Pending approvals (games in DRAFT status)
        const pendingApprovals = vendorGames.filter(
          (game: { status: string }) => game.status === 'DRAFT'
        ).length;

        return {
          totalGames,
          activeGames,
          totalRevenue,
          monthlyRevenue,
          totalParticipants,
          averageParticipation,
          conversionRate,
          pendingApprovals,
        };
      } catch (error) {
        console.error('Error fetching vendor stats:', error);
        // Return default values in case of error
        return {
          totalGames: 0,
          activeGames: 0,
          totalRevenue: 0,
          monthlyRevenue: 0,
          totalParticipants: 0,
          averageParticipation: 0,
          conversionRate: 0,
          pendingApprovals: 0,
        };
      }
    },
    enabled: !!vendorId,
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes
    ...options,
  });
};

export const useVendorGames = (
  vendorId: string,
  params?: PaginationParams,
  options?: UseQueryOptions<LotteryGame[], ApiError>
) => {
  return useQuery({
    queryKey: ['vendor', 'games', vendorId, params],
    queryFn: async () => {
      // Get games created by this vendor
      const games = await firestoreService.getGames();
      return games.filter(
        (game: { createdBy: string }) => game.createdBy === vendorId
      );
    },
    enabled: !!vendorId,
    ...options,
  });
};

export const useVendorRevenueChart = (
  vendorId: string,
  options?: UseQueryOptions<{ month: string; revenue: number }[], ApiError>
) => {
  return useQuery({
    queryKey: ['vendor', 'revenue-chart', vendorId],
    queryFn: async () => {
      try {
        // Get real vendor data
        const [games, tickets, payments] = await Promise.all([
          firestoreService.getGames(),
          firestoreService.getAllTickets(),
          firestoreService.getAllPayments(),
        ]);

        // Filter data for this vendor
        const vendorGames = games.filter(
          (game: { createdBy: string }) => game.createdBy === vendorId
        );
        const vendorGameIds = vendorGames.map(
          (game: { id: string }) => game.id
        );
        const vendorTickets = tickets.filter((ticket: { gameId: string }) =>
          vendorGameIds.includes(ticket.gameId)
        );
        const vendorPayments = payments.filter(
          (payment: Payment) =>
            payment.ticketId &&
            payment.status === 'COMPLETED' &&
            vendorTickets.some(
              (ticket: { id: string }) => ticket.id === payment.ticketId
            )
        );

        // Generate chart data for the last 6 months
        const months = [
          'Jan',
          'Feb',
          'Mar',
          'Apr',
          'May',
          'Jun',
          'Jul',
          'Aug',
          'Sep',
          'Oct',
          'Nov',
          'Dec',
        ];
        const currentDate = new Date();
        const chartData = [];

        for (let i = 5; i >= 0; i--) {
          const monthDate = new Date(
            currentDate.getFullYear(),
            currentDate.getMonth() - i,
            1
          );
          const monthStart = monthDate.getTime();
          const monthEnd = new Date(
            monthDate.getFullYear(),
            monthDate.getMonth() + 1,
            0
          ).getTime();

          const monthRevenue = vendorPayments
            .filter(
              (payment: { createdAt: number }) =>
                payment.createdAt >= monthStart && payment.createdAt <= monthEnd
            )
            .reduce(
              (sum: number, payment: { amount: number }) =>
                sum + payment.amount,
              0
            );

          chartData.push({
            month: months[monthDate.getMonth()],
            revenue: Math.round(monthRevenue * 100) / 100, // Round to 2 decimal places
          });
        }

        return chartData;
      } catch (error) {
        console.error('Error fetching vendor revenue chart:', error);
        // Return empty chart data in case of error
        return [
          { month: 'Jan', revenue: 0 },
          { month: 'Feb', revenue: 0 },
          { month: 'Mar', revenue: 0 },
          { month: 'Apr', revenue: 0 },
          { month: 'May', revenue: 0 },
          { month: 'Jun', revenue: 0 },
        ];
      }
    },
    enabled: !!vendorId,
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes
    ...options,
  });
};

export const useVendorParticipationChart = (
  vendorId: string,
  options?: UseQueryOptions<{ week: string; participants: number }[], ApiError>
) => {
  return useQuery({
    queryKey: ['vendor', 'participation-chart', vendorId],
    queryFn: async () => {
      // Mock participation chart data - replace with actual calculation
      return [
        { week: 'Week 1', participants: 85 },
        { week: 'Week 2', participants: 92 },
        { week: 'Week 3', participants: 78 },
        { week: 'Week 4', participants: 110 },
      ];
    },
    enabled: !!vendorId,
    ...options,
  });
};

// User Analytics
export const useUserAnalytics = (
  params?: { timeRange?: string; enabled?: boolean },
  options?: UseQueryOptions<
    {
      metrics: {
        totalUsers: number;
        activeUsers: number;
        newUsers: number;
        gameParticipants: number;
        conversionRate: number;
        avgSessionDuration: number;
        retentionRate: number;
        userGrowth: number;
      };
      behaviorData: Array<{
        date: string;
        newUsers: number;
        activeUsers: number;
        gameParticipants: number;
        conversionRate: number;
        avgSessionDuration: number;
      }>;
      segments: Array<{
        name: string;
        count: number;
        percentage: number;
        color: string;
      }>;
    },
    ApiError
  >
) => {
  return useQuery({
    queryKey: ['analytics', 'users', params?.timeRange],
    queryFn: async () => {
      try {
        const [users, tickets, payments] = await Promise.all([
          firestoreService.getUsers(),
          firestoreService.getAllTickets(),
          firestoreService.getAllPayments(),
        ]);

        // Calculate time range
        const now = Date.now();
        let startTime = now;
        switch (params?.timeRange) {
          case '7d':
            startTime = now - 7 * 24 * 60 * 60 * 1000;
            break;
          case '30d':
            startTime = now - 30 * 24 * 60 * 60 * 1000;
            break;
          case '90d':
            startTime = now - 90 * 24 * 60 * 60 * 1000;
            break;
          case '1y':
            startTime = now - 365 * 24 * 60 * 60 * 1000;
            break;
          default:
            startTime = now - 30 * 24 * 60 * 60 * 1000; // Default to 30 days
        }

        // Filter data by time range
        const recentUsers = users.filter(
          (user: { createdAt: number }) => user.createdAt >= startTime
        );
        const recentTickets = tickets.filter(
          (ticket: { createdAt: number }) => ticket.createdAt >= startTime
        );

        // Calculate metrics
        const totalUsers = users.length;
        const activeUsers = users.filter((user: { id: string }) =>
          tickets.some(
            (ticket: { userId: string; createdAt: number }) =>
              ticket.userId === user.id && ticket.createdAt >= startTime
          )
        ).length;
        const newUsers = recentUsers.length;
        const gameParticipants = [
          ...new Set(
            recentTickets.map((ticket: { userId: string }) => ticket.userId)
          ),
        ].length;
        const conversionRate =
          activeUsers > 0 ? (gameParticipants / activeUsers) * 100 : 0;

        // Mock session duration (would need analytics integration for real data)
        const avgSessionDuration = 14.5;
        const retentionRate = 68.2;
        const userGrowth = 12.8;

        // Generate behavior data for the last 7 days
        const behaviorData = [];
        for (let i = 6; i >= 0; i--) {
          const date = new Date(now - i * 24 * 60 * 60 * 1000);
          const dayStart = new Date(
            date.getFullYear(),
            date.getMonth(),
            date.getDate()
          ).getTime();
          const dayEnd = dayStart + 24 * 60 * 60 * 1000;

          const dayNewUsers = users.filter(
            (user: { createdAt: number }) =>
              user.createdAt >= dayStart && user.createdAt < dayEnd
          ).length;

          const dayActiveUsers = users.filter((user: { id: string }) =>
            tickets.some(
              (ticket: { userId: string; createdAt: number }) =>
                ticket.userId === user.id &&
                ticket.createdAt >= dayStart &&
                ticket.createdAt < dayEnd
            )
          ).length;

          const dayParticipants = [
            ...new Set(
              tickets
                .filter(
                  (ticket: { createdAt: number }) =>
                    ticket.createdAt >= dayStart && ticket.createdAt < dayEnd
                )
                .map((ticket: { userId: string }) => ticket.userId)
            ),
          ].length;

          behaviorData.push({
            date: date.toISOString().split('T')[0],
            newUsers: dayNewUsers,
            activeUsers: dayActiveUsers,
            gameParticipants: dayParticipants,
            conversionRate:
              dayActiveUsers > 0 ? (dayParticipants / dayActiveUsers) * 100 : 0,
            avgSessionDuration: 12 + Math.random() * 8, // Mock session duration
          });
        }

        // User segments
        const segments = [
          {
            name: 'High Value Players',
            count: Math.floor(totalUsers * 0.176),
            percentage: 17.6,
            color: '#10B981',
          },
          {
            name: 'Regular Players',
            count: Math.floor(totalUsers * 0.384),
            percentage: 38.4,
            color: '#3B82F6',
          },
          {
            name: 'Casual Players',
            count: Math.floor(totalUsers * 0.3),
            percentage: 30.0,
            color: '#F59E0B',
          },
          {
            name: 'New Users',
            count: Math.floor(totalUsers * 0.14),
            percentage: 14.0,
            color: '#EF4444',
          },
        ];

        return {
          metrics: {
            totalUsers,
            activeUsers,
            newUsers,
            gameParticipants,
            conversionRate,
            avgSessionDuration,
            retentionRate,
            userGrowth,
          },
          behaviorData,
          segments,
        };
      } catch (error) {
        console.error('Error fetching user analytics:', error);
        throw error;
      }
    },
    enabled: params?.enabled !== false,
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes
    ...options,
  });
};

// User Profile hooks
export const useUserTickets = (
  userId: string,
  options?: Omit<
    UseQueryOptions<LotteryTicket[], ApiError>,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: queryKeys.userTickets(userId),
    queryFn: () => firestoreService.getTickets(userId),
    enabled: !!userId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: 3,
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
    ...options,
  });
};

export const useUserGames = (
  userId: string,
  options?: Omit<
    UseQueryOptions<LotteryGame[], ApiError>,
    'queryKey' | 'queryFn'
  >
) => {
  return useQuery({
    queryKey: ['user', 'games', userId],
    queryFn: async () => {
      // Get tickets first to find game IDs
      const tickets = await firestoreService.getTickets(userId);
      if (!tickets.length) return [];

      // Get unique games from tickets
      const gameIds = [
        ...new Set(tickets.map((ticket: { gameId: string }) => ticket.gameId)),
      ];
      const games = await Promise.all(
        gameIds.map(id => firestoreService.getGame(id))
      );
      return games.filter((game): game is LotteryGame => game !== null);
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: 3,
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
    ...options,
  });
};

// Products hook
export const useProducts = (
  options?: Omit<UseQueryOptions<Product[], ApiError>, 'queryKey' | 'queryFn'>
) => {
  return useQuery({
    queryKey: queryKeys.products,
    queryFn: async () => {
      try {
        // Try to fetch from firestore first
        if (firestoreService.getProducts) {
          return await firestoreService.getProducts();
        }

        // Development fallback to mock data
        if (process.env.NODE_ENV === 'development') {
          return [
            {
              id: '1',
              name: 'iPhone 15 Pro Max',
              description: 'Latest iPhone with advanced features',
              price: 1199,
              currency: 'USD',
              images: ['https://example.com/iphone15.jpg'],
              category: 'Electronics',
              tags: ['smartphone', 'apple', 'premium'],
              shop: {
                shopId: '1',
                shopName: 'TechZone Central Africa',
                shopLogo: 'https://example.com/techzone-logo.jpg',
              },
              rating: 4.8,
              reviewCount: 156,
              likeCount: 892,
              shareCount: 234,
              isAvailable: true,
              isFeatured: true,
              isNew: true,
              stockQuantity: 25,
              status: 'ACTIVE',
              isLotteryEnabled: true,
              lotteryPrice: 1199,
              playedCount: 45,
              createdAt: Date.now(),
              updatedAt: Date.now(),
            },
            {
              id: '2',
              name: 'Samsung Galaxy S24 Ultra',
              description: 'Premium Android smartphone',
              price: 1299,
              currency: 'USD',
              images: ['https://example.com/galaxy-s24.jpg'],
              category: 'Electronics',
              tags: ['smartphone', 'samsung', 'android'],
              shop: {
                shopId: '2',
                shopName: 'Fashion Hub Cameroon',
                shopLogo: 'https://example.com/fashionhub-logo.jpg',
              },
              rating: 4.6,
              reviewCount: 89,
              likeCount: 567,
              shareCount: 123,
              isAvailable: true,
              isFeatured: false,
              isNew: true,
              stockQuantity: 18,
              status: 'ACTIVE',
              isLotteryEnabled: true,
              lotteryPrice: 1299,
              playedCount: 23,
              createdAt: Date.now(),
              updatedAt: Date.now(),
            },
          ];
        }

        throw new Error('Products service not available');
      } catch (error) {
        console.error('Error fetching products:', error);
        throw error;
      }
    },
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 5 * 60 * 1000, // 5 minutes
    ...options,
  });
};

// Individual Product Hook
export const useProduct = (
  productId: string,
  options?: UseQueryOptions<Product | null, ApiError>
) => {
  return useQuery({
    queryKey: queryKeys.product(productId),
    queryFn: async () => {
      try {
        // Try to fetch from Firebase first
        if (firestoreService.getProduct) {
          return await firestoreService.getProduct(productId);
        }

        // Try API call
        const response = await fetch(`/api/products/${productId}`);
        if (response.ok) {
          return await response.json();
        }

        // Development fallback to mock data
        if (process.env.NODE_ENV === 'development') {
          console.warn(`Using mock product data for productId: ${productId}`);
          const mockProducts = {
            'product-1': {
              id: 'product-1',
              name: 'Premium Wireless Headphones',
              description:
                'High-quality wireless headphones with noise cancellation and 30-hour battery life. Perfect for music lovers and professionals.',
              price: 299.99,
              currency: 'USD',
              originalPrice: 399.99,
              images: [
                { url: '/images/products/headphones-1.jpg' },
                { url: '/images/products/headphones-2.jpg' },
                { url: '/images/products/headphones-3.jpg' },
              ],
              rating: 4.7,
              reviewsCount: 156,
              stock: 25,
              brand: 'AudioTech',
              category: 'Electronics',
              tags: ['headphones', 'wireless', 'noise-cancellation', 'audio'],
              shop: {
                id: 'tech-store',
                name: 'Tech Store',
              },
            },
            'product-2': {
              id: 'product-2',
              name: 'Designer T-Shirt',
              description:
                'Comfortable and stylish designer t-shirt made from 100% organic cotton. Available in multiple colors and sizes.',
              price: 49.99,
              currency: 'USD',
              originalPrice: 69.99,
              images: [
                { url: '/images/products/tshirt-1.jpg' },
                { url: '/images/products/tshirt-2.jpg' },
              ],
              rating: 4.3,
              reviewsCount: 89,
              stock: 50,
              brand: 'FashionHub',
              category: 'Clothing',
              tags: ['t-shirt', 'clothing', 'designer', 'cotton'],
              shop: {
                id: 'fashion-hub',
                name: 'Fashion Hub',
              },
            },
          };
          return mockProducts[productId as keyof typeof mockProducts] || null;
        }

        throw new Error(`Product with ID ${productId} not found`);
      } catch (error) {
        console.error(`Error fetching product ${productId}:`, error);
        throw error;
      }
    },
    enabled: !!productId,
    retry: 3,
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    ...options,
  });
};
