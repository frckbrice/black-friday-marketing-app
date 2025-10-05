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

// Server-side product data fetching with Firebase and development fallback
async function getProductData(productId: string) {
  try {
    // Try to fetch from Firebase first
    const { firestoreService } = await import('@/lib/firebase/client-services');
    if (firestoreService.getProduct) {
      const product = await firestoreService.getProduct(productId);
      if (product) {
        return product;
      }
    }

    return null;
  } catch {
    return null;
  }
}

// Server-side static params generation
export async function generateStaticParams() {
  const { firestoreService } = await import('@/lib/firebase/client-services');
  if (firestoreService.getProducts) {
    const products = await firestoreService.getProducts();
    return products.map(product => ({ productId: product.id }));
  }
  return [];
}

// Server-side metadata generation
export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { productId } = await params;
  const product = await getProductData(productId);

  if (!product) {
    return {
      title: 'Product Not Found',
      description: 'The requested product could not be found.',
    };
  }

  return generateProductMetadata(product);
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
