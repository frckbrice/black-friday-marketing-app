/**
 * Shop utility functions for consistent URL generation and routing
 */

import { ShopBanner } from '@/types';

/**
 * Generate a consistent shop slug from shop name
 * This ensures consistent URL generation across the application
 */
export function generateShopSlug(shopName: string): string {
  return shopName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '') // Remove special characters except spaces and hyphens
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single hyphen
    .replace(/^-|-$/g, ''); // Remove leading/trailing hyphens
}

/**
 * Generate a shop CTA link that properly routes to the shop page
 * This replaces the inconsistent ctaLink generation
 */
export function generateShopCtaLink(shopId: string): string {
  // Use shopId as the primary identifier for routing
  // This ensures consistency with the existing routing system
  return `/shops/${encodeURIComponent(shopId)}`;
}

/**
 * Generate a shop CTA link with fallback to slug-based routing
 * This provides backward compatibility while ensuring proper routing
 */
export function generateShopCtaLinkWithFallback(
  shopId: string,
  shopName: string
): string {
  // Primary: Use shopId for routing (matches existing system)
  if (shopId && shopId !== '') {
    return `/shops/${encodeURIComponent(shopId)}`;
  }

  // Fallback: Generate slug from shop name
  const slug = generateShopSlug(shopName);
  return `/shops/${encodeURIComponent(slug)}`;
}

/**
 * Validate if a shop CTA link is properly formatted
 */
export function isValidShopCtaLink(ctaLink: string): boolean {
  if (!ctaLink || typeof ctaLink !== 'string') {
    return false;
  }

  // Check if it's a valid shop URL format
  const shopUrlPattern = /^\/shops\/[^/]+$/;
  return shopUrlPattern.test(ctaLink);
}

/**
 * Extract shop ID from a shop CTA link
 */
export function extractShopIdFromCtaLink(ctaLink: string): string | null {
  if (!isValidShopCtaLink(ctaLink)) {
    return null;
  }

  const match = ctaLink.match(/^\/shops\/(.+)$/);
  return match ? decodeURIComponent(match[1]) : null;
}

/**
 * Sanitize shop name for safe display and URL generation
 */
export function sanitizeShopName(input: string): string {
  if (!input || typeof input !== 'string') {
    return '';
  }

  return input
    .replace(/<[^>]*>/g, '') // Remove HTML tags
    .trim()
    .substring(0, 100); // Limit length
}

/**
 * Generate a complete shop banner with proper CTA link
 */
export function generateShopBanner(
  shopId: string,
  shopName: string,
  bannerData: {
    imageUrl: string;
    title?: string;
    subtitle?: string;
    ctaText?: string;
  }
) {
  const sanitizedName = sanitizeShopName(shopName);
  const ctaLink = generateShopCtaLink(shopId);

  return {
    id: `banner-${shopId}-${Date.now()}`,
    imageUrl: bannerData.imageUrl,
    title: bannerData.title || `Welcome to ${sanitizedName}`,
    subtitle: bannerData.subtitle || 'Discover our amazing products',
    ctaText: bannerData.ctaText || 'Shop Now',
    ctaLink,
    isActive: true,
    order: 1,
  };
}

/**
 * Update existing shop banner CTA links to use proper routing
 */
export function updateShopBannerCtaLink(
  banner: ShopBanner,
  shopId: string,
  shopName?: string
): ShopBanner {
  if (!banner || typeof banner !== 'object') {
    return banner;
  }

  // Generate proper CTA link
  const newCtaLink = generateShopCtaLink(shopId);

  return {
    ...banner,
    ctaLink: newCtaLink,
  };
}

/**
 * Batch update multiple shop banners with proper CTA links
 */
export function updateShopBannersCtaLinks(
  banners: ShopBanner[],
  shopId: string,
  shopName?: string
): ShopBanner[] {
  if (!Array.isArray(banners)) {
    return [];
  }

  return banners.map(banner =>
    updateShopBannerCtaLink(banner, shopId, shopName)
  );
}
