export interface StructuredDataConfig {
  type:
    | 'WebSite'
    | 'WebPage'
    | 'Organization'
    | 'Product'
    | 'Game'
    | 'Shop'
    | 'BreadcrumbList'
    | 'FAQPage'
    | 'Article';
  data: unknown;
}

import type { LotteryGame, Shop } from '@/types';

// Use existing types and create utility types
type ProductData = {
  id: string;
  name: string;
  description: string;
  images?: Array<{ url: string }>;
  brand?: string;
  price: number;
  currency?: string;
  stock: number;
  category?: string;
  shop?: { name: string };
  rating?: number;
  reviewsCount?: number;
};

type GameData = Pick<
  LotteryGame,
  'title' | 'description' | 'ticketPrice' | 'currency' | 'status'
> & {
  images?: Array<{ url: string }>;
  bannerUrl?: string;
  rating?: number;
  participantsCount?: number;
  startDate?: number;
  updatedAt?: number;
};

type ShopData = Pick<
  Shop,
  | 'id'
  | 'name'
  | 'description'
  | 'bannerUrl'
  | 'logoUrl'
  | 'rating'
  | 'reviewsCount'
> & {
  phone?: string;
  email?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
  };
  openingHours?: string;
  priceRange?: string;
  socialMedia?: {
    facebook?: string;
    twitter?: string;
    instagram?: string;
    linkedin?: string;
  };
};

type ArticleData = {
  title: string;
  description?: string;
  image?: string;
  author?: string;
  publishedAt: number;
  updatedAt: number;
  url: string;
};

export function generateWebSiteStructuredData() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'BlackFriday',
    url: 'https://blackfriday-app.vercel.app',
    description:
      'Participate in exciting lottery games and win incredible prizes',
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate:
          'https://blackfriday-app.vercel.app/search?q={search_term_string}',
      },
      'query-input': 'required name=search_term_string',
    },
    publisher: {
      '@type': 'Organization',
      name: 'BlackFriday',
      url: 'https://blackfriday-app.vercel.app',
      logo: {
        '@type': 'ImageObject',
        url: 'https://blackfriday-app.vercel.app/images/logo.png',
      },
    },
  };
}

export function generateOrganizationStructuredData() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'BlackFriday',
    url: 'https://blackfriday-app.vercel.app',
    logo: 'https://lottery-app.vercel.app/images/logo.png',
    description:
      'A secure and fair lottery platform for exciting games and prizes',
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+1-800-LOTTERY',
      contactType: 'customer service',
      availableLanguage: ['English', 'French'],
    },
    sameAs: [
      'https://twitter.com/blackfridayapp',
      'https://facebook.com/blackfridayapp',
      'https://instagram.com/blackfridayapp',
    ],
  };
}

export function generateProductStructuredData(product: ProductData) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: product.images?.map(img => img.url) || [],
    brand: {
      '@type': 'Brand',
      name: product.brand || 'BlackFriday',
    },
    offers: {
      '@type': 'Offer',
      price: product.price,
      priceCurrency: product.currency || 'USD',
      availability:
        product.stock > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
      seller: {
        '@type': 'Organization',
        name: product.shop?.name || 'BlackFriday',
      },
    },
    aggregateRating: product.rating
      ? {
          '@type': 'AggregateRating',
          ratingValue: product.rating,
          reviewCount: product.reviewsCount || 0,
        }
      : undefined,
    category: product.category,
    sku: product.id,
  };
}

export function generateGameStructuredData(game: GameData) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Game',
    name: game.title,
    description: game.description,
    image: game.images?.map(img => img.url) || [game.bannerUrl],
    genre: 'Lottery',
    gamePlatform: 'Web',
    publisher: {
      '@type': 'Organization',
      name: 'BlackFriday',
    },
    offers: {
      '@type': 'Offer',
      price: game.ticketPrice || 0,
      priceCurrency: game.currency || 'USD',
      availability:
        game.status === 'ACTIVE'
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
    },
    aggregateRating: game.rating
      ? {
          '@type': 'AggregateRating',
          ratingValue: game.rating,
          reviewCount: game.participantsCount || 0,
        }
      : undefined,
    datePublished: game.startDate
      ? new Date(game.startDate).toISOString()
      : undefined,
    dateModified: game.updatedAt
      ? new Date(game.updatedAt).toISOString()
      : undefined,
  };
}

export function generateShopStructuredData(shop: ShopData) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Store',
    name: shop.name,
    description: shop.description,
    image: [shop.bannerUrl, shop.logoUrl].filter(Boolean),
    url: `https://blackfriday-app.vercel.app/shops/${shop.id}`,
    telephone: shop.phone,
    email: shop.email,
    address: shop.address
      ? {
          '@type': 'PostalAddress',
          streetAddress: shop.address.street,
          addressLocality: shop.address.city,
          addressRegion: shop.address.state,
          postalCode: shop.address.postalCode,
          addressCountry: shop.address.country,
        }
      : undefined,
    openingHours: shop.openingHours || 'Mo-Su 00:00-23:59',
    aggregateRating: shop.rating
      ? {
          '@type': 'AggregateRating',
          ratingValue: shop.rating,
          reviewCount: shop.reviewsCount || 0,
        }
      : undefined,
    priceRange: shop.priceRange || '$$',
    paymentAccepted: ['Credit Card', 'PayPal', 'Bank Transfer'],
    currenciesAccepted: ['USD', 'EUR', 'CAD'],
  };
}

export function generateBreadcrumbStructuredData(
  breadcrumbs: Array<{ name: string; url: string }>
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: `https://blackfriday-app.vercel.app${crumb.url}`,
    })),
  };
}

export function generateFAQStructuredData(
  faqs: Array<{ question: string; answer: string }>
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(faq => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

export function generateArticleStructuredData(article: ArticleData) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.description,
    image: article.image,
    author: {
      '@type': 'Person',
      name: article.author || 'BlackFriday Team',
    },
    publisher: {
      '@type': 'Organization',
      name: 'BlackFriday',
      logo: {
        '@type': 'ImageObject',
        url: 'https://blackfriday-app.vercel.app/images/logo.png',
      },
    },
    datePublished: new Date(article.publishedAt).toISOString(),
    dateModified: new Date(article.updatedAt).toISOString(),
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `https://blackfriday-app.vercel.app${article.url}`,
    },
  };
}
