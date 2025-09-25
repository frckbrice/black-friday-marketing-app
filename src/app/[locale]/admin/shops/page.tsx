'use client';

import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import { AdminShopsPage } from '@/components/features/admin/components/admin-shops';

export default function AdminShops() {
  return (
    <AdminLayout>
      <AdminShopsPage />
    </AdminLayout>
  );
}
