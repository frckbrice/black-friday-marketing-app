'use client';

import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import { AdminWinnersPage } from '@/components/features/admin/components/admin-winners';

export default function WinnersPageLayout() {
  return (
    <AdminLayout>
      <AdminWinnersPage />
    </AdminLayout>
  );
}
