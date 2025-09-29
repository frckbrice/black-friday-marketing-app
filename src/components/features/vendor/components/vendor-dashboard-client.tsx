'use client';

import { VendorLayout } from '@/components/features/vendor/vendor-layout';
import { VendorDashboard } from '@/components/features/vendor/components/vendor-dashboard';

interface VendorDashboardClientProps {
  locale: string;
}

export function VendorDashboardClient({ locale }: VendorDashboardClientProps) {
  return (
    <VendorLayout>
      <VendorDashboard />
    </VendorLayout>
  );
}
