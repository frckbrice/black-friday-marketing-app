import { Metadata } from 'next';
import { ProductsPage } from '@/components/features/products/components/products-page';

export const metadata: Metadata = {
  title: 'Products - BlackFriday',
  description: 'Browse all available products on BlackFriday marketplace',
  keywords: 'products, marketplace, shopping, BlackFriday',
  openGraph: {
    title: 'Products - BlackFriday',
    description: 'Browse all available products on BlackFriday marketplace',
    type: 'website',
  },
};

interface ProductsPageProps {
  params: Promise<{
    locale: string;
  }>;
}

export default async function Products({ params }: ProductsPageProps) {
  const { locale } = await params;

  return <ProductsPage locale={locale} />;
}
