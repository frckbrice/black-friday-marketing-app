// Social interaction configurations and mock data

// Social action types
export const SOCIAL_ACTIONS = {
  LIKE: {
    id: 'like',
    name: 'Like',
    icon: '👍',
    color: '#3B82F6',
    weight: 1,
  },
  FOLLOW: {
    id: 'follow',
    name: 'Follow',
    icon: '➕',
    color: '#10B981',
    weight: 2,
  },
  SHARE: {
    id: 'share',
    name: 'Share',
    icon: '🔗',
    color: '#8B5CF6',
    weight: 1,
  },
  COMMENT: {
    id: 'comment',
    name: 'Comment',
    icon: '💬',
    color: '#F59E0B',
    weight: 3,
  },
  REVIEW: {
    id: 'review',
    name: 'Review',
    icon: '⭐',
    color: '#EF4444',
    weight: 5,
  },
} as const;

// Content types that can be interacted with
export const CONTENT_TYPES = {
  PRODUCT: {
    id: 'product',
    name: 'Product',
    actions: ['like', 'share', 'review'] as string[],
  },
  SHOP: {
    id: 'shop',
    name: 'Shop',
    actions: ['follow', 'share', 'review'] as string[],
  },
  GAME: {
    id: 'game',
    name: 'Game',
    actions: ['like', 'share', 'comment'] as string[],
  },
  USER: {
    id: 'user',
    name: 'User',
    actions: ['follow'] as string[],
  },
} as const;

// Review configurations
export const REVIEW_CONFIG = {
  maxRating: 5,
  minRating: 1,
  maxLength: 500,
  minLength: 10,
  moderationRequired: false,
  allowAnonymous: false,
} as const;

// Mock social data for development
export const MOCK_SOCIAL_DATA = {
  likes: [
    {
      id: 'like_1',
      userId: 'user_1',
      contentType: 'product',
      contentId: 'prod_1',
      timestamp: Date.now(),
    },
    {
      id: 'like_2',
      userId: 'user_2',
      contentType: 'product',
      contentId: 'prod_1',
      timestamp: Date.now() - 3600000,
    },
  ],
  follows: [
    {
      id: 'follow_1',
      followerId: 'user_1',
      followeeId: 'shop_1',
      followeeType: 'shop',
      timestamp: Date.now(),
    },
    {
      id: 'follow_2',
      followerId: 'user_2',
      followeeId: 'user_1',
      followeeType: 'user',
      timestamp: Date.now() - 86400000,
    },
  ],
  reviews: [
    {
      id: 'review_1',
      userId: 'user_1',
      contentType: 'product',
      contentId: 'prod_1',
      rating: 5,
      title: 'Great product!',
      comment:
        'Really happy with this purchase. Fast delivery and excellent quality.',
      timestamp: Date.now() - 86400000,
      helpful: 3,
      verified: true,
    },
    {
      id: 'review_2',
      userId: 'user_2',
      contentType: 'shop',
      contentId: 'shop_1',
      rating: 4,
      title: 'Good shop',
      comment: 'Nice selection and good customer service.',
      timestamp: Date.now() - 172800000,
      helpful: 1,
      verified: true,
    },
  ],
} as const;

// Gamification points for social actions
export const SOCIAL_POINTS = {
  like: 1,
  follow: 2,
  share: 3,
  comment: 5,
  review: 10,
  helpful_review: 15,
} as const;

// Utility functions
export const getSocialActionInfo = (actionId: string) => {
  return SOCIAL_ACTIONS[actionId as keyof typeof SOCIAL_ACTIONS] || null;
};

export const getContentTypeInfo = (contentType: string) => {
  return CONTENT_TYPES[contentType as keyof typeof CONTENT_TYPES] || null;
};

export const isActionAllowedForContent = (
  actionId: string,
  contentType: string
): boolean => {
  const contentInfo = getContentTypeInfo(contentType);
  return contentInfo ? contentInfo.actions.includes(actionId) : false;
};

export const calculateSocialScore = (
  actions: Array<{ action: string; count: number }>
): number => {
  return actions.reduce((total, { action, count }) => {
    const actionInfo = getSocialActionInfo(action);
    return total + (actionInfo ? actionInfo.weight * count : 0);
  }, 0);
};

export const formatRating = (rating: number): string => {
  return '⭐'.repeat(Math.floor(rating)) + (rating % 1 >= 0.5 ? '✨' : '');
};

export const getAverageRating = (
  reviews: Array<{ rating: number }>
): number => {
  if (reviews.length === 0) return 0;
  const total = reviews.reduce((sum, review) => sum + review.rating, 0);
  return Math.round((total / reviews.length) * 10) / 10;
};
