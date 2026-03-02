'use client';

import { VendorLayout } from '@/components/features/vendor/vendor-layout';
import { VendorGames } from '@/components/features/vendor/components/vendor-games';

interface VendorGamesClientProps {
  locale: string;
}

export function VendorGamesClient({ locale }: VendorGamesClientProps) {
  return (
    <VendorLayout>
      <VendorGames />
    </VendorLayout>
  );
}
