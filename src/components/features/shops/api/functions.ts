import { db } from '@/lib/firebase/config';
import { logger } from '@/lib/utils/logger';
import { Product, Shop } from '@/types';
import {
  collection,
  doc,
  getDocs,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import { formatCurrency } from '../../../../lib/utils/currency';

/**
 * Calculate discount percentage
 */
export const calculateDiscountPercentage = (
  originalPrice: number,
  discountedPrice: number
): number => {
  if (originalPrice <= 0) return 0;
  return Math.round(((originalPrice - discountedPrice) / originalPrice) * 100);
};

/**
 * Check if product is on sale
 */
export const isProductOnSale = (product: Product): boolean => {
  return (
    product.originalPrice !== undefined && product.originalPrice > product.price
  );
};

/**
 * Get product display price
 */
export const getProductDisplayPrice = (product: Product): number => {
  return isProductOnSale(product)
    ? product.price
    : product.originalPrice || product.price;
};

/**
 * Format product price with sale indicator
 */
export const formatProductPrice = (product: Product): string => {
  const displayPrice = getProductDisplayPrice(product);
  const formattedPrice = formatCurrency(displayPrice, product.currency);

  if (isProductOnSale(product)) {
    const originalPrice = formatCurrency(
      product.originalPrice!,
      product.currency
    );
    return `${formattedPrice} ${originalPrice}`;
  }

  return formattedPrice;
};

/**
 * Calculate shop rating
 */
export const calculateShopRating = (shop: Shop): number => {
  return shop.rating || 0;
};

/**
 * Get shop rating display
 */
export const getShopRatingDisplay = (shop: Shop): string => {
  const rating = calculateShopRating(shop);
  return rating.toFixed(1);
};

/**
 * Check if shop is verified
 */
export const isShopVerified = (shop: Shop): boolean => {
  return shop.isVerified || false;
};

/**
 * Get shop status text
 */
export const getShopStatusText = (shop: Shop): string => {
  if (shop.status === 'inactive') return 'Inactive';
  if (shop.status === 'active') return 'Active';
  if (shop.status === 'suspended') return 'Suspended';
  if (shop.status === 'banned') return 'Banned';
  return 'Unknown';
};

/**
 * Get shop status color
 */
export const getShopStatusColor = (shop: Shop): string => {
  if (shop.status === 'inactive') return 'text-red-500';
  if (shop.status === 'active') return 'text-green-500';
  if (shop.status === 'suspended') return 'text-yellow-500';
  if (shop.status === 'banned') return 'text-red-600';
  return 'text-gray-500';
};

/**
 * Filter products by search term
 */
export const filterProductsBySearch = (
  products: Product[],
  searchTerm: string
): Product[] => {
  if (!searchTerm.trim()) return products;

  const term = searchTerm.toLowerCase();
  return products.filter(
    product =>
      product.name.toLowerCase().includes(term) ||
      product.description.toLowerCase().includes(term) ||
      product.category.toLowerCase().includes(term)
  );
};

/**
 * Filter shops by search term
 */
export const filterShopsBySearch = (
  shops: Shop[],
  searchTerm: string
): Shop[] => {
  if (!searchTerm.trim()) return shops;

  const term = searchTerm.toLowerCase();
  return shops.filter(
    shop =>
      shop.name.toLowerCase().includes(term) ||
      shop.description.toLowerCase().includes(term) ||
      shop.categories.some(cat => cat.toLowerCase().includes(term))
  );
};

/**
 * Sort products by criteria
 */
export const sortProducts = (
  products: Product[],
  criteria: 'name' | 'price' | 'rating' | 'date',
  direction: 'asc' | 'desc' = 'asc'
): Product[] => {
  return [...products].sort((a, b) => {
    let aVal: any, bVal: any;

    switch (criteria) {
      case 'name':
        aVal = a.name.toLowerCase();
        bVal = b.name.toLowerCase();
        break;
      case 'price':
        aVal = getProductDisplayPrice(a);
        bVal = getProductDisplayPrice(b);
        break;
      case 'rating':
        aVal = a.rating || 0;
        bVal = b.rating || 0;
        break;
      case 'date':
        aVal = a.createdAt;
        bVal = b.createdAt;
        break;
      default:
        return 0;
    }

    if (aVal < bVal) return direction === 'asc' ? -1 : 1;
    if (aVal > bVal) return direction === 'asc' ? 1 : -1;
    return 0;
  });
};

/**
 * Sort shops by criteria
 */
export const sortShops = (
  shops: Shop[],
  criteria: 'name' | 'rating' | 'products' | 'followers',
  direction: 'asc' | 'desc' = 'asc'
): Shop[] => {
  return [...shops].sort((a, b) => {
    let aVal: any, bVal: any;

    switch (criteria) {
      case 'name':
        aVal = a.name.toLowerCase();
        bVal = b.name.toLowerCase();
        break;
      case 'rating':
        aVal = calculateShopRating(a);
        bVal = calculateShopRating(b);
        break;
      case 'products':
        aVal = a.productsCount || 0;
        bVal = b.productsCount || 0;
        break;
      case 'followers':
        aVal = a.followersCount || 0;
        bVal = b.followersCount || 0;
        break;
      default:
        return 0;
    }

    if (aVal < bVal) return direction === 'asc' ? -1 : 1;
    if (aVal > bVal) return direction === 'asc' ? 1 : -1;
    return 0;
  });
};

/**
 * Get unique categories from shops
 */
export const getUniqueCategories = (shops: Shop[]): string[] => {
  const categories = new Set<string>();
  shops.forEach(shop => {
    shop.categories.forEach(category => categories.add(category));
  });
  return Array.from(categories).sort();
};

/**
 * Get unique categories from products
 */
export const getUniqueProductCategories = (products: Product[]): string[] => {
  const categories = new Set<string>();
  products.forEach(product => {
    if (product.category) {
      categories.add(product.category);
    }
  });
  return Array.from(categories).sort();
};

/**
 * Group products by category
 */
export const groupProductsByCategory = (
  products: Product[]
): Record<string, Product[]> => {
  return products.reduce(
    (groups, product) => {
      const category = product.category || 'Uncategorized';
      groups[category] = groups[category] || [];
      groups[category].push(product);
      return groups;
    },
    {} as Record<string, Product[]>
  );
};

/**
 * Get featured products
 */
export const getFeaturedProducts = (
  products: Product[],
  limit: number = 8
): Product[] => {
  return products
    .filter(product => product.isFeatured)
    .sort((a, b) => (b.rating || 0) - (a.rating || 0))
    .slice(0, limit);
};

/**
 * Get top-rated products
 */
export const getTopRatedProducts = (
  products: Product[],
  limit: number = 8
): Product[] => {
  return products
    .filter(product => product.rating && product.rating > 0)
    .sort((a, b) => (b.rating || 0) - (a.rating || 0))
    .slice(0, limit);
};

/**
 * Get on-sale products
 */
export const getOnSaleProducts = (
  products: Product[],
  limit: number = 8
): Product[] => {
  return products
    .filter(product => isProductOnSale(product))
    .sort((a, b) => {
      const aDiscount = calculateDiscountPercentage(
        a.originalPrice || a.price,
        a.price
      );
      const bDiscount = calculateDiscountPercentage(
        b.originalPrice || b.price,
        b.price
      );
      return bDiscount - aDiscount;
    })
    .slice(0, limit);
};

/**
 * Get recently added products
 */
export const getRecentlyAddedProducts = (
  products: Product[],
  limit: number = 8
): Product[] => {
  return products.sort((a, b) => b.createdAt - a.createdAt).slice(0, limit);
};

/**
 * Format phone number for display
 */
export const formatPhoneNumber = (phone: string): string => {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 10) {
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
  }
  return phone;
};

/**
 * Generate random string
 */
export const generateRandomString = (length: number): string => {
  const chars =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

/**
 * Check if value is null or undefined
 */
export const isNullOrUndefined = (value: any): boolean => {
  return value === null || value === undefined;
};

/**
 * Get nested object property safely
 */
export const getNestedProperty = (
  obj: any,
  path: string,
  defaultValue?: any
): any => {
  return (
    path.split('.').reduce((current, key) => current?.[key], obj) ??
    defaultValue
  );
};

/**
 * Check if URL is valid
 */
export const isValidUrl = (url: string): boolean => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

/**
 * Extract domain from URL
 */
export const extractDomain = (url: string): string => {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
};

/**
 * Simulate API delay for realistic UX
 */
export const simulateDelay = (ms: number = 300): Promise<void> => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

/**
 * Remove duplicates from array
 */
export const removeDuplicates = <T>(array: T[], key?: keyof T): T[] => {
  if (!key) {
    return [...new Set(array)];
  }

  const seen = new Set();
  return array.filter(item => {
    const value = item[key];
    if (seen.has(value)) {
      return false;
    }
    seen.add(value);
    return true;
  });
};

/**
 * Check if two objects are equal
 */
export const isEqual = (obj1: any, obj2: any): boolean => {
  return JSON.stringify(obj1) === JSON.stringify(obj2);
};

/**
 * Generate initials from name
 */
export const generateInitials = (
  firstName: string,
  lastName: string
): string => {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
};

/**
 * Update shop products count in Firestore
 * This function calculates and updates the actual product count for a shop
 */
export const updateShopProductsCount = async (
  shopId: string
): Promise<void> => {
  try {
    // Query products collection to get actual count for this shop
    const productsQuery = query(
      collection(db, 'products'),
      where('shopId', '==', shopId),
      where('status', '==', 'ACTIVE')
    );

    const productsSnapshot = await getDocs(productsQuery);
    const actualProductsCount = productsSnapshot.size;

    // Update the shop document with the correct count
    const shopRef = doc(db, 'shops', shopId);
    await updateDoc(shopRef, {
      productsCount: actualProductsCount,
      updatedAt: Date.now(),
    });
  } catch (error) {
    logger.error('Error updating shop products count:', error);
    throw error;
  }
};

/**
 * Get actual products count for a shop
 * This function returns the current number of active products for a shop
 */
export const getShopProductsCount = async (shopId: string): Promise<number> => {
  try {
    const productsQuery = query(
      collection(db, 'products'),
      where('shopId', '==', shopId),
      where('status', '==', 'ACTIVE')
    );

    const productsSnapshot = await getDocs(productsQuery);
    return productsSnapshot.size;
  } catch (error) {
    logger.error('Error getting shop products count:', error);
    return 0;
  }
};

/**
 * Enhanced shop data with real-time counts
 * Uses the same efficient approach as shop details page
 */
export interface EnhancedShopData {
  productsCount: number;
  rating: number;
  reviewsCount: number;
  followersCount: number;
}

/**
 * Enhance a single shop with real-time data (products, ratings, followers)
 * This uses the same approach as the shop details page for consistency
 */
export const enhanceShopData = async (
  shopId: string
): Promise<EnhancedShopData> => {
  try {
    // Simple approach: Query products by shopId and count them
    const productsQuery = query(
      collection(db, 'products'),
      where('shopId', '==', shopId),
      where('status', '==', 'ACTIVE')
    );
    const productsSnapshot = await getDocs(productsQuery);
    const productsCount = productsSnapshot.size;

    // Get reviews for rating
    const reviewsQuery = query(
      collection(db, 'reviews'),
      where('shopId', '==', shopId),
      where('type', '==', 'SHOP'),
      where('moderationStatus', '==', 'APPROVED')
    );
    const reviewsSnapshot = await getDocs(reviewsQuery);
    const reviews = reviewsSnapshot.docs.map(doc => doc.data());

    let rating = 0;
    const reviewsCount = reviews.length;

    if (reviewsCount > 0) {
      const totalRating = reviews.reduce(
        (sum: number, review: any) => sum + (review.rating || 0),
        0
      );
      rating = totalRating / reviewsCount;
    }

    // Get followers count
    let followersCount = 0;
    try {
      const followsQuery = query(
        collection(db, 'follows'),
        where('shopId', '==', shopId)
      );
      const followsSnapshot = await getDocs(followsQuery);
      followersCount = followsSnapshot.size;
    } catch {
      followersCount = 0;
    }

    return {
      productsCount,
      rating,
      reviewsCount,
      followersCount,
    };
  } catch (error) {
    return {
      productsCount: 0,
      rating: 0,
      reviewsCount: 0,
      followersCount: 0,
    };
  }
};

/**
 * Enhance multiple shops with real-time data in parallel for better performance
 * This function processes multiple shops efficiently
 */
export const enhanceMultipleShopsData = async (
  shopIds: string[]
): Promise<Record<string, EnhancedShopData>> => {
  try {
    // Process all shops in parallel for better performance
    const enhancedDataPromises = shopIds.map(async shopId => {
      const enhancedData = await enhanceShopData(shopId);
      return { shopId, enhancedData };
    });

    const results = await Promise.all(enhancedDataPromises);

    // Convert to record for easy lookup
    const enhancedShopsData: Record<string, EnhancedShopData> = {};
    results.forEach(({ shopId, enhancedData }) => {
      enhancedShopsData[shopId] = enhancedData;
    });

    return enhancedShopsData;
  } catch (error) {
    logger.error('Error enhancing multiple shops data:', error);
    return {};
  }
};

/**
 * Apply enhanced data to a shop object
 * This merges the enhanced data with the original shop data
 */
export const applyEnhancedDataToShop = (
  shop: Shop,
  enhancedData: EnhancedShopData
): Shop => {
  return {
    ...shop,
    productsCount: enhancedData.productsCount,
    rating: enhancedData.rating,
    reviewsCount: enhancedData.reviewsCount,
    followersCount: enhancedData.followersCount,
  };
};
