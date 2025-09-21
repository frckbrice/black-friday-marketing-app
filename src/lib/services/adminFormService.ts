import {
  CreateProductFormData,
  CreateShopFormData,
  SimpleProduct,
  SimpleShop,
  calculateDiscountPercentage,
  generateProductSlug,
  generateShopSlug,
  generateBannerId,
} from '@/types/admin-forms';
import { ID, Timestamp } from '@/types';

/**
 * Service for handling admin form data transformations matching exact mock data structure
 */
export class AdminFormService {
  /**
   * Transform CreateProductFormData to SimpleProduct for database storage (exact mock data match)
   */
  static transformProductFormToSimpleProduct(
    formData: CreateProductFormData,
    shopName: string,
    shopLogoUrl?: string,
    productId?: string
  ): SimpleProduct {
    const now = Date.now();
    const discountPercentage = formData.originalPrice
      ? calculateDiscountPercentage(formData.originalPrice, formData.price)
      : 0;

    return {
      id: productId || this.generateId(),
      name: formData.name,
      description: formData.description,
      price: formData.price,
      currency: formData.currency,
      originalPrice: formData.originalPrice,
      discountPercentage,
      images: formData.images, // Array of image URLs matching mock data
      category: formData.category,
      tags: formData.tags,
      rating: 0, // Default for new products
      likeCount: 0,
      shareCount: 0,
      reviewsCount: 0,
      isAvailable: formData.isAvailable,
      isFeatured: formData.isFeatured,
      isNew: formData.isNew,
      stockQuantity: formData.stockQuantity,
      status: formData.status,
      isLotteryEnabled: formData.isLotteryEnabled,
      lotteryPrice: formData.lotteryPrice,
      playedCount: 0, // Default for new products
      shop: {
        id: formData.shopId,
        name: shopName,
        logoUrl: shopLogoUrl,
      },
      createdAt: productId ? Date.now() : now, // Keep original if updating
      updatedAt: now,
    };
  }

  /**
   * Transform CreateShopFormData to SimpleShop for database storage (exact mock data match)
   */
  static transformShopFormToSimpleShop(
    formData: CreateShopFormData,
    shopId?: string
  ): SimpleShop {
    const now = Date.now();

    // Transform banners if provided
    const banners = formData.banners?.map((banner, index) => ({
      ...banner,
      id: generateBannerId(shopId || 'temp', index),
    }));

    return {
      id: shopId || this.generateId(),
      name: formData.name,
      description: formData.description,
      logoUrl: formData.logoUrl,
      bannerUrl: formData.bannerUrl,
      status: formData.status,
      isVerified: formData.isVerified,
      rating: 0, // Default for new shops
      reviewsCount: 0,
      followersCount: 0,
      productsCount: 0, // Will be calculated based on actual products
      categories: formData.categories,
      tags: formData.tags,
      ownerId: formData.ownerId,
      contactInfo: formData.contactInfo,
      // Admin marketing features
      isTopShop: formData.isTopShop || false,
      // Initialize optional analytics fields
      ordersCount: 0,
      totalRevenue: 0,
      totalGames: 0,
      activeGamesCount: 0,
      totalSales: 0,
      viewCount: 0,
      lastActiveAt: now,
      banners: banners || [],
      createdAt: shopId ? Date.now() : now, // Keep original if updating
      updatedAt: now,
    };
  }

  /**
   * Transform SimpleProduct back to CreateProductFormData for editing (exact mock data match)
   */
  static transformSimpleProductToFormData(
    product: SimpleProduct
  ): CreateProductFormData {
    return {
      name: product.name,
      description: product.description,
      price: product.price,
      originalPrice: product.originalPrice,
      currency: product.currency,
      category: product.category,
      tags: product.tags,
      images: product.images, // Array of image URLs
      shopId: product.shop.id,
      isLotteryEnabled: product.isLotteryEnabled,
      lotteryPrice: product.lotteryPrice,
      status: product.status,
      isFeatured: product.isFeatured,
      isNew: product.isNew,
      isAvailable: product.isAvailable,
      stockQuantity: product.stockQuantity,
    };
  }

  /**
   * Transform SimpleShop back to CreateShopFormData for editing (exact mock data match)
   */
  static transformSimpleShopToFormData(shop: SimpleShop): CreateShopFormData {
    // Transform banners back to form structure
    const banners = shop.banners?.map(banner => ({
      imageUrl: banner.imageUrl,
      title: banner.title,
      subtitle: banner.subtitle,
      ctaText: banner.ctaText,
      ctaLink: banner.ctaLink,
      isActive: banner.isActive,
      order: banner.order,
    }));

    return {
      name: shop.name,
      description: shop.description,
      logoUrl: shop.logoUrl,
      bannerUrl: shop.bannerUrl,
      ownerId: shop.ownerId,
      contactInfo: shop.contactInfo,
      categories: shop.categories,
      tags: shop.tags,
      status: shop.status,
      isVerified: shop.isVerified,
      isTopShop: shop.isTopShop, // Include admin marketing feature
      banners: banners,
    };
  }

  /**
   * Validate product form data
   */
  static validateProductFormData(formData: CreateProductFormData): {
    isValid: boolean;
    errors: Record<string, string>;
  } {
    const errors: Record<string, string> = {};

    // Required fields
    if (!formData.name?.trim()) {
      errors.name = 'Product name is required';
    } else if (formData.name.length < 2) {
      errors.name = 'Product name must be at least 2 characters';
    } else if (formData.name.length > 100) {
      errors.name = 'Product name must be less than 100 characters';
    }

    if (!formData.description?.trim()) {
      errors.description = 'Product description is required';
    } else if (formData.description.length < 10) {
      errors.description = 'Description must be at least 10 characters';
    } else if (formData.description.length > 1000) {
      errors.description = 'Description must be less than 1000 characters';
    }

    if (formData.price === undefined || formData.price === null) {
      errors.price = 'Price is required';
    } else if (formData.price < 0) {
      errors.price = 'Price must be positive';
    }

    if (!formData.currency?.trim()) {
      errors.currency = 'Currency is required';
    }

    if (!formData.category?.trim()) {
      errors.category = 'Category is required';
    }

    if (!formData.shopId?.trim()) {
      errors.shopId = 'Shop selection is required';
    }

    if (!formData.images?.length) {
      errors.images = 'At least one product image is required';
    } else {
      // Validate all image URLs
      formData.images.forEach((url, index) => {
        if (!this.isValidUrl(url)) {
          errors[`image${index}`] = `Image ${index + 1} must be a valid URL`;
        }
      });
    }

    // Optional field validations
    if (
      formData.originalPrice !== undefined &&
      formData.originalPrice < formData.price
    ) {
      errors.originalPrice =
        'Original price must be greater than current price';
    }

    if (
      formData.isLotteryEnabled &&
      (!formData.lotteryPrice || formData.lotteryPrice <= 0)
    ) {
      errors.lotteryPrice = 'Lottery price is required when lottery is enabled';
    }

    if (formData.stockQuantity !== undefined && formData.stockQuantity < 0) {
      errors.stockQuantity = 'Stock quantity cannot be negative';
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
    };
  }

  /**
   * Validate shop form data
   */
  static validateShopFormData(formData: CreateShopFormData): {
    isValid: boolean;
    errors: Record<string, string>;
  } {
    const errors: Record<string, string> = {};

    // Required fields
    if (!formData.name?.trim()) {
      errors.name = 'Shop name is required';
    } else if (formData.name.length < 2) {
      errors.name = 'Shop name must be at least 2 characters';
    } else if (formData.name.length > 100) {
      errors.name = 'Shop name must be less than 100 characters';
    }

    if (!formData.description?.trim()) {
      errors.description = 'Shop description is required';
    } else if (formData.description.length < 10) {
      errors.description = 'Description must be at least 10 characters';
    } else if (formData.description.length > 500) {
      errors.description = 'Description must be less than 500 characters';
    }

    if (!formData.ownerId?.trim()) {
      errors.ownerId = 'Shop owner is required';
    }

    if (!formData.contactInfo?.email?.trim()) {
      errors.contactEmail = 'Contact email is required';
    } else if (!this.isValidEmail(formData.contactInfo.email)) {
      errors.contactEmail = 'Valid email address is required';
    }

    if (!formData.contactInfo?.phone?.trim()) {
      errors.contactPhone = 'Contact phone is required';
    }

    // Optional field validations
    if (formData.logoUrl && !this.isValidUrl(formData.logoUrl)) {
      errors.logoUrl = 'Logo must be a valid URL';
    }

    if (formData.bannerUrl && !this.isValidUrl(formData.bannerUrl)) {
      errors.bannerUrl = 'Banner must be a valid URL';
    }

    if (
      formData.contactInfo?.website &&
      !this.isValidUrl(formData.contactInfo.website)
    ) {
      errors.contactWebsite = 'Website must be a valid URL';
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
    };
  }

  /**
   * Generate unique ID for new records
   */
  private static generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substring(2);
  }

  /**
   * Validate URL format
   */
  private static isValidUrl(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Validate email format
   */
  private static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Generate search keywords for product (exact mock data match)
   */
  static generateProductSearchKeywords(product: SimpleProduct): string[] {
    const keywords = new Set<string>();

    // Add name words
    product.name.split(/\s+/).forEach(word => {
      if (word.length > 2) {
        keywords.add(word.toLowerCase());
      }
    });

    // Add category
    keywords.add(product.category.toLowerCase());

    // Add tags
    product.tags.forEach(tag => keywords.add(tag.toLowerCase()));

    // Add shop name words
    product.shop.name.split(/\s+/).forEach(word => {
      if (word.length > 2) {
        keywords.add(word.toLowerCase());
      }
    });

    // Add description words (first 50 words)
    const descriptionWords = product.description.split(/\s+/).slice(0, 50);
    descriptionWords.forEach(word => {
      if (word.length > 3) {
        keywords.add(word.toLowerCase().replace(/[^a-z0-9]/g, ''));
      }
    });

    return Array.from(keywords).filter(keyword => keyword.length > 0);
  }

  /**
   * Generate search keywords for shop
   */
  static generateShopSearchKeywords(shop: SimpleShop): string[] {
    const keywords = new Set<string>();

    // Add name words
    shop.name.split(/\s+/).forEach(word => {
      if (word.length > 2) {
        keywords.add(word.toLowerCase());
      }
    });

    // Add categories
    shop.categories.forEach(category => keywords.add(category.toLowerCase()));

    // Add tags
    shop.tags.forEach(tag => keywords.add(tag.toLowerCase()));

    // Add description words
    shop.description.split(/\s+/).forEach(word => {
      if (word.length > 2) {
        keywords.add(word.toLowerCase());
      }
    });

    return Array.from(keywords);
  }

  /**
   * Utility methods for admin marketing features
   */

  /**
   * Toggle product featured status
   */
  static toggleProductFeatured(product: SimpleProduct): SimpleProduct {
    return {
      ...product,
      isFeatured: !product.isFeatured,
      updatedAt: Date.now(),
    };
  }

  /**
   * Toggle shop top shop status
   */
  static toggleShopTopStatus(shop: SimpleShop): SimpleShop {
    return {
      ...shop,
      isTopShop: !shop.isTopShop,
      updatedAt: Date.now(),
    };
  }

  /**
   * Get featured products filter criteria
   */
  static getFeaturedProductsFilter() {
    return { isFeatured: true, status: 'ACTIVE', isAvailable: true };
  }

  /**
   * Get top shops filter criteria
   */
  static getTopShopsFilter() {
    return { isTopShop: true, status: 'active' };
  }

  /**
   * Update product marketing status
   */
  static updateProductMarketingStatus(
    product: SimpleProduct,
    updates: {
      isFeatured?: boolean;
      isNew?: boolean;
      status?: 'ACTIVE' | 'INACTIVE' | 'OUT_OF_STOCK';
      isAvailable?: boolean;
    }
  ): SimpleProduct {
    return {
      ...product,
      ...updates,
      updatedAt: Date.now(),
    };
  }

  /**
   * Update shop marketing status
   */
  static updateShopMarketingStatus(
    shop: SimpleShop,
    updates: {
      isTopShop?: boolean;
      isVerified?: boolean;
      status?: 'active' | 'inactive' | 'suspended';
    }
  ): SimpleShop {
    return {
      ...shop,
      ...updates,
      updatedAt: Date.now(),
    };
  }
}
