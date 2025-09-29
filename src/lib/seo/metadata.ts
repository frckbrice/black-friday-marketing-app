import { Metadata } from 'next';

// Type definitions for metadata generation
interface ShopData {
  id: string;
  name: string;
  description?: string;
  followersCount?: number;
  tags?: string[];
  bannerUrl?: string;
  logoUrl?: string;
}

interface ProductData {
  id: string;
  name: string;
  description?: string;
  currency?: string;
  price?: number;
  rating?: number;
  tags?: string[];
  images?: Array<{ url: string }>;
}

interface GameData {
  id: string;
  title: string;
  description?: string;
  category?: string;
  tags?: string[];
  product?: {
    id: string;
    name: string;
    description: string;
    price: number;
    images: string[];
  };
  startDate?: string;
  endDate?: string;
}

export interface SEOConfig {
  title: string;
  description: string;
  keywords?: string[];
  image?: string;
  url?: string;
  type?: 'website' | 'article' | 'product' | 'profile';
  publishedTime?: string;
  modifiedTime?: string;
  author?: string;
  section?: string;
  tags?: string[];
  locale?: string;
  alternateLocales?: { locale: string; url: string }[];
  noIndex?: boolean;
  noFollow?: boolean;
  canonical?: string;
}

export const defaultSEO: SEOConfig = {
  title: 'BlackFriday - Win Amazing Prizes',
  description:
    'Participate in exciting games and win incredible prizes. Join thousands of players in our secure and fair platform.',
  keywords: ['blackfriday', 'games', 'prizes', 'win', 'entertainment'],
  image: '/images/og-image.jpg',
  url: 'https://blackfriday-app.vercel.app',
  type: 'website',
  locale: 'en',
  alternateLocales: [
    { locale: 'en', url: 'https://blackfriday-app.vercel.app/en' },
    { locale: 'fr', url: 'https://blackfriday-app.vercel.app/fr' },
  ],
};

// Type guard functions
function isShopData(obj: unknown): obj is ShopData {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    'id' in obj &&
    'name' in obj &&
    typeof (obj as any).id === 'string' &&
    typeof (obj as any).name === 'string'
  );
}

function isProductData(obj: unknown): obj is ProductData {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    'id' in obj &&
    'name' in obj &&
    typeof (obj as any).id === 'string' &&
    typeof (obj as any).name === 'string'
  );
}

function isGameData(obj: unknown): obj is GameData {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    'id' in obj &&
    'title' in obj &&
    typeof (obj as any).id === 'string' &&
    typeof (obj as any).title === 'string'
  );
}

export function generateMetadata(config: SEOConfig): Metadata {
  const {
    title,
    description,
    keywords = [],
    image,
    url,
    type = 'website',
    publishedTime,
    modifiedTime,
    author,
    section,
    tags = [],
    locale = 'en',
    alternateLocales = [],
    noIndex = false,
    noFollow = false,
    canonical,
  } = config;

  const fullTitle = title.includes('BlackFriday')
    ? title
    : `${title} | BlackFriday`;
  const fullImage = image?.startsWith('http')
    ? image
    : `${defaultSEO.url}${image}`;
  const fullUrl = url?.startsWith('http') ? url : `${defaultSEO.url}${url}`;

  const metadata: Metadata = {
    title: fullTitle,
    description,
    keywords: [...(defaultSEO.keywords || []), ...(keywords || [])].join(', '),
    authors: author ? [{ name: author }] : undefined,
    creator: 'BlackFriday',
    publisher: 'BlackFriday',
    formatDetection: {
      email: false,
      address: false,
      telephone: false,
    },
    metadataBase: new URL(defaultSEO.url || 'https://lottery-app.vercel.app'),
    alternates: {
      canonical: canonical || fullUrl,
      languages: {
        en: '/en',
        fr: '/fr',
        ...Object.fromEntries(
          alternateLocales.map(alt => [alt.locale, alt.url])
        ),
      },
    },
    openGraph: {
      title: fullTitle,
      description,
      url: fullUrl,
      siteName: 'BlackFriday',
      images: [
        {
          url: fullImage,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
      locale,
      type: type === 'product' ? 'website' : type,
      publishedTime,
      modifiedTime,
      section,
      tags,
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [fullImage],
      creator: '@blackfridayapp',
      site: '@blackfridayapp',
    },
    robots: {
      index: !noIndex,
      follow: !noFollow,
      googleBot: {
        index: !noIndex,
        follow: !noFollow,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    verification: {
      google: process.env.GOOGLE_VERIFICATION_ID,
      yandex: process.env.YANDEX_VERIFICATION_ID,
      yahoo: process.env.YAHOO_VERIFICATION_ID,
    },
    category: 'entertainment',
  };

  return metadata;
}

export function generateShopMetadata(
  shop: unknown,
  locale: string = 'en'
): Metadata {
  if (!isShopData(shop)) {
    return generateMetadata({
      title: 'Shop - BlackFriday',
      description: 'Discover amazing products in our marketplace.',
      keywords: ['shop', 'marketplace', 'products'],
      url: '/shops',
      type: 'website',
      locale,
    });
  }

  return generateMetadata({
    title: `${shop.name} - Shop`,
    description:
      shop.description ||
      `Discover amazing products at ${shop.name}. ${shop.followersCount || 0} followers and counting!`,
    keywords: [
      'shop',
      'marketplace',
      'products',
      shop.name,
      ...(shop.tags || []),
    ],
    image: shop.bannerUrl || shop.logoUrl,
    url: `/shops/${shop.id}`,
    type: 'website',
    locale,
    section: 'Marketplace',
    tags: shop.tags || [],
  });
}

export function generateProductMetadata(
  product: unknown,
  locale: string = 'en'
): Metadata {
  if (!isProductData(product)) {
    return generateMetadata({
      title: 'Product - BlackFriday',
      description: 'Discover amazing products in our marketplace.',
      keywords: ['product', 'buy', 'shop'],
      url: '/products',
      type: 'product',
      locale,
    });
  }

  return generateMetadata({
    title: product.name,
    description:
      product.description ||
      `Buy ${product.name} for ${product.currency || 'USD'} ${product.price || 0}. ${product.rating ? `Rated ${product.rating}/5 stars.` : ''}`,
    keywords: ['product', 'buy', 'shop', product.name, ...(product.tags || [])],
    image: product.images?.[0]?.url,
    url: `/products/${product.id}`,
    type: 'product',
    locale,
    section: 'Products',
    tags: product.tags || [],
  });
}

export function generateGameMetadata(
  game: unknown,
  locale: string = 'en'
): Metadata {
  if (!isGameData(game)) {
    return generateMetadata({
      title: 'Games - BlackFriday',
      description: 'Join exciting games and win amazing prizes!',
      keywords: ['game', 'prize', 'win'],
      url: '/games',
      type: 'website',
      locale,
    });
  }

  return generateMetadata({
    title: game.title,
    description:
      game.description ||
      `Join ${game.title} and win amazing prizes! ${game.category ? `Category: ${game.category}` : ''}`,
    keywords: ['game', 'prize', 'win', game.title, ...(game.tags || [])],
    image: game.product?.images?.[0],
    url: `/games/${game.id}`,
    type: 'website',
    locale,
    section: 'Games',
    tags: game.tags || [],
  });
}

export function generateOrderMetadata(
  orderId: string,
  locale: string = 'en'
): Metadata {
  return generateMetadata({
    title: `Order #${orderId}`,
    description: `Track your order #${orderId} status and details.`,
    keywords: ['order', 'track', 'purchase', orderId],
    url: `/orders/track/${orderId}`,
    type: 'website',
    locale,
    noIndex: true, // Don't index order pages
  });
}
