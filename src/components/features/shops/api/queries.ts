import { db } from '@/lib/firebase/config';
import { useQuery } from '@tanstack/react-query';
import {
  collection,
  limit as firestoreLimit,
  getDocs,
  query,
  where,
} from 'firebase/firestore';
import { Product, Shop } from '../../../../types';
import { mockProducts, mockShops, mockVendorBanners } from './data';
import { VendorBanner } from './types';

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

        console.log('📥 Fetched shops from Firebase:', firebaseShops.length);
        console.log('🔍 Firebase shops data:', firebaseShops.map(s => ({ id: s.id, name: s.name, logoUrl: s.logoUrl, bannerUrl: s.bannerUrl })));

        // Normalize Firebase shop data to match expected Shop structure
        const normalizedShops = firebaseShops.map((shop: any): Shop => ({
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
          productsCount: shop.productsCount || shop.productCount || 0,
          ordersCount: shop.ordersCount || 0,
          totalRevenue: shop.totalRevenue || 0,
          averageResponseTime: shop.averageResponseTime || '24h',
          contactInfo: {
            email: shop.contactInfo?.email || shop.email || '',
            phone: shop.contactInfo?.phone || shop.phone || '',
            website: shop.contactInfo?.website || shop.website || '',
          },
          categories: shop.categories || (shop.category ? [shop.category] : ['General']),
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
        }));

        // Combine with mock data for development/testing
        const allShops = [...normalizedShops, ...mockShops]
          .filter((shop, index, self) => 
            index === self.findIndex(s => s.id === shop.id)
          );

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
              (shop.tags && shop.tags.some((tag: string) =>
                tag.toLowerCase().includes(searchTerm)
              ))
          );
        }

        if (params?.limit) {
          filteredShops = filteredShops.slice(0, params.limit);
        }

        console.log('🎯 Final shops for shops page:', filteredShops.map(s => ({ id: s.id, name: s.name, logoUrl: s.logoUrl, bannerUrl: s.bannerUrl })));
        return filteredShops;
      } catch (error) {
        console.error('❌ Shops query error:', error);
        
        // Fallback to mock data
        let filteredShops = [...mockShops];

        if (params?.category && params.category !== 'all') {
          filteredShops = filteredShops.filter(shop =>
            shop.categories?.includes(params.category!)
          );
        }

        if (params?.search) {
          const searchTerm = params.search.toLowerCase();
          filteredShops = filteredShops.filter(
            shop =>
              shop.name.toLowerCase().includes(searchTerm) ||
              shop.description.toLowerCase().includes(searchTerm) ||
              (shop.tags && shop.tags.some((tag: string) =>
                tag.toLowerCase().includes(searchTerm)
              ))
          );
        }

        if (params?.limit) {
          filteredShops = filteredShops.slice(0, params.limit);
        }

        return filteredShops;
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

        console.log('📥 Fetched shops from Firebase:', firebaseShops.length);
        console.log('🔍 Firebase shops data:', firebaseShops.map(s => ({ id: s.id, name: s.name, logoUrl: s.logoUrl })));

        // Normalize Firebase shop data to match expected Shop structure
        const normalizedShops = firebaseShops.map((shop: any): Shop => ({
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
          productsCount: shop.productsCount || shop.productCount || 0,
          ordersCount: shop.ordersCount || 0,
          totalRevenue: shop.totalRevenue || 0,
          averageResponseTime: shop.averageResponseTime || '24h',
          contactInfo: {
            email: shop.contactInfo?.email || shop.email || '',
            phone: shop.contactInfo?.phone || shop.phone || '',
            website: shop.contactInfo?.website || shop.website || '',
          },
          categories: shop.categories || (shop.category ? [shop.category] : ['General']),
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
        }));

        // Simple scoring: followers + rating + verified bonus
        const allShops = [...normalizedShops, ...mockShops]
          .filter((shop, index, self) => 
            index === self.findIndex(s => s.id === shop.id)
          )
          .filter(shop => shop.status === 'active' && shop.name && shop.description)
          .sort((a, b) => {
            const scoreA = (a.followersCount || 0) + (a.rating || 0) * 10 + (a.isVerified ? 100 : 0);
            const scoreB = (b.followersCount || 0) + (b.rating || 0) * 10 + (b.isVerified ? 100 : 0);
            return scoreB - scoreA;
          })
          .slice(0, limit);

        console.log('🎯 Final top shops:', allShops.map(s => ({ id: s.id, name: s.name, logoUrl: s.logoUrl })));
        return allShops;
      } catch (error) {
        console.error('❌ Top shops query error:', error);
        
        // Simple fallback
        return mockShops
          .sort((a, b) => (b.followersCount || 0) - (a.followersCount || 0))
          .slice(0, limit);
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
        // Build Firebase query based on parameters
        let constraints: any[] = [where('status', '==', 'ACTIVE')];
        
        if (params?.shopId) {
          constraints.push(where('shop.id', '==', params.shopId));
        }
        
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

        console.log('📥 Fetched products from Firebase:', firebaseProducts.length);

        // Apply additional filters
        let filteredProducts = [...firebaseProducts, ...mockProducts]
          .filter((product, index, self) => 
            index === self.findIndex(p => p.id === product.id)
          );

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
              filteredProducts.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
              break;
            case 'price-low':
              filteredProducts.sort((a, b) => a.price - b.price);
              break;
            case 'price-high':
              filteredProducts.sort((a, b) => b.price - a.price);
              break;
            case 'popular':
              filteredProducts.sort((a, b) => (b.playedCount || 0) - (a.playedCount || 0));
              break;
            case 'rating':
              filteredProducts.sort((a, b) => (b.rating || 0) - (a.rating || 0));
              break;
          }
        }

        return filteredProducts.slice(0, params?.limit || 50);
      } catch (error) {
        console.error('❌ Products query error:', error);
        
        // Simple fallback to mock data
        return mockProducts
          .filter(product => {
            if (params?.shopId && product.shop.id !== params.shopId) return false;
            if (params?.category && product.category !== params.category) return false;
            if (params?.featured && !product.isFeatured) return false;
            return true;
          })
          .slice(0, params?.limit || 50);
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

        console.log('📥 Fetched featured products from Firebase:', firebaseProducts.length);

        // Combine Firebase products with mock products
        const allProducts = [...firebaseProducts, ...mockProducts.filter(p => p.isFeatured)]
          .filter((product, index, self) => 
            index === self.findIndex(p => p.id === product.id)
          )
          .filter(product => product.status === 'ACTIVE' && product.isAvailable)
          .sort((a, b) => {
            // Simple scoring: featured + new + rating
            const scoreA = (a.isFeatured ? 100 : 0) + (a.isNew ? 50 : 0) + (a.rating || 0) * 10;
            const scoreB = (b.isFeatured ? 100 : 0) + (b.isNew ? 50 : 0) + (b.rating || 0) * 10;
            return scoreB - scoreA;
          })
          .slice(0, limit);

        return allProducts;
      } catch (error) {
        console.error('❌ Featured products query error:', error);
        
        // Simple fallback
        return mockProducts
          .filter(product => product.isFeatured)
          .slice(0, limit);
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

        console.log('📥 Fetched products for personalization:', firebaseProducts.length);

        // Simple personalization: combine Firebase + mock, prioritize new/popular products
        const allProducts = [...firebaseProducts, ...mockProducts]
          .filter((product, index, self) => 
            index === self.findIndex(p => p.id === product.id)
          )
          .filter(product => product.status === 'ACTIVE' && product.isAvailable)
          .sort((a, b) => {
            // Simple scoring: new + popular + rating
            const scoreA = (a.isNew ? 50 : 0) + (a.playedCount || 0) * 0.1 + (a.rating || 0) * 10;
            const scoreB = (b.isNew ? 50 : 0) + (b.playedCount || 0) * 0.1 + (b.rating || 0) * 10;
            return scoreB - scoreA;
          })
          .slice(0, limit);

        return allProducts;
      } catch (error) {
        console.error('❌ Personalized products query error:', error);
        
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
