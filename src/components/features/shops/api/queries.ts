import { db } from '@/lib/firebase/config';
import { useQuery } from '@tanstack/react-query';
import {
  collection,
  limit as firestoreLimit,
  getDocs,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { Product, Shop } from '../../../../types';
import { mockProducts, mockShops, mockVendorBanners } from './data';
import { VendorBanner } from './types';

// Development environment check
const isDev = process.env.NODE_ENV === 'development';

// Enhanced caching layer for shops
const SHOPS_CACHE_KEY = 'lottery-shops-cache';
const CACHE_DURATION = 10 * 60 * 1000; // 10 minutes for shops

// Memory cache for immediate access
const shopsMemoryCache = new Map<string, { data: Shop[]; timestamp: number }>();

// Utility to get cached shops
const getCachedShops = (cacheKey: string): Shop[] | null => {
  // Check memory cache first
  const memoryData = shopsMemoryCache.get(cacheKey);
  if (memoryData && Date.now() - memoryData.timestamp < CACHE_DURATION) {
    console.log('📦 Using memory cache for shops');
    return memoryData.data;
  }

  // Check localStorage for persistence
  try {
    const cached = localStorage.getItem(`${SHOPS_CACHE_KEY}-${cacheKey}`);
    if (cached) {
      const { data, timestamp } = JSON.parse(cached);
      if (Date.now() - timestamp < CACHE_DURATION) {
        console.log('💾 Using localStorage cache for shops');
        shopsMemoryCache.set(cacheKey, { data, timestamp });
        return data;
      }
    }
  } catch (error) {
    console.warn('⚠️ Shops cache read error:', error);
  }

  return null;
};

// Utility to set cached shops
const setCachedShops = (cacheKey: string, data: Shop[]): void => {
  const cacheData = { data, timestamp: Date.now() };

  // Update memory cache
  shopsMemoryCache.set(cacheKey, cacheData);

  // Update localStorage
  try {
    localStorage.setItem(
      `${SHOPS_CACHE_KEY}-${cacheKey}`,
      JSON.stringify(cacheData)
    );
  } catch (error) {
    console.warn('⚠️ Shops cache write error:', error);
  }
};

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
      await simulateDelay();

      if (isDev) {
        let filteredShops = [...mockShops];

        if (params?.category) {
          filteredShops = filteredShops.filter(shop =>
            shop.categories.includes(params.category!)
          );
        }

        if (params?.search) {
          const searchTerm = params.search.toLowerCase();
          filteredShops = filteredShops.filter(
            shop =>
              shop.name.toLowerCase().includes(searchTerm) ||
              shop.description.toLowerCase().includes(searchTerm) ||
              shop.tags.some((tag: string) =>
                tag.toLowerCase().includes(searchTerm)
              )
          );
        }

        if (params?.limit) {
          filteredShops = filteredShops.slice(0, params.limit);
        }

        return filteredShops;
      }

      // Production API call would go here
      const response = await fetch('/api/shops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch shops');
      }

      return response.json();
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

      if (isDev) {
        return mockShops.find(shop => shop.id === shopId) || null;
      }

      // Production API call
      const response = await fetch(`/api/shops/${shopId}`);

      if (!response.ok) {
        if (response.status === 404) return null;
        throw new Error('Failed to fetch shop');
      }

      return response.json();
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
      const cacheKey = `top-shops-${limit}`;

      // Try cache first for immediate response
      const cachedData = getCachedShops(cacheKey);
      if (cachedData) {
        if (isDev) console.log('🔄 Using cache for top shops:', cachedData);
        return cachedData;
      }

      try {
        // Fetch admin-created shops from Firebase
        let adminShops: Shop[] = [];

        try {
          const shopsQuery = query(
            collection(db, 'shops'),
            where('status', '==', 'active'),
            orderBy('followersCount', 'desc'),
            firestoreLimit(limit)
          );

          const shopsSnapshot = await getDocs(shopsQuery);
          adminShops = shopsSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
          })) as Shop[];

          console.log(
            '📥 Fetched admin shops from Firebase:',
            adminShops.length
          );
        } catch (firebaseError) {
          console.warn(
            '⚠️ Firebase shops query failed, using cached/mock data:',
            firebaseError
          );
        }

        // Get mock shops for development/demo purposes
        const topMockShops = [...mockShops]
          .sort(
            (a, b) => b.followersCount * b.rating - a.followersCount * a.rating
          )
          .slice(0, limit);

        // Merge admin shops with mock shops, prioritizing admin shops
        const allShops = [...adminShops, ...topMockShops];

        // Remove duplicates and limit results
        const uniqueShops = allShops
          .filter(
            (shop, index, self) =>
              index === self.findIndex(s => s.id === shop.id)
          )
          .slice(0, limit);

        // Cache the results for future use
        setCachedShops(cacheKey, uniqueShops);

        if (isDev) console.log('🔄 Returning unique shops:', uniqueShops);
        return uniqueShops;
      } catch (error) {
        console.error('❌ Top shops query error:', error);

        // Try cache as fallback
        const fallbackCache = getCachedShops(cacheKey);
        if (fallbackCache) {
          console.log('🔄 Using cache as fallback for top shops');
          return fallbackCache;
        }

        // Final fallback to mock data
        return [...mockShops]
          .sort(
            (a, b) => b.followersCount * b.rating - a.followersCount * a.rating
          )
          .slice(0, limit);
      }
    },
    staleTime: 10 * 60 * 1000, // 10 minutes for top shops
    gcTime: 15 * 60 * 1000,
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
      await simulateDelay();

      if (isDev) {
        let filteredProducts = [...mockProducts];

        if (params?.shopId) {
          filteredProducts = filteredProducts.filter(
            product => product.shop.id === params.shopId
          );
        }

        if (params?.category) {
          filteredProducts = filteredProducts.filter(
            product => product.category === params.category
          );
        }

        if (params?.featured) {
          filteredProducts = filteredProducts.filter(
            product => product.isFeatured
          );
        }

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
              filteredProducts.sort((a, b) => b.createdAt - a.createdAt);
              break;
            case 'price-low':
              filteredProducts.sort((a, b) => a.price - b.price);
              break;
            case 'price-high':
              filteredProducts.sort((a, b) => b.price - a.price);
              break;
            case 'popular':
              filteredProducts.sort((a, b) => b.playedCount - a.playedCount);
              break;
            case 'rating':
              filteredProducts.sort((a, b) => b.rating - a.rating);
              break;
          }
        }

        if (params?.limit) {
          filteredProducts = filteredProducts.slice(0, params.limit);
        }

        return filteredProducts;
      }

      // Production API call
      const response = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch products');
      }

      return response.json();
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

      if (isDev) {
        return mockProducts.find(product => product.id === productId) || null;
      }

      // Production API call
      const response = await fetch(`/api/products/${productId}`);

      if (!response.ok) {
        if (response.status === 404) return null;
        throw new Error('Failed to fetch product');
      }

      return response.json();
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
      await simulateDelay();

      try {
        // Fetch admin-created products from Firebase
        let adminProducts: Product[] = [];

        try {
          const productsQuery = query(
            collection(db, 'products'),
            where('status', '==', 'ACTIVE'),
            where('isFeatured', '==', true),
            orderBy('createdAt', 'desc'),
            firestoreLimit(limit)
          );

          const productsSnapshot = await getDocs(productsQuery);
          adminProducts = productsSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
          })) as Product[];

          console.log(
            '📥 Fetched admin products from Firebase:',
            adminProducts.length
          );
        } catch (firebaseError) {
          console.warn(
            '⚠️ Firebase products query failed, using cached/mock data:',
            firebaseError
          );
        }

        // Get mock products for development/demo purposes
        const mockFeaturedProducts = mockProducts
          .filter(product => product.isFeatured)
          .slice(0, limit);

        // Merge admin products with mock products, prioritizing admin products
        const allProducts = [...adminProducts, ...mockFeaturedProducts];

        // Remove duplicates and limit results
        const uniqueProducts = allProducts
          .filter(
            (product, index, self) =>
              index === self.findIndex(p => p.id === product.id)
          )
          .slice(0, limit);

        return uniqueProducts;
      } catch (error) {
        console.error('❌ Featured products query error:', error);

        // Fallback to mock data
        return mockProducts
          .filter(product => product.isFeatured)
          .slice(0, limit);
      }
    },
    staleTime: 10 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
  });
};

export const usePersonalizedProducts = (userId: string, limit: number = 8) => {
  return useQuery({
    queryKey: ['products', 'personalized', userId, limit],
    queryFn: async (): Promise<Product[]> => {
      await simulateDelay();

      try {
        // Import recommendation service
        const { RecommendationService } = await import(
          '@/lib/services/recommendationService'
        );

        // Fetch admin-created products from Firebase
        let adminProducts: Product[] = [];

        try {
          const productsQuery = query(
            collection(db, 'products'),
            where('status', '==', 'ACTIVE'),
            where('isAvailable', '==', true),
            orderBy('createdAt', 'desc'),
            firestoreLimit(limit * 3) // Get more to allow for filtering and recommendations
          );

          const productsSnapshot = await getDocs(productsQuery);
          adminProducts = productsSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
          })) as Product[];

          console.log(
            '📥 Fetched admin products for personalization:',
            adminProducts.length
          );
        } catch (firebaseError) {
          console.warn(
            '⚠️ Firebase products query failed, using cached/mock data:',
            firebaseError
          );
        }

        // Merge admin products with mock products for larger dataset
        const allProducts = [...adminProducts, ...mockProducts];

        // Remove duplicates
        const uniqueProducts = allProducts.filter(
          (product, index, self) =>
            index === self.findIndex(p => p.id === product.id)
        );

        // Get user activity for personalization
        const userActivity = RecommendationService.getUserActivity(userId);

        // Generate personalized recommendations using the recommendation service
        const recommendations =
          await RecommendationService.generateRecommendations(
            userId,
            uniqueProducts,
            userActivity,
            {
              algorithm: 'hybrid',
              maxRecommendations: limit,
              diversityThreshold: 0.7, // Higher diversity for "you may like"
              excludeViewedRecently: true,
              excludePurchased: false, // Still show purchased items in "may like"
            }
          );

        // Convert recommendation results back to products
        const recommendedProducts = recommendations
          .map(rec => uniqueProducts.find(p => p.id === rec.productId))
          .filter(Boolean) as Product[];

        console.log(
          '🎯 Generated personalized recommendations:',
          recommendedProducts.length,
          'for user:',
          userId
        );

        // If we don't have enough recommendations, fall back to popular products
        if (recommendedProducts.length < limit) {
          const popularProducts = mockProducts
            .filter(p => !recommendedProducts.some(rp => rp.id === p.id))
            .sort(
              (a, b) =>
                b.playedCount + b.likeCount - (a.playedCount + a.likeCount)
            )
            .slice(0, limit - recommendedProducts.length);

          recommendedProducts.push(...popularProducts);
        }

        return recommendedProducts.slice(0, limit);
      } catch (error) {
        console.error('❌ Personalized products query error:', error);

        // Fallback to simple algorithm
        const newProducts = mockProducts.filter(p => p.isNew);
        const popularProducts = mockProducts
          .sort((a, b) => b.playedCount - a.playedCount)
          .slice(0, 4);

        const combined = [...newProducts, ...popularProducts];
        const unique = combined.filter(
          (product, index, self) =>
            index === self.findIndex(p => p.id === product.id)
        );

        return unique.slice(0, limit);
      }
    },
    staleTime: 15 * 60 * 1000, // 15 minutes for personalized content
    gcTime: 20 * 60 * 1000,
    enabled: !!userId,
  });
};

// Vendor banner queries
export const useVendorBanners = (limit?: number) => {
  return useQuery({
    queryKey: ['vendor-banners', limit],
    queryFn: async (): Promise<VendorBanner[]> => {
      await simulateDelay(300);

      if (isDev) {
        const activeBanners = mockVendorBanners
          .filter(banner => banner.isActive)
          .sort((a, b) => a.priority - b.priority);

        return limit ? activeBanners.slice(0, limit) : activeBanners;
      }

      // Production API call
      const response = await fetch(
        `/api/vendor-banners${limit ? `?limit=${limit}` : ''}`
      );

      if (!response.ok) {
        throw new Error('Failed to fetch vendor banners');
      }

      return response.json();
    },
    staleTime: 10 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
  });
};
