import { ProductsPage } from '@/components/features/products/components/products-page';
import { generateMetadata as generateSEOMetadata } from '@/lib/seo/metadata';
import { getPageMetadata } from '@/lib/seo/metadata-translations';
import { Metadata } from 'next';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const pageMeta = getPageMetadata('products', locale as 'en' | 'fr');
  return generateSEOMetadata({
    ...pageMeta,
    locale: locale as 'en' | 'fr',
  });
}

interface ProductsPageProps {
  params: Promise<{
    locale: string;
  }>;
}

export default async function Products({ params }: ProductsPageProps) {
  const { locale } = await params;

  return <ProductsPage locale={locale} />;
}
