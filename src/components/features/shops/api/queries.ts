import { db } from '@/lib/firebase/config';
import { apiLogger } from '@/lib/utils/logger';
import { useQuery } from '@tanstack/react-query';
import {
  collection,
  doc,
  limit as firestoreLimit,
  getDoc,
  getDocs,
  query,
  where,
} from 'firebase/firestore';
import { Product, Shop } from '../../../../types';
import { mockProducts } from './data';
import {
  MarketplaceStats,
  MarketplaceTrends,
  ProductPerformanceData,
  ShopsPerformanceData,
  VendorBanner,
} from './types';

// Development environment check
const isDev = process.env.NODE_ENV === 'development';

// Simple delay for realistic UX

// Simulate API delays for realistic UX
const simulateDelay = (ms: number = 300) =>
  new Promise(resolve => setTimeout(resolve, ms));

// Shop queries
export const useShops = (params?: {
  limit?: number;
  category?: string;
  search?: string;
}) => {
  return useQuery({
    queryKey: ['shops', params],
    queryFn: async (): Promise<Shop[]> => {
      try {
        // First try to fetch from Firebase
        const shopsQuery = query(
          collection(db, 'shops'),
          where('status', '==', 'active'),
          firestoreLimit(params?.limit || 50)
        );

        const snapshot = await getDocs(shopsQuery);
        let firebaseShops = snapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            ...data,
          };
        }) as any[];

        // Calculate actual product counts and ratings for each shop
        const shopsWithEnhancedData = await Promise.all(
          firebaseShops.map(async (shop: any) => {
            try {
              // Simple approach: Query products by shop.id and count them
              const productsQuery = query(
                collection(db, 'products'),
                where('shop.id', '==', shop.id),
                where('status', '==', 'ACTIVE')
              );
              const productsSnapshot = await getDocs(productsQuery);
              const actualProductsCount = productsSnapshot.size;

              // Query reviews collection to get actual rating data
              const reviewsQuery = query(
                collection(db, 'reviews'),
                where('shopId', '==', shop.id),
                where('type', '==', 'SHOP'),
                where('moderationStatus', '==', 'APPROVED')
              );

              const reviewsSnapshot = await getDocs(reviewsQuery);
              const reviews = reviewsSnapshot.docs.map(doc => doc.data());

              // Calculate actual rating and review count
              let actualRating = 0;
              let actualReviewsCount = reviews.length;

              if (actualReviewsCount > 0) {
                const totalRating = reviews.reduce(
                  (sum: number, review: any) => sum + (review.rating || 0),
                  0
                );
                actualRating = totalRating / actualReviewsCount;
              }

              return {
                ...shop,
                productsCount: actualProductsCount,
                rating: actualRating,
                reviewsCount: actualReviewsCount,
              };
            } catch (error) {
              // If queries fail, use stored values as fallback
              return {
                ...shop,
                productsCount: shop.productsCount || shop.productCount || 0,
                rating: shop.rating || 0,
                reviewsCount: shop.reviewsCount || shop.reviewCount || 0,
              };
            }
          })
        );

        // Normalize Firebase shop data to match expected Shop structure
        const normalizedShops = shopsWithEnhancedData.map(
          (shop: any): Shop => ({
            id: shop.id,
            name: shop.name || '',
            description: shop.description || '',
            logoUrl: shop.logoUrl || shop.logo,
            bannerUrl: shop.bannerUrl || shop.banner,
            status: shop.status || 'active',
            isVerified: shop.isVerified || false,
            rating: shop.rating || 0,
            reviewsCount: shop.reviewsCount || shop.reviewCount || 0,
            followersCount: shop.followersCount || shop.followerCount || 0,
            productsCount: shop.productsCount || 0,
            ordersCount: shop.ordersCount || 0,
            totalRevenue: shop.totalRevenue || 0,
            averageResponseTime: shop.averageResponseTime || '24h',
            contactInfo: {
              email: shop.contactInfo?.email || shop.email || '',
              phone: shop.contactInfo?.phone || shop.phone || '',
              website: shop.contactInfo?.website || shop.website || '',
            },
            categories:
              shop.categories ||
              (shop.category ? [shop.category] : ['General']),
            tags: shop.tags || [],
            ownerId: shop.ownerId || '',
            banners: shop.banners || [],
            totalGames: shop.totalGames || 0,
            activeGamesCount: shop.activeGamesCount || 0,
            totalSales: shop.totalSales || 0,
            isTopShop: shop.isTopShop || false,
            lastActiveAt: shop.lastActiveAt || Date.now(),
            viewCount: shop.viewCount || 0,
            createdAt: shop.createdAt || Date.now(),
            updatedAt: shop.updatedAt || Date.now(),
          })
        );

        // Use only Firebase data (no mock data)
        const allShops = normalizedShops;

        // Apply filters
        let filteredShops = allShops;

        if (params?.category && params.category !== 'all') {
          filteredShops = filteredShops.filter(shop => {
            return shop.categories.includes(params.category!);
          });
        }

        if (params?.search) {
          const searchTerm = params.search.toLowerCase();
          filteredShops = filteredShops.filter(
            shop =>
              shop.name.toLowerCase().includes(searchTerm) ||
              shop.description.toLowerCase().includes(searchTerm) ||
              (shop.tags &&
                shop.tags.some((tag: string) =>
                  tag.toLowerCase().includes(searchTerm)
                ))
          );
        }

        if (params?.limit) {
          filteredShops = filteredShops.slice(0, params.limit);
        }

        // apiLogger.log('🎯 Final shops for shops page:', filteredShops.map(s => ({ id: s.id, name: s.name, logoUrl: s.logoUrl, bannerUrl: s.bannerUrl })));
        return filteredShops;
      } catch (error) {
        apiLogger.error('❌ Shops query error:', error);
        // No mock fallback on shops page
        return [];
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
};

export const useShop = (shopId: string) => {
  return useQuery({
    queryKey: ['shop', shopId],
    queryFn: async (): Promise<Shop | null> => {
      await simulateDelay();

      // if (isDev) {
      //   const mockShop = mockShops.find(shop => shop.id === shopId);
      //   if (mockShop) {
      //     apiLogger.log('🏪 Using mock shop data:', mockShop);
      //     return mockShop;
      //   }
      // }

      // Production API call
      const response = await fetch(`/api/shops/${shopId}`);

      if (!response.ok) {
        if (response.status === 404) return null;
        throw new Error('Failed to fetch shop');
      }

      const data = await response.json();
      if (!data.success || !data.data) return null;

      // Normalize the shop data to ensure consistent structure
      const shop = data.data;

      return {
        id: shop.id,
        name: shop.name || '',
        description: shop.description || '',
        logoUrl: shop.logoUrl || shop.logo,
        bannerUrl: shop.bannerUrl || shop.banner,
        status: shop.status || 'active',
        isVerified: shop.isVerified || false,
        rating: shop.rating || 0,
        reviewsCount: shop.reviewsCount || shop.reviewCount || 0,
        followersCount: shop.followersCount || shop.followerCount || 0,
        productsCount:
          shop.productsCount ||
          shop.productCount ||
          shop.productIds?.length ||
          0,
        ordersCount: shop.ordersCount || 0,
        totalRevenue: shop.totalRevenue || 0,
        contactPhone: shop.contactPhone || '',
        contactEmail: shop.contactEmail || '',
        website: shop.website || '',
        averageResponseTime: shop.averageResponseTime || '24h',
        contactInfo: {
          email: shop.contactInfo?.email || shop.email || '',
          phone: shop.contactInfo?.phone || shop.phone || '',
          website: shop.contactInfo?.website || shop.website || '',
        },
        categories:
          shop.categories || (shop.category ? [shop.category] : ['General']),
        tags: shop.tags || [],
        ownerId: shop.ownerId || '',
        banners: shop.banners || [],
        totalGames: shop.totalGames || 0,
        activeGamesCount: shop.activeGamesCount || 0,
        totalSales: shop.totalSales || 0,
        isTopShop: shop.isTopShop || false,
        lastActiveAt: shop.lastActiveAt || Date.now(),
        viewCount: shop.viewCount || 0,
        createdAt: shop.createdAt || Date.now(),
        updatedAt: shop.updatedAt || Date.now(),
      };
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    enabled: !!shopId,
  });
};

export const useTopShops = (limit: number = 6) => {
  return useQuery({
    queryKey: ['shops', 'top', limit],
    queryFn: async (): Promise<Shop[]> => {
      try {
        // Simple query: get active shops from Firebase
        const shopsQuery = query(
          collection(db, 'shops'),
          where('status', '==', 'active'),
          firestoreLimit(limit * 2)
        );

        const snapshot = await getDocs(shopsQuery);
        const firebaseShops = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        })) as Shop[];

        // Calculate actual product counts and ratings for each shop
        const shopsWithEnhancedData = await Promise.all(
          firebaseShops.map(async (shop: any) => {
            try {
              // Simple approach: Query products by shop.id and count them
              const productsQuery = query(
                collection(db, 'products'),
                where('shop.id', '==', shop.id),
                where('status', '==', 'ACTIVE')
              );
              const productsSnapshot = await getDocs(productsQuery);
              const actualProductsCount = productsSnapshot.size;

              // Query reviews collection to get actual rating data
              const reviewsQuery = query(
                collection(db, 'reviews'),
                where('shopId', '==', shop.id),
                where('type', '==', 'SHOP'),
                where('moderationStatus', '==', 'APPROVED')
              );

              const reviewsSnapshot = await getDocs(reviewsQuery);
              const reviews = reviewsSnapshot.docs.map(doc => doc.data());

              // Calculate actual rating and review count
              let actualRating = 0;
              let actualReviewsCount = reviews.length;

              if (actualReviewsCount > 0) {
                const totalRating = reviews.reduce(
                  (sum: number, review: any) => sum + (review.rating || 0),
                  0
                );
                actualRating = totalRating / actualReviewsCount;
              }

              return {
                ...shop,
                productsCount: actualProductsCount,
                rating: actualRating,
                reviewsCount: actualReviewsCount,
              };
            } catch (error) {
              // If queries fail, use stored values as fallback
              return {
                ...shop,
                productsCount: shop.productsCount || shop.productCount || 0,
                rating: shop.rating || 0,
                reviewsCount: shop.reviewsCount || shop.reviewCount || 0,
              };
            }
          })
        );

        // Normalize Firebase shop data to match expected Shop structure
        const normalizedShops = shopsWithEnhancedData.map(
          (shop: any): Shop => ({
            id: shop.id,
            name: shop.name || '',
            description: shop.description || '',
            logoUrl: shop.logoUrl || shop.logo,
            bannerUrl: shop.bannerUrl || shop.banner,
            status: shop.status || 'active',
            isVerified: shop.isVerified || false,
            rating: shop.rating || 0,
            reviewsCount: shop.reviewsCount || shop.reviewCount || 0,
            followersCount: shop.followersCount || shop.followerCount || 0,
            productsCount: shop.productsCount || 0,
            ordersCount: shop.ordersCount || 0,
            totalRevenue: shop.totalRevenue || 0,
            averageResponseTime: shop.averageResponseTime || '24h',
            contactInfo: {
              email: shop.contactInfo?.email || shop.email || '',
              phone: shop.contactInfo?.phone || shop.phone || '',
              website: shop.contactInfo?.website || shop.website || '',
            },
            categories:
              shop.categories ||
              (shop.category ? [shop.category] : ['General']),
            tags: shop.tags || [],
            ownerId: shop.ownerId || '',
            banners: shop.banners || [],
            totalGames: shop.totalGames || 0,
            activeGamesCount: shop.activeGamesCount || 0,
            totalSales: shop.totalSales || 0,
            isTopShop: shop.isTopShop || false,
            lastActiveAt: shop.lastActiveAt || Date.now(),
            viewCount: shop.viewCount || 0,
            createdAt: shop.createdAt || Date.now(),
            updatedAt: shop.updatedAt || Date.now(),
          })
        );

        // Use only Firebase data - no mock data
        const allShops = normalizedShops
          .filter(
            shop => shop.status === 'active' && shop.name && shop.description
          )
          .sort((a, b) => {
            const scoreA =
              (a.followersCount || 0) +
              (a.rating || 0) * 10 +
              (a.isVerified ? 100 : 0) +
              (a.productsCount || 0) * 2; // Add product count to scoring
            const scoreB =
              (b.followersCount || 0) +
              (b.rating || 0) * 10 +
              (b.isVerified ? 100 : 0) +
              (b.productsCount || 0) * 2; // Add product count to scoring
            return scoreB - scoreA;
          })
          .slice(0, limit);

        return allShops;
      } catch (error) {
        // Simple fallback
        return [];
      }
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
};

// Product queries
export const useShopsProducts = (params?: {
  shopId?: string;
  category?: string;
  featured?: boolean;
  limit?: number;
  search?: string;
  sortBy?: 'newest' | 'price-low' | 'price-high' | 'popular' | 'rating';
}) => {
  return useQuery({
    queryKey: ['products', params],
    queryFn: async (): Promise<Product[]> => {
      try {
        // If shopId is provided, use the dedicated shop products API for better filtering
        if (params?.shopId) {
          const searchParams = new URLSearchParams();
          if (params.search) searchParams.set('search', params.search);
          if (params.category) searchParams.set('category', params.category);
          if (params.featured) searchParams.set('featured', 'true');
          if (params.sortBy) searchParams.set('sortBy', params.sortBy);
          if (params.limit) searchParams.set('limit', params.limit.toString());

          const response = await fetch(
            `/api/shops/${params.shopId}/products?${searchParams}`
          );

          if (!response.ok) {
            throw new Error('Failed to fetch shop products');
          }

          const result = await response.json();
          return result.data || [];
        }

        // For general product queries (no specific shop), use Firebase directly
        let constraints: any[] = [where('status', '==', 'ACTIVE')];

        if (params?.category) {
          constraints.push(where('category', '==', params.category));
        }

        if (params?.featured) {
          constraints.push(where('isFeatured', '==', true));
        }

        const productsQuery = query(
          collection(db, 'products'),
          ...constraints,
          firestoreLimit(params?.limit ? params.limit * 2 : 50)
        );

        const snapshot = await getDocs(productsQuery);
        let firebaseProducts = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        })) as Product[];

        // Use only Firebase data for production, combine with mock data for development
        let filteredProducts = isDev
          ? [...firebaseProducts, ...mockProducts].filter(
              (product, index, self) =>
                index === self.findIndex(p => p.id === product.id)
            )
          : firebaseProducts;

        // Search filter
        if (params?.search) {
          const searchTerm = params.search.toLowerCase();
          filteredProducts = filteredProducts.filter(
            product =>
              product.name.toLowerCase().includes(searchTerm) ||
              product.description.toLowerCase().includes(searchTerm) ||
              product.tags.some(tag => tag.toLowerCase().includes(searchTerm))
          );
        }

        // Sort products
        if (params?.sortBy) {
          switch (params.sortBy) {
            case 'newest':
              filteredProducts.sort(
                (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
              );
              break;
            case 'price-low':
              filteredProducts.sort((a, b) => a.price - b.price);
              break;
            case 'price-high':
              filteredProducts.sort((a, b) => b.price - a.price);
              break;
            case 'popular':
              filteredProducts.sort(
                (a, b) => (b.playedCount || 0) - (a.playedCount || 0)
              );
              break;
            case 'rating':
              filteredProducts.sort(
                (a, b) => (b.rating || 0) - (a.rating || 0)
              );
              break;
          }
        }

        return filteredProducts.slice(0, params?.limit || 50);
      } catch (error) {
        apiLogger.error('❌ Products query error:', error);

        // In production, return empty array when Firebase fails
        return [];
      }
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
};

export const useProduct = (productId: string) => {
  return useQuery({
    queryKey: ['product', productId],
    queryFn: async (): Promise<Product | null> => {
      await simulateDelay();

      try {
        // Direct Firebase document lookup (more efficient)
        const productRef = doc(db, 'products', productId);
        const productDoc = await getDoc(productRef);

        if (productDoc.exists()) {
          const productData = {
            id: productDoc.id,
            ...productDoc.data(),
          } as Product;
          return productData;
        }

        // Fallback to API call if document doesn't exist in Firebase
        const response = await fetch(`/api/products/${productId}`);

        if (!response.ok) {
          if (response.status === 404) return null;
          throw new Error('Failed to fetch product');
        }

        return response.json();
      } catch (error) {
        apiLogger.error('Error fetching product:', error);

        // Final fallback to API call
        try {
          const response = await fetch(`/api/products/${productId}`);
          if (!response.ok) {
            if (response.status === 404) return null;
            throw new Error('Failed to fetch product');
          }
          return response.json();
        } catch (apiError) {
          apiLogger.error('API fallback also failed:', apiError);
          return null;
        }
      }
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    enabled: !!productId,
  });
};

export const useFeaturedProducts = (limit: number = 8) => {
  return useQuery({
    queryKey: ['products', 'featured', limit],
    queryFn: async (): Promise<Product[]> => {
      try {
        // Simple query: get featured products from Firebase
        const productsQuery = query(
          collection(db, 'products'),
          where('status', '==', 'ACTIVE'),
          where('isFeatured', '==', true),
          firestoreLimit(limit * 2)
        );

        const snapshot = await getDocs(productsQuery);
        const firebaseProducts = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        })) as Product[];

        // apiLogger.log('📥 Fetched featured products from Firebase:', firebaseProducts.length);
        // Use only Firebase data - no mock data
        const allProducts = firebaseProducts
          .filter(product => product.status === 'ACTIVE' && product.isAvailable)
          .sort((a, b) => {
            // Simple scoring: featured + new + rating
            const scoreA =
              (a.isFeatured ? 100 : 0) +
              (a.isNew ? 50 : 0) +
              (a.rating || 0) * 10;
            const scoreB =
              (b.isFeatured ? 100 : 0) +
              (b.isNew ? 50 : 0) +
              (b.rating || 0) * 10;
            return scoreB - scoreA;
          })
          .slice(0, limit);

        return allProducts;
      } catch (error) {
        apiLogger.error('❌ Featured products query error:', error);

        // In production, return empty array when Firebase fails
        return [];
      }
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
};

export const usePersonalizedProducts = (userId: string, limit: number = 8) => {
  return useQuery({
    queryKey: ['products', 'personalized', userId, limit],
    queryFn: async (): Promise<Product[]> => {
      try {
        // Simple query: get available products from Firebase
        const productsQuery = query(
          collection(db, 'products'),
          where('status', '==', 'ACTIVE'),
          where('isAvailable', '==', true),
          firestoreLimit(limit * 3)
        );

        const snapshot = await getDocs(productsQuery);
        const firebaseProducts = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        })) as Product[];

        // apiLogger.log('📥 Fetched products for personalization:', firebaseProducts.length);
        // Use only Firebase data for production, combine with mock data for development
        const allProducts = (
          isDev
            ? [...firebaseProducts, ...mockProducts].filter(
                (product, index, self) =>
                  index === self.findIndex(p => p.id === product.id)
              )
            : firebaseProducts
        )
          .filter(product => product.status === 'ACTIVE' && product.isAvailable)
          .sort((a, b) => {
            // Simple scoring: new + popular + rating
            const scoreA =
              (a.isNew ? 50 : 0) +
              (a.playedCount || 0) * 0.1 +
              (a.rating || 0) * 10;
            const scoreB =
              (b.isNew ? 50 : 0) +
              (b.playedCount || 0) * 0.1 +
              (b.rating || 0) * 10;
            return scoreB - scoreA;
          })
          .slice(0, limit);

        return allProducts;
      } catch (error) {
        apiLogger.error('❌ Personalized products query error:', error);

        // Simple fallback: new + popular products
        return mockProducts
          .filter(p => p.isNew || p.playedCount > 100)
          .sort((a, b) => (b.playedCount || 0) - (a.playedCount || 0))
          .slice(0, limit);
      }
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    enabled: !!userId,
  });
};

// All products query with pagination
export const useAllProducts = (params?: {
  limit?: number;
  page?: number;
  category?: string;
  search?: string;
  sortBy?: 'newest' | 'popular' | 'priceLow' | 'priceHigh' | 'rating';
}) => {
  const {
    limit = 12,
    page = 1,
    category,
    search,
    sortBy = 'newest',
  } = params || {};

  return useQuery({
    queryKey: ['products', 'all', limit, page, category, search, sortBy],
    queryFn: async (): Promise<{
      data: Product[];
      total: number;
      hasMore: boolean;
    }> => {
      try {
        // Build query constraints
        const constraints: any[] = [
          where('status', '==', 'ACTIVE'),
          where('isAvailable', '==', true),
        ];

        // Add category filter if specified
        if (category && category !== 'all') {
          constraints.push(where('category', '==', category));
        }

        // Build the query
        const productsQuery = query(
          collection(db, 'products'),
          ...constraints,
          firestoreLimit(limit * 2) // Fetch more for pagination
        );

        const snapshot = await getDocs(productsQuery);
        let firebaseProducts = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        })) as Product[];

        // Apply search filter if specified
        if (search && search.trim()) {
          const searchLower = search.toLowerCase().trim();
          firebaseProducts = firebaseProducts.filter(
            product =>
              product.name?.toLowerCase().includes(searchLower) ||
              product.description?.toLowerCase().includes(searchLower) ||
              product.category?.toLowerCase().includes(searchLower)
          );
        }

        // Apply sorting
        firebaseProducts.sort((a, b) => {
          switch (sortBy) {
            case 'popular':
              return (b.playedCount || 0) - (a.playedCount || 0);
            case 'priceLow':
              return (a.price || 0) - (b.price || 0);
            case 'priceHigh':
              return (b.price || 0) - (a.price || 0);
            case 'rating':
              return (b.rating || 0) - (a.rating || 0);
            case 'newest':
            default:
              return (b.createdAt || 0) - (a.createdAt || 0);
          }
        });

        // Pagination
        const total = firebaseProducts.length;
        const startIndex = (page - 1) * limit;
        const endIndex = startIndex + limit;
        const paginatedProducts = firebaseProducts.slice(startIndex, endIndex);
        const hasMore = endIndex < total;

        return {
          data: paginatedProducts,
          total,
          hasMore,
        };
      } catch (error) {
        apiLogger.error('❌ All products query error:', error);
        return {
          data: [],
          total: 0,
          hasMore: false,
        };
      }
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
};

// Vendor banner queries
export const useVendorBanners = (limit?: number) => {
  return useQuery({
    queryKey: ['vendor-banners', limit],
    queryFn: async (): Promise<VendorBanner[]> => {
      await simulateDelay(300);

      // Always try API first, then fallback to mock data
      try {
        // Production API call
        const response = await fetch(
          `/api/vendor-banners${limit ? `?limit=${limit}` : ''}`
        );

        if (!response.ok) {
          throw new Error(
            `API returned ${response.status}: ${response.statusText}`
          );
        }

        const result = await response.json();

        if (result.success && result.data && result.data.length > 0) {
          apiLogger.log(
            '✅ Vendor banners loaded from API:',
            result.data.length
          );
          return result.data;
        } else {
          throw new Error('No banners returned from API');
        }
      } catch (error) {
        apiLogger.error('❌ Vendor banners API error:', error);

        // Return empty array when API fails - no mock data fallback
        apiLogger.warn('⚠️ No vendor banners available');
        return [];
      }
    },
    staleTime: 10 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    retry: 2,
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 10000),
  });
};

// ===== MARKETPLACE ANALYTICS QUERIES (moved from admin feature) =====

// Mock data generators for marketplace analytics
const generateMockMarketplaceStats = (): MarketplaceStats => ({
  totalShops: 127,
  totalProducts: 1834,
  totalOrders: 5649,
  totalMarketplaceRevenue: 284750,
  totalLikes: 12459,
  totalFollows: 7823,
  totalReviews: 3456,
  averageShopRating: 4.3,
  activeShops: 98,
  pendingShopApplications: 23,
});

// Marketplace analytics queries
export const useMarketplaceStats = () => {
  return useQuery({
    queryKey: ['marketplace', 'stats'],
    queryFn: async (): Promise<MarketplaceStats> => {
      await simulateDelay();

      if (isDev) {
        return generateMockMarketplaceStats();
      }

      // Production API call
      const response = await fetch('/api/admin/marketplace/stats');
      if (!response.ok) {
        throw new Error('Failed to fetch marketplace stats');
      }
      return response.json();
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
};

export const useTopShopsPerformance = (limit: number = 10) => {
  return useQuery({
    queryKey: ['marketplace', 'shops', 'performance', limit],
    queryFn: async (): Promise<ShopsPerformanceData[]> => {
      await simulateDelay();

      // if (isDev) {
      //   return generateMockShopPerformance().slice(0, limit);
      // }

      // Production API call
      const response = await fetch(
        `/api/admin/marketplace/shops/performance?limit=${limit}`
      );
      if (!response.ok) {
        throw new Error('Failed to fetch shop performance data');
      }
      return response.json();
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
};

export const useTopProductsPerformance = (limit: number = 10) => {
  return useQuery({
    queryKey: ['marketplace', 'products', 'performance', limit],
    queryFn: async (): Promise<ProductPerformanceData[]> => {
      await simulateDelay();

      // if (isDev) {
      //   return generateMockProductPerformance().slice(0, limit);
      // }

      // Production API call
      const response = await fetch(
        `/api/admin/marketplace/products/performance?limit=${limit}`
      );
      if (!response.ok) {
        throw new Error('Failed to fetch product performance data');
      }
      return response.json();
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
};

export const useMarketplaceTrends = (days: number = 30) => {
  return useQuery({
    queryKey: ['marketplace', 'trends', days],
    queryFn: async (): Promise<MarketplaceTrends[]> => {
      await simulateDelay();

      if (isDev) {
        // Generate mock trends data
        const trends: MarketplaceTrends[] = [];
        for (let i = days - 1; i >= 0; i--) {
          const date = new Date();
          date.setDate(date.getDate() - i);
          trends.push({
            period: date.toISOString().split('T')[0],
            orders: 127 + Math.floor(Math.random() * 5),
            revenue: 280000 + Math.floor(Math.random() * 10000),
            newShops: Math.floor(Math.random() * 3),
            newProducts: Math.floor(Math.random() * 15),
            activeUsers: 450 + Math.floor(Math.random() * 50),
          });
        }
        return trends;
      }

      // Production API call
      const response = await fetch(
        `/api/admin/marketplace/trends?days=${days}`
      );
      if (!response.ok) {
        throw new Error('Failed to fetch marketplace trends');
      }
      return response.json();
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
};

// ===== CHAT QUERIES =====

// Chat messages query with real-time updates
export const useChatMessages = (shopId: string, userId: string) => {
  return useQuery({
    queryKey: ['chat', 'messages', shopId, userId],
    queryFn: async () => {
      // if (isDev) {
      //   // Mock messages for development
      //   return {
      //     messages: [
      //       {
      //         id: 'msg-1',
      //         message: 'Hello! Welcome to our shop. How can I help you today?',
      //         senderId: 'shop-assistant',
      //         receiverId: userId || 'current-user',
      //         timestamp: Date.now() - 2 * 60 * 60 * 1000,
      //         read: true,
      //         type: 'text' as const,
      //         status: 'sent' as const,
      //       },
      //       {
      //         id: 'msg-2',
      //         message:
      //           "Hi! I'm interested in the latest products. What do you recommend?",
      //         senderId: userId || 'current-user',
      //         receiverId: 'shop-assistant',
      //         timestamp: Date.now() - 1 * 60 * 60 * 1000,
      //         read: true,
      //         type: 'text' as const,
      //         status: 'sent' as const,
      //       },
      //       {
      //         id: 'msg-3',
      //         message:
      //           "Great! Let me show you our bestsellers. We have some amazing new arrivals that I think you'll love!",
      //         senderId: 'shop-assistant',
      //         receiverId: userId || 'current-user',
      //         timestamp: Date.now() - 30 * 60 * 1000,
      //         read: true,
      //         type: 'text' as const,
      //         status: 'sent' as const,
      //       },
      //     ],
      //   };
      // }

      // Production: fetch real chat messages
      const response = await fetch(
        `/api/chat/${shopId}/messages?userId=${userId}`
      );
      if (!response.ok) {
        throw new Error('Failed to fetch chat messages');
      }
      return response.json();
    },
    enabled: !!shopId && !!userId,
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval: 30 * 1000, // Poll every 30 seconds for new messages
    refetchOnWindowFocus: true,
    retry: 2,
  });
};
