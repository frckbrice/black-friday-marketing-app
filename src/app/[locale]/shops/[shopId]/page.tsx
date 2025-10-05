import { ShopPage } from '@/components/features/shops/components/ShopPage';
import { ServerStructuredData } from '@/components/seo/ServerStructuredData';
import { generateShopMetadata } from '@/lib/seo/metadata';
import { generateShopStructuredData } from '@/lib/seo/structured-data';
import { notFound } from 'next/navigation';
import { getMockShopById } from '../../../../lib/constants';

interface ShopPageProps {
  params: Promise<{
    locale: string;
    shopId: string;
  }>;
}

// Server-side shop data fetching with database integration
async function getShopData(shopId: string) {
  try {
    // Try to fetch from database via API first
    const baseUrl =
      process.env.APP_URL ||
      process.env.NEXT_PUBLIC_APP_URL ||
      'http://localhost:3000';

    const response = await fetch(`${baseUrl}/api/shops/${shopId}`, {
      cache: 'no-store', // Ensure fresh data
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (response.ok) {
      const data = await response.json();
      if (data && data.success && data.data) {
        return data.data;
      }
    }

    // Try Firebase client services as fallback
    try {
      const { firestoreService } = await import(
        '@/lib/firebase/client-services'
      );
      if (firestoreService.getShop) {
        const shop = await firestoreService.getShop(shopId);
        if (shop) return shop;
      }
    } catch {
      // Firebase fallback failed
    }

    // Development fallback to mock data only if other methods fail
    if (process.env.NODE_ENV === 'development') {
      return getMockShopById(shopId);
    }

    return null;
  } catch {
    // In development, try mock data as last resort
    if (process.env.NODE_ENV === 'development') {
      return getMockShopById(shopId);
    }

    return null;
  }
}

export async function generateStaticParams() {
  // In production, this would fetch from your database
  return [
    { shopId: 'fashion-hub' },
    { shopId: 'tech-store' },
    { shopId: 'home-garden' },
  ];
}

export async function generateMetadata({ params }: ShopPageProps) {
  const { locale, shopId } = await params;
  const shop = await getShopData(shopId);

  if (!shop) {
    return {
      title: 'Shop Not Found',
      description: 'The requested shop could not be found.',
    };
  }

  return generateShopMetadata(shop, locale);
}

export default async function ShopPageLayout({ params }: ShopPageProps) {
  const { shopId, locale } = await params;
  const shop = await getShopData(shopId);

  if (!shop) {
    notFound();
  }

  return (
    <>
      <ServerStructuredData
        data={{
          type: 'Shop',
          data: generateShopStructuredData(shop),
        }}
      />
      <ShopPage shopId={shopId} locale={locale} />
    </>
  );
}
