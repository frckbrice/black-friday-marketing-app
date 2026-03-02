import { ProductDetailsPage } from '@/components/features/shops/components/ProductDetailsPage';
import { ServerStructuredData } from '@/components/seo/ServerStructuredData';
import { generateProductMetadata } from '@/lib/seo/metadata';
import { generateProductStructuredData } from '@/lib/seo/structured-data';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';

interface ProductPageProps {
  params: Promise<{
    locale: string;
    productId: string;
  }>;
}

// Server-side product data fetching with Firebase Admin
async function getProductData(productId: string) {
  try {
    // Use server-side Firebase Admin for SEO metadata generation
    const { adminFirestore } = await import('@/lib/firebase/admin');
    const productDoc = await adminFirestore
      .collection('products')
      .doc(productId)
      .get();

    if (productDoc.exists) {
      const data = productDoc.data();
      return {
        id: productDoc.id,
        ...data,
      };
    }

    return null;
  } catch (error) {
    // Silently fail for SEO - return null to show not found metadata
    return null;
  }
}

// Server-side static params generation
export async function generateStaticParams() {
  try {
    const { adminFirestore } = await import('@/lib/firebase/admin');
    const productsSnapshot = await adminFirestore
      .collection('products')
      .limit(100)
      .get();
    return productsSnapshot.docs.map(doc => ({ productId: doc.id }));
  } catch {
    // Return empty array if fetch fails
    return [];
  }
}

// Server-side metadata generation
export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { productId, locale } = await params;
  const product = await getProductData(productId);

  if (!product) {
    return {
      title: 'Product Not Found',
      description: 'The requested product could not be found.',
    };
  }

  return generateProductMetadata(product, locale);
}

// Main component
export default async function ProductPage({ params }: ProductPageProps) {
  const { productId } = await params;
  const product = await getProductData(productId);
  const { locale } = await params;

  if (!product) {
    notFound();
  }

  return (
    <>
      <ServerStructuredData
        data={{
          type: 'Product',
          data: generateProductStructuredData(product),
        }}
      />
      <ProductDetailsPage productId={productId} locale={locale} />
    </>
  );
}
