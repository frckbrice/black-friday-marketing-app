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

// Server-side shop data fetching with Firebase Admin
async function getShopData(shopId: string) {
  try {
    // Use server-side Firebase Admin for SEO metadata generation
    const { adminFirestore } = await import('@/lib/firebase/admin');
    const shopDoc = await adminFirestore.collection('shops').doc(shopId).get();

    if (shopDoc.exists) {
      const data = shopDoc.data();
      return {
        id: shopDoc.id,
        ...data,
      };
    }

    // Development fallback to mock data only if database fetch fails
    if (process.env.NODE_ENV === 'development') {
      return getMockShopById(shopId);
    }

    return null;
  } catch (error) {
    // In development, try mock data as last resort
    if (process.env.NODE_ENV === 'development') {
      return getMockShopById(shopId);
    }

    return null;
  }
}

export async function generateStaticParams() {
  try {
    const { adminFirestore } = await import('@/lib/firebase/admin');
    const shopsSnapshot = await adminFirestore
      .collection('shops')
      .limit(100)
      .get();
    return shopsSnapshot.docs.map(doc => ({ shopId: doc.id }));
  } catch {
    // Fallback to mock shops for development
    return [
      { shopId: 'fashion-hub' },
      { shopId: 'tech-store' },
      { shopId: 'home-garden' },
    ];
  }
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
