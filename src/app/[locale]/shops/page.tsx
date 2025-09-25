import { Metadata } from 'next';
import { generateMetadata as generateSEOMetadata } from '@/lib/seo/metadata';
import { ShopsPage } from '@/components/features/shops/components/ShopsPage';
import { notFound } from 'next/navigation';

interface ShopsPageProps {
  params: Promise<{
    locale: string;
  }>;
}

export async function generateMetadata({ params }: ShopsPageProps): Promise<Metadata> {
  const { locale } = await params;

  return generateSEOMetadata({
    title:
      locale === 'fr'
        ? 'Boutiques - BlackFriday'
        : 'Shops - BlackFriday',
    description:
      locale === 'fr'
        ? 'Découvrez des boutiques incroyables avec des produits de qualité et un excellent service sur la plateforme BlackFriday'
        : 'Discover amazing shops with quality products and excellent service on BlackFriday platform',
    keywords:
      locale === 'fr'
        ? [
            'boutiques',
            'magasins',
            'produits',
            'boutiques vérifiées',
            'BlackFriday'
          ]
        : [
            'shops',
            'marketplace',
            'products',
            'verified shops',
            'BlackFriday'
          ],
    url: '/shops',
    locale,
    section: 'Shops',
  });
}

export default async function ShopsPageRoute({ params }: ShopsPageProps) {
  const { locale } = await params;

  if (!locale) {
    return notFound();
  }

  return <ShopsPage locale={locale} />;
}
