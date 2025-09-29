import { MetadataRoute } from 'next';

export interface SitemapEntry {
  url: string;
  lastModified?: Date;
  changeFrequency?:
    | 'always'
    | 'hourly'
    | 'daily'
    | 'weekly'
    | 'monthly'
    | 'yearly'
    | 'never';
  priority?: number;
}

export function generateSitemap(
  entries: SitemapEntry[]
): MetadataRoute.Sitemap {
  return entries.map(entry => ({
    url: entry.url,
    lastModified: entry.lastModified || new Date(),
    changeFrequency: entry.changeFrequency || 'weekly',
    priority: entry.priority || 0.5,
  }));
}

export async function getStaticSitemapEntries(): Promise<SitemapEntry[]> {
  const baseUrl = 'https://blackfriday-app.vercel.app';
  const locales = ['en', 'fr'];

  const staticPages = [
    '',
    '/about',
    '/games',
    '/winners',
    '/auth/login',
    '/auth/register',
    '/auth/forgot-password',
    '/cart',
    '/checkout',
    '/dashboard',
    '/profile',
    '/profile/orders',
    '/profile/gamification',
    '/vendor-application',
    '/vendor-dashboard',
    '/vendor-dashboard/analytics',
    '/vendor-dashboard/create-game',
    '/vendor-dashboard/games',
    '/admin',
    '/admin/games',
    '/admin/users',
    '/admin/vendors',
    '/admin/winners',
    '/admin/analytics',
    '/admin/analytics/revenue',
    '/admin/analytics/users',
    '/admin/marketplace',
    '/admin/notifications',
    '/admin/reports',
    '/admin/roles',
    '/admin/scan-events',
    '/admin/settings',
    '/admin/vendor-applications',
    '/admin/admins',
    '/admin/categories',
    '/admin/create-game',
  ];

  const entries: SitemapEntry[] = [];

  // Add static pages for each locale
  for (const locale of locales) {
    for (const page of staticPages) {
      entries.push({
        url: `${baseUrl}/${locale}${page}`,
        lastModified: new Date(),
        changeFrequency: page === '' ? 'daily' : 'weekly',
        priority: page === '' ? 1.0 : 0.8,
      });
    }
  }

  return entries;
}

export async function getDynamicSitemapEntries(): Promise<SitemapEntry[]> {
  const baseUrl = 'https://blackfriday-app.vercel.app';
  const locales = ['en', 'fr'];
  const entries: SitemapEntry[] = [];

  // Fetch real data from database
  let shops: Array<{ id: string; name: string; updatedAt: Date }> = [];
  let products: Array<{ id: string; name: string; updatedAt: Date }> = [];
  let games: Array<{ id: string; title: string; updatedAt: Date }> = [];

  try {
    // Import Firebase functions
    const { collection, getDocs } = await import('firebase/firestore');
    const { db } = await import('@/lib/firebase/config');

    // Fetch shops
    const shopsSnapshot = await getDocs(collection(db, 'shops'));
    shops = shopsSnapshot.docs.map(doc => ({
      id: doc.id,
      name: doc.data().name || 'Unknown Shop',
      updatedAt: doc.data().updatedAt?.toDate() || new Date(),
    }));

    // Fetch products  
    const productsSnapshot = await getDocs(collection(db, 'products'));
    products = productsSnapshot.docs.map(doc => ({
      id: doc.id,
      name: doc.data().name || 'Unknown Product',
      updatedAt: doc.data().updatedAt?.toDate() || new Date(),
    }));

    // Fetch games
    const gamesSnapshot = await getDocs(collection(db, 'games'));
    games = gamesSnapshot.docs.map(doc => ({
      id: doc.id,
      title: doc.data().title || 'Unknown Game',
      updatedAt: doc.data().updatedAt?.toDate() || new Date(),
    }));

  } catch (error) {
    console.error('Error fetching sitemap data:', error);
    // Fallback to empty arrays if database fetch fails
    shops = [];
    products = [];
    games = [];
  }

  // Add shop pages
  for (const locale of locales) {
    for (const shop of shops) {
      entries.push({
        url: `${baseUrl}/${locale}/shops/${shop.id}`,
        lastModified: shop.updatedAt,
        changeFrequency: 'daily',
        priority: 0.7,
      });

      // Add shop chat pages
      entries.push({
        url: `${baseUrl}/${locale}/shops/${shop.id}/chat`,
        lastModified: shop.updatedAt,
        changeFrequency: 'weekly',
        priority: 0.5,
      });
    }
  }

  // Add product pages
  for (const locale of locales) {
    for (const product of products) {
      entries.push({
        url: `${baseUrl}/${locale}/products/${product.id}`,
        lastModified: product.updatedAt,
        changeFrequency: 'weekly',
        priority: 0.6,
      });
    }
  }

  // Add game pages (if they have individual pages)
  for (const locale of locales) {
    for (const game of games) {
      entries.push({
        url: `${baseUrl}/${locale}/games/${game.id}`,
        lastModified: game.updatedAt,
        changeFrequency: 'daily',
        priority: 0.8,
      });
    }
  }

  return entries;
}

export async function getAllSitemapEntries(): Promise<SitemapEntry[]> {
  const staticEntries = await getStaticSitemapEntries();
  const dynamicEntries = await getDynamicSitemapEntries();

  return [...staticEntries, ...dynamicEntries];
}
