// Admin form data structures that match exact mock data structure

export interface CreateProductFormData {
  // Basic Product Info (matching mock data)
  name: string;
  description: string;
  price: number; // Price in currency units (e.g., 599000 for XAF)
  originalPrice?: number; // For discount calculation
  currency: string; // 'XAF', 'USD', etc.
  category: string; // 'Electronics', 'Fashion', etc.
  tags: string[]; // ['smartphone', 'apple', 'premium']

  // Images (matching mock data structure)
  images: string[]; // Array of image URLs ['/en/images/iphone15promax.webp', ...]

  // Shop Association (matching mock data)
  shopId: string; // Which shop this product belongs to

  // Lottery/Gaming Features (exact match)
  isLotteryEnabled: boolean;
  lotteryPrice?: number; // Price for lottery participation

  // Status & Features (exact match)
  status: 'ACTIVE' | 'INACTIVE' | 'OUT_OF_STOCK';
  isFeatured: boolean; // Show in featured products section
  isNew: boolean; // Show "NEW" badge
  isAvailable: boolean; // Product availability
  stockQuantity?: number;
}

export interface CreateShopFormData {
  // Basic Shop Info (exact match to mock data)
  name: string;
  description: string;

  // Images (exact match)
  logoUrl?: string; // Shop logo URL
  bannerUrl?: string; // Shop banner/cover image URL

  // Owner & Contact (exact match)
  ownerId: string; // User ID of the shop owner
  contactInfo: {
    email: string;
    phone: string;
    website?: string;
  };

  // Categories & Tags (exact match)
  categories: string[]; // ['electronics', 'computers', 'phones']
  tags: string[]; // ['technology', 'electronics', 'gadgets']

  // Status (exact match)
  status: 'active' | 'inactive' | 'suspended';
  isVerified: boolean; // Admin can mark as verified

  // Admin marketing features
  isTopShop?: boolean; // Admin can mark as top shop for /games page display

  // Optional banners for shop (matching mock data)
  banners?: {
    imageUrl: string;
    title: string;
    subtitle: string;
    ctaText: string;
    ctaLink: string;
    isActive: boolean;
    order: number;
  }[];
}

// Product structure matching exact mock data for database storage
export interface SimpleProduct {
  id: string;
  name: string;
  description: string;
  price: number; // Price in currency units
  currency: string;
  originalPrice?: number;
  discountPercentage?: number; // Auto-calculated
  images: string[]; // Array of image URLs
  category: string;
  tags: string[];
  rating: number;
  likeCount: number;
  shareCount: number;
  reviewsCount: number;
  isAvailable: boolean;
  isFeatured: boolean;
  isNew: boolean;
  stockQuantity?: number;
  status: 'ACTIVE' | 'INACTIVE' | 'OUT_OF_STOCK';
  isLotteryEnabled: boolean;
  lotteryPrice?: number;
  playedCount: number;
  shop: {
    id: string;
    name: string;
    logoUrl?: string;
  };
  // Recommendation metadata
  recommendationMetadata?: {
    isRecommendable: boolean; // Admin can exclude from recommendations
    recommendationWeight: number; // 0-1, higher means more likely to be recommended
    targetAudience?: string[]; // ['new_users', 'frequent_buyers', 'category_enthusiasts']
    seasonality?: string[]; // ['summer', 'winter', 'holiday', 'back_to_school']
    minUserEngagement?: number; // Minimum user activity level to show this product
    maxDailyRecommendations?: number; // Limit how often this can be recommended per day
    lastRecommendedAt?: number; // Timestamp of last recommendation
    totalRecommendations?: number; // Total times this product was recommended
    recommendationCtr?: number; // Click-through rate for recommendations
    conversionFromRecommendation?: number; // Conversion rate from recommendations
  };
  createdAt: number;
  updatedAt: number;
}

// Shop structure matching exact mock data for database storage
export interface SimpleShop {
  id: string;
  name: string;
  description: string;
  logoUrl?: string;
  bannerUrl?: string;
  status: 'active' | 'inactive' | 'suspended';
  isVerified: boolean;
  rating: number;
  reviewsCount: number;
  followersCount: number;
  productsCount: number;
  categories: string[];
  tags: string[];
  ownerId: string;
  contactInfo: {
    email: string;
    phone: string;
    website?: string;
  };
  // Admin marketing features
  isTopShop?: boolean; // For displaying in top shops section
  // Additional fields that may be needed for analytics/admin
  ordersCount?: number;
  totalRevenue?: number;
  totalGames?: number;
  activeGamesCount?: number;
  totalSales?: number;
  viewCount?: number;
  lastActiveAt?: number;
  banners?: {
    id: string;
    imageUrl: string;
    title: string;
    subtitle: string;
    ctaText: string;
    ctaLink: string;
    isActive: boolean;
    order: number;
  }[];
  createdAt: number;
  updatedAt: number;
}

// Form validation schemas matching exact mock data structure
export const createProductSchema = {
  name: { required: true, minLength: 2, maxLength: 100 },
  description: { required: true, minLength: 10, maxLength: 1000 },
  price: { required: true, min: 0 },
  currency: { required: true, default: 'XAF' },
  category: { required: true },
  shopId: { required: true },
  images: { required: true, minLength: 1 }, // At least one image
  status: { required: true, enum: ['ACTIVE', 'INACTIVE', 'OUT_OF_STOCK'] },
  isAvailable: { required: true, default: true },
  isLotteryEnabled: { required: true, default: false },
  isFeatured: { required: true, default: false },
  isNew: { required: true, default: true },
};

export const createShopSchema = {
  name: { required: true, minLength: 2, maxLength: 100 },
  description: { required: true, minLength: 10, maxLength: 500 },
  ownerId: { required: true },
  'contactInfo.email': { required: true, format: 'email' },
  'contactInfo.phone': { required: true },
  status: { required: true, enum: ['active', 'inactive', 'suspended'] },
  categories: { required: true, minLength: 1 },
  tags: { required: true, minLength: 1 },
  isVerified: { required: true, default: false },
  isTopShop: { required: false, default: false }, // Admin marketing feature
};

// Default values for forms matching mock data structure
export const defaultProductFormData: Partial<CreateProductFormData> = {
  currency: 'XAF', // Default to Central African CFA Franc
  status: 'ACTIVE',
  isFeatured: false,
  isNew: true,
  isAvailable: true,
  isLotteryEnabled: false,
  tags: [],
  images: [],
};

export const defaultShopFormData: Partial<CreateShopFormData> = {
  status: 'active',
  isVerified: false,
  isTopShop: false, // Default not a top shop
  categories: [],
  tags: [],
  contactInfo: {
    email: '',
    phone: '',
    website: '',
  },
  banners: [],
};

// Predefined options matching mock data structure
export const productCategories = [
  'Electronics',
  'Fashion',
  'Sports',
  'Home',
  'Beauty',
  'Books',
  'Toys',
  'Automotive',
  'Food',
  'Health',
  'Other',
];

export const shopCategories = [
  'electronics',
  'computers',
  'phones',
  'fashion',
  'clothing',
  'accessories',
  'sports',
  'home',
  'beauty',
  'health',
  'books',
  'toys',
  'automotive',
  'food',
  'other',
];

export const currencies = [
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'XAF', symbol: 'FCFA', name: 'Central African CFA Franc' },
  { code: 'NGN', symbol: '₦', name: 'Nigerian Naira' },
  { code: 'GHS', symbol: '₵', name: 'Ghanaian Cedi' },
];

// Helper functions
export const calculateDiscountPercentage = (
  originalPrice: number,
  currentPrice: number
): number => {
  if (!originalPrice || originalPrice <= currentPrice) return 0;
  return Math.round(((originalPrice - currentPrice) / originalPrice) * 100);
};

export const generateProductSlug = (name: string): string => {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
};

export const generateShopSlug = (name: string): string => {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
};

// Helper function to generate banner ID
export const generateBannerId = (shopId: string, index: number): string => {
  return `banner-${shopId}-${index + 1}`;
};
