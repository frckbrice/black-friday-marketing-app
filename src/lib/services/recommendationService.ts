import { Product, User } from '@/types';
import { logger } from '@/lib/utils/logger';

/**
 * Advanced Product Recommendation Service
 * Provides multiple recommendation algorithms for "Products You May Like" section
 */

export interface UserActivity {
  userId: string;
  productViews: { productId: string; timestamp: number; duration: number }[];
  productLikes: { productId: string; timestamp: number }[];
  productShares: { productId: string; timestamp: number }[];
  productPlays: { productId: string; timestamp: number }[];
  productPurchases: { productId: string; timestamp: number; amount: number }[];
  searchQueries: { query: string; timestamp: number }[];
  categoryPreferences: { category: string; weight: number }[];
  shopFollows: { shopId: string; timestamp: number }[];
}

export interface RecommendationWeights {
  // Content-based factors
  categoryMatch: number;
  priceRange: number;
  shopMatch: number;
  tagSimilarity: number;

  // Behavioral factors
  viewHistory: number;
  likedProducts: number;
  purchaseHistory: number;
  searchHistory: number;

  // Social factors
  trending: number;
  newProducts: number;
  popularProducts: number;

  // Business factors
  featured: number;
  lotteryEnabled: number;
  discountPercentage: number;
}

export interface RecommendationConfig {
  algorithm:
    | 'hybrid'
    | 'collaborative'
    | 'content_based'
    | 'trending'
    | 'admin_curated';
  weights: RecommendationWeights;
  maxRecommendations: number;
  diversityThreshold: number; // 0-1, higher means more diverse categories
  recencyBoost: number; // Days to consider for recency boost
  excludeViewedRecently: boolean;
  excludePurchased: boolean;
}

export interface RecommendationResult {
  productId: string;
  score: number;
  reasons: string[];
  algorithm: string;
  metadata: {
    categoryMatch?: boolean;
    priceMatch?: boolean;
    trendingScore?: number;
    behaviorScore?: number;
    socialProof?: number;
  };
}

export class RecommendationService {
  private static defaultWeights: RecommendationWeights = {
    // Content-based factors (40%)
    categoryMatch: 0.15,
    priceRange: 0.08,
    shopMatch: 0.1,
    tagSimilarity: 0.07,

    // Behavioral factors (35%)
    viewHistory: 0.12,
    likedProducts: 0.1,
    purchaseHistory: 0.08,
    searchHistory: 0.05,

    // Social factors (15%)
    trending: 0.06,
    newProducts: 0.04,
    popularProducts: 0.05,

    // Business factors (10%)
    featured: 0.04,
    lotteryEnabled: 0.03,
    discountPercentage: 0.03,
  };

  private static defaultConfig: RecommendationConfig = {
    algorithm: 'hybrid',
    weights: this.defaultWeights,
    maxRecommendations: 12,
    diversityThreshold: 0.6,
    recencyBoost: 7,
    excludeViewedRecently: true,
    excludePurchased: false,
  };

  /**
   * Generate personalized product recommendations
   */
  static async generateRecommendations(
    userId: string,
    allProducts: Product[],
    userActivity?: UserActivity,
    config: Partial<RecommendationConfig> = {}
  ): Promise<RecommendationResult[]> {
    const fullConfig = { ...this.defaultConfig, ...config };

    switch (fullConfig.algorithm) {
      case 'collaborative':
        return this.collaborativeFiltering(
          userId,
          allProducts,
          userActivity,
          fullConfig
        );
      case 'content_based':
        return this.contentBasedFiltering(
          userId,
          allProducts,
          userActivity,
          fullConfig
        );
      case 'trending':
        return this.trendingRecommendations(allProducts, fullConfig);
      case 'admin_curated':
        return this.adminCuratedRecommendations(allProducts, fullConfig);
      case 'hybrid':
      default:
        return this.hybridRecommendations(
          userId,
          allProducts,
          userActivity,
          fullConfig
        );
    }
  }

  /**
   * Hybrid recommendation algorithm (combines multiple approaches)
   */
  private static async hybridRecommendations(
    userId: string,
    allProducts: Product[],
    userActivity?: UserActivity,
    config: RecommendationConfig = this.defaultConfig
  ): Promise<RecommendationResult[]> {
    const recommendations: RecommendationResult[] = [];

    for (const product of allProducts) {
      const score = await this.calculateProductScore(
        product,
        userId,
        userActivity,
        config
      );
      const reasons = this.generateReasons(product, userActivity, config);

      recommendations.push({
        productId: product.id,
        score,
        reasons,
        algorithm: 'hybrid',
        metadata: this.generateMetadata(product, userActivity),
      });
    }

    // Sort by score and apply diversity filter
    const sorted = recommendations.sort((a, b) => b.score - a.score);
    const diversified = this.applyDiversityFilter(
      sorted,
      allProducts,
      config.diversityThreshold
    );

    return diversified.slice(0, config.maxRecommendations);
  }

  /**
   * Calculate comprehensive product score
   */
  private static async calculateProductScore(
    product: Product,
    userId: string,
    userActivity?: UserActivity,
    config: RecommendationConfig = this.defaultConfig
  ): Promise<number> {
    let score = 0;
    const weights = config.weights;

    // Content-based scoring
    score +=
      this.calculateCategoryScore(product, userActivity) *
      weights.categoryMatch;
    score +=
      this.calculatePriceScore(product, userActivity) * weights.priceRange;
    score += this.calculateShopScore(product, userActivity) * weights.shopMatch;
    score +=
      this.calculateTagSimilarity(product, userActivity) *
      weights.tagSimilarity;

    // Behavioral scoring
    score +=
      this.calculateViewHistoryScore(product, userActivity) *
      weights.viewHistory;
    score +=
      this.calculateLikedScore(product, userActivity) * weights.likedProducts;
    score +=
      this.calculatePurchaseScore(product, userActivity) *
      weights.purchaseHistory;
    score +=
      this.calculateSearchScore(product, userActivity) * weights.searchHistory;

    // Social scoring
    score += this.calculateTrendingScore(product) * weights.trending;
    score += this.calculateNewProductScore(product) * weights.newProducts;
    score += this.calculatePopularityScore(product) * weights.popularProducts;

    // Business scoring
    score += (product.isFeatured ? 1 : 0) * weights.featured;
    score += (product.isLotteryEnabled ? 1 : 0) * weights.lotteryEnabled;
    score += this.calculateDiscountScore(product) * weights.discountPercentage;

    // Apply filters
    if (config.excludeViewedRecently) {
      const viewedRecently = this.wasViewedRecently(
        product,
        userActivity,
        config.recencyBoost
      );
      if (viewedRecently) score *= 0.5; // Reduce score for recently viewed
    }

    if (config.excludePurchased) {
      const purchased = this.wasPurchased(product, userActivity);
      if (purchased) score *= 0.1; // Significantly reduce score for purchased items
    }

    // Recency boost for new products
    const daysSinceCreated =
      (Date.now() - product.createdAt) / (1000 * 60 * 60 * 24);
    if (daysSinceCreated <= config.recencyBoost) {
      score *=
        1 +
        (0.2 * (config.recencyBoost - daysSinceCreated)) / config.recencyBoost;
    }

    return Math.max(0, Math.min(1, score)); // Normalize to 0-1
  }

  /**
   * Category preference scoring
   */
  private static calculateCategoryScore(
    product: Product,
    userActivity?: UserActivity
  ): number {
    if (!userActivity?.categoryPreferences?.length) return 0.5; // Neutral score

    const categoryPref = userActivity.categoryPreferences.find(
      cp => cp.category.toLowerCase() === product.category.toLowerCase()
    );

    return categoryPref ? Math.min(1, categoryPref.weight) : 0.2;
  }

  /**
   * Price range preference scoring
   */
  private static calculatePriceScore(
    product: Product,
    userActivity?: UserActivity
  ): number {
    if (!userActivity?.productPurchases?.length) return 0.5;

    const purchasePrices = userActivity.productPurchases.map(p => p.amount);
    const avgPrice =
      purchasePrices.reduce((a, b) => a + b, 0) / purchasePrices.length;
    const priceVariance = Math.sqrt(
      purchasePrices.reduce(
        (acc, price) => acc + Math.pow(price - avgPrice, 2),
        0
      ) / purchasePrices.length
    );

    const priceDiff = Math.abs(product.price - avgPrice);
    const normalizedDiff = priceVariance > 0 ? priceDiff / priceVariance : 0;

    return Math.max(0, 1 - normalizedDiff / 3); // Closer prices get higher scores
  }

  /**
   * Shop preference scoring
   */
  private static calculateShopScore(
    product: Product,
    userActivity?: UserActivity
  ): number {
    if (!userActivity?.shopFollows?.length) return 0.5;

    const isFollowedShop = userActivity.shopFollows.some(
      sf => sf.shopId === product.shop.id
    );
    return isFollowedShop ? 1 : 0.3;
  }

  /**
   * Tag similarity scoring using Jaccard similarity
   */
  private static calculateTagSimilarity(
    product: Product,
    userActivity?: UserActivity
  ): number {
    if (!userActivity?.searchQueries?.length) return 0.5;

    const searchTerms = userActivity.searchQueries
      .flatMap(q => q.query.toLowerCase().split(' '))
      .filter(term => term.length > 2);

    const productTags = product.tags.map(tag => tag.toLowerCase());
    const productTerms = [
      ...productTags,
      ...product.name.toLowerCase().split(' '),
      ...product.description.toLowerCase().split(' '),
    ].filter(term => term.length > 2);

    const intersection = searchTerms.filter(term =>
      productTerms.some(pTerm => pTerm.includes(term) || term.includes(pTerm))
    ).length;

    const union = new Set([...searchTerms, ...productTerms]).size;

    return union > 0 ? intersection / union : 0;
  }

  /**
   * View history scoring
   */
  private static calculateViewHistoryScore(
    product: Product,
    userActivity?: UserActivity
  ): number {
    if (!userActivity?.productViews?.length) return 0.5;

    const viewCount = userActivity.productViews.filter(
      pv => pv.productId === product.id
    ).length;
    const totalViews = userActivity.productViews.length;

    return Math.min(1, viewCount / Math.max(1, totalViews / 10)); // Normalize by average
  }

  /**
   * Liked products scoring
   */
  private static calculateLikedScore(
    product: Product,
    userActivity?: UserActivity
  ): number {
    if (!userActivity?.productLikes?.length) return 0.5;

    const isLiked = userActivity.productLikes.some(
      pl => pl.productId === product.id
    );
    return isLiked ? 1 : 0.3;
  }

  /**
   * Purchase history scoring
   */
  private static calculatePurchaseScore(
    product: Product,
    userActivity?: UserActivity
  ): number {
    if (!userActivity?.productPurchases?.length) return 0.5;

    const purchaseCount = userActivity.productPurchases.filter(
      pp => pp.productId === product.id
    ).length;
    return purchaseCount > 0 ? 0.8 : 0.4; // Slight preference for similar products
  }

  /**
   * Search history scoring
   */
  private static calculateSearchScore(
    product: Product,
    userActivity?: UserActivity
  ): number {
    return this.calculateTagSimilarity(product, userActivity);
  }

  /**
   * Trending score based on recent activity
   */
  private static calculateTrendingScore(product: Product): number {
    const recentPlays = product.playedCount || 0;
    const recentLikes = product.likeCount || 0;
    const recentShares = product.shareCount || 0;

    const trendingScore =
      (recentPlays * 0.5 + recentLikes * 0.3 + recentShares * 0.2) / 100;
    return Math.min(1, trendingScore);
  }

  /**
   * New product scoring
   */
  private static calculateNewProductScore(product: Product): number {
    if (!product.isNew) return 0.3;

    const daysSinceCreated =
      (Date.now() - product.createdAt) / (1000 * 60 * 60 * 24);
    return Math.max(0, 1 - daysSinceCreated / 30); // Decay over 30 days
  }

  /**
   * Popularity scoring
   */
  private static calculatePopularityScore(product: Product): number {
    const totalEngagement =
      (product.playedCount || 0) +
      (product.likeCount || 0) * 2 +
      (product.shareCount || 0) * 3;
    return Math.min(1, totalEngagement / 1000); // Normalize to 0-1
  }

  /**
   * Discount scoring
   */
  private static calculateDiscountScore(product: Product): number {
    const discount = product.discountPercentage || 0;
    return Math.min(1, discount / 50); // Max score at 50% discount
  }

  /**
   * Check if product was viewed recently
   */
  private static wasViewedRecently(
    product: Product,
    userActivity?: UserActivity,
    days: number = 7
  ): boolean {
    if (!userActivity?.productViews?.length) return false;

    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    return userActivity.productViews.some(
      pv => pv.productId === product.id && pv.timestamp > cutoff
    );
  }

  /**
   * Check if product was purchased
   */
  private static wasPurchased(
    product: Product,
    userActivity?: UserActivity
  ): boolean {
    if (!userActivity?.productPurchases?.length) return false;

    return userActivity.productPurchases.some(
      pp => pp.productId === product.id
    );
  }

  /**
   * Generate human-readable reasons for recommendation
   */
  private static generateReasons(
    product: Product,
    userActivity?: UserActivity,
    config: RecommendationConfig = this.defaultConfig
  ): string[] {
    const reasons: string[] = [];

    if (product.isFeatured) reasons.push('Featured product');
    if (product.isNew) reasons.push('New arrival');
    if (product.discountPercentage && product.discountPercentage > 10) {
      reasons.push(`${product.discountPercentage}% discount`);
    }

    if (userActivity) {
      const categoryMatch = userActivity.categoryPreferences?.some(
        cp =>
          cp.category.toLowerCase() === product.category.toLowerCase() &&
          cp.weight > 0.7
      );
      if (categoryMatch)
        reasons.push(`Matches your interest in ${product.category}`);

      const shopFollow = userActivity.shopFollows?.some(
        sf => sf.shopId === product.shop.id
      );
      if (shopFollow)
        reasons.push(`From ${product.shop.name} (shop you follow)`);
    }

    if (product.playedCount && product.playedCount > 100) {
      reasons.push('Popular choice');
    }

    if (product.rating > 4.5) {
      reasons.push('Highly rated');
    }

    if (product.isLotteryEnabled) {
      reasons.push('Lottery game available');
    }

    return reasons.slice(0, 3); // Limit to top 3 reasons
  }

  /**
   * Generate metadata for recommendation result
   */
  private static generateMetadata(
    product: Product,
    userActivity?: UserActivity
  ) {
    return {
      categoryMatch:
        userActivity?.categoryPreferences?.some(
          cp => cp.category.toLowerCase() === product.category.toLowerCase()
        ) || false,
      priceMatch: true, // Placeholder
      trendingScore: this.calculateTrendingScore(product),
      behaviorScore: this.calculateViewHistoryScore(product, userActivity),
      socialProof: Math.min(1, (product.likeCount || 0) / 100),
    };
  }

  /**
   * Apply diversity filter to avoid too many similar products
   */
  private static applyDiversityFilter(
    recommendations: RecommendationResult[],
    allProducts: Product[],
    diversityThreshold: number
  ): RecommendationResult[] {
    const diversified: RecommendationResult[] = [];
    const categoryCount: Record<string, number> = {};
    const shopCount: Record<string, number> = {};

    for (const rec of recommendations) {
      const product = allProducts.find(p => p.id === rec.productId);
      if (!product) continue;

      const categoryKey = product.category || 'unknown';
      const shopKey = product.shop?.id || 'unknown';

      const categoryRatio =
        (categoryCount[categoryKey] || 0) / diversified.length;
      const shopRatio = (shopCount[shopKey] || 0) / diversified.length;

      // Skip if we have too many from this category or shop
      if (
        diversified.length > 0 &&
        (categoryRatio > diversityThreshold || shopRatio > 0.4)
      ) {
        continue;
      }

      diversified.push(rec);
      categoryCount[categoryKey] = (categoryCount[categoryKey] || 0) + 1;
      shopCount[shopKey] = (shopCount[shopKey] || 0) + 1;
    }

    return diversified;
  }

  /**
   * Collaborative filtering implementation
   */
  private static async collaborativeFiltering(
    userId: string,
    allProducts: Product[],
    userActivity?: UserActivity,
    config: RecommendationConfig = this.defaultConfig
  ): Promise<RecommendationResult[]> {
    // Simplified collaborative filtering
    // In production, this would use user-item matrix and similarity calculations

    return allProducts
      .map(product => ({
        productId: product.id,
        score: Math.random() * 0.8 + 0.1, // Placeholder
        reasons: ["Based on similar users' preferences"],
        algorithm: 'collaborative',
        metadata: this.generateMetadata(product, userActivity),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, config.maxRecommendations);
  }

  /**
   * Content-based filtering implementation
   */
  private static async contentBasedFiltering(
    userId: string,
    allProducts: Product[],
    userActivity?: UserActivity,
    config: RecommendationConfig = this.defaultConfig
  ): Promise<RecommendationResult[]> {
    const recommendations: RecommendationResult[] = [];

    for (const product of allProducts) {
      let score = 0;

      // Focus on content-based features
      score += this.calculateCategoryScore(product, userActivity) * 0.4;
      score += this.calculateTagSimilarity(product, userActivity) * 0.3;
      score += this.calculateShopScore(product, userActivity) * 0.2;
      score += this.calculatePriceScore(product, userActivity) * 0.1;

      recommendations.push({
        productId: product.id,
        score,
        reasons: ['Based on your preferences'],
        algorithm: 'content_based',
        metadata: this.generateMetadata(product, userActivity),
      });
    }

    return recommendations
      .sort((a, b) => b.score - a.score)
      .slice(0, config.maxRecommendations);
  }

  /**
   * Trending products recommendations
   */
  private static async trendingRecommendations(
    allProducts: Product[],
    config: RecommendationConfig
  ): Promise<RecommendationResult[]> {
    return allProducts
      .map(product => ({
        productId: product.id,
        score: this.calculateTrendingScore(product),
        reasons: ['Trending now'],
        algorithm: 'trending',
        metadata: { trendingScore: this.calculateTrendingScore(product) },
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, config.maxRecommendations);
  }

  /**
   * Admin curated recommendations
   */
  private static async adminCuratedRecommendations(
    allProducts: Product[],
    config: RecommendationConfig
  ): Promise<RecommendationResult[]> {
    // Prioritize admin-selected products
    return allProducts
      .filter(product => product.isFeatured || product.isNew)
      .map(product => ({
        productId: product.id,
        score: (product.isFeatured ? 0.8 : 0.6) + (product.isNew ? 0.2 : 0),
        reasons: product.isFeatured ? ['Featured by admin'] : ['New arrival'],
        algorithm: 'admin_curated',
        metadata: { categoryMatch: false, priceMatch: false },
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, config.maxRecommendations);
  }

  /**
   * Track user activity for improved recommendations
   */
  static async trackUserActivity(
    userId: string,
    activity: Partial<UserActivity>
  ): Promise<void> {
    // In production, this would save to database
    // For now, we'll use localStorage for demo purposes
    try {
      const existing = this.getUserActivity(userId);
      const merged = this.mergeUserActivity(existing, activity);

      if (typeof window !== 'undefined') {
        localStorage.setItem(`user_activity_${userId}`, JSON.stringify(merged));
      }
    } catch (error) {
      logger.error('Failed to track user activity:', error);
    }
  }

  /**
   * Get user activity data
   */
  static getUserActivity(userId: string): UserActivity {
    try {
      if (typeof window === 'undefined') {
        return this.getDefaultUserActivity(userId);
      }

      const stored = localStorage.getItem(`user_activity_${userId}`);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (error) {
      logger.error('Failed to get user activity:', error);
    }

    return this.getDefaultUserActivity(userId);
  }

  /**
   * Default user activity structure
   */
  private static getDefaultUserActivity(userId: string): UserActivity {
    return {
      userId,
      productViews: [],
      productLikes: [],
      productShares: [],
      productPlays: [],
      productPurchases: [],
      searchQueries: [],
      categoryPreferences: [],
      shopFollows: [],
    };
  }

  /**
   * Merge existing user activity with new activity
   */
  private static mergeUserActivity(
    existing: UserActivity,
    newActivity: Partial<UserActivity>
  ): UserActivity {
    return {
      ...existing,
      productViews: [
        ...(existing.productViews || []),
        ...(newActivity.productViews || []),
      ],
      productLikes: [
        ...(existing.productLikes || []),
        ...(newActivity.productLikes || []),
      ],
      productShares: [
        ...(existing.productShares || []),
        ...(newActivity.productShares || []),
      ],
      productPlays: [
        ...(existing.productPlays || []),
        ...(newActivity.productPlays || []),
      ],
      productPurchases: [
        ...(existing.productPurchases || []),
        ...(newActivity.productPurchases || []),
      ],
      searchQueries: [
        ...(existing.searchQueries || []),
        ...(newActivity.searchQueries || []),
      ],
      categoryPreferences:
        newActivity.categoryPreferences || existing.categoryPreferences || [],
      shopFollows: [
        ...(existing.shopFollows || []),
        ...(newActivity.shopFollows || []),
      ],
    };
  }
}
