'use client';

import { VendorLayout } from '@/components/features/vendor/vendor-layout';
import { VendorAnalytics } from '@/components/features/vendor/components/vendor-analytics';

interface VendorAnalyticsClientProps {
  locale: string;
}

export function VendorAnalyticsClient({ locale }: VendorAnalyticsClientProps) {
  return (
    <VendorLayout>
      <VendorAnalytics />
    </VendorLayout>
  );
}
