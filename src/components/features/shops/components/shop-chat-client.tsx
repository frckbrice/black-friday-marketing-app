'use client';

import { ShopChat } from '@/components/features/shops/components/ShopChat';

interface ShopChatClientProps {
  locale: string;
  shopId: string;
}

export function ShopChatClient({ locale, shopId }: ShopChatClientProps) {
  return <ShopChat shopId={shopId} />;
}
