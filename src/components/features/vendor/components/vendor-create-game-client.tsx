'use client';

import { VendorLayout } from '@/components/features/vendor/vendor-layout';
import { CreateGame } from '@/components/features/vendor/components/create-game';

interface VendorCreateGameClientProps {
  locale: string;
}

export function VendorCreateGameClient({
  locale,
}: VendorCreateGameClientProps) {
  return (
    <VendorLayout>
      <CreateGame />
    </VendorLayout>
  );
}
