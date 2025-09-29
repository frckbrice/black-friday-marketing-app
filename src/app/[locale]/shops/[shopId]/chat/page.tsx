import { notFound } from 'next/navigation';
import { ShopChatClient } from '@/components/features/shops/components/shop-chat-client';
import { generateMetadata as generateSEOMetadata } from '@/lib/seo/metadata';

interface ShopChatPageProps {
  params: Promise<{
    locale: string;
    shopId: string;
  }>;
}

export async function generateMetadata({ params }: ShopChatPageProps) {
  const { locale, shopId } = await params;

  return generateSEOMetadata({
    title:
      locale === 'fr'
        ? 'Chat Boutique - Support Client'
        : 'Shop Chat - Customer Support',
    description:
      locale === 'fr'
        ? 'Discutez avec le support client de la boutique pour obtenir de l\'aide'
        : 'Chat with shop customer support to get assistance',
    url: `/shops/${shopId}/chat`,
    locale,
    section: 'Support',
  });
}

export default async function ShopChatPage({ params }: ShopChatPageProps) {
  const { locale, shopId } = await params;

  if (!shopId) {
    notFound();
  }

  return <ShopChatClient locale={locale} shopId={shopId} />;
}
