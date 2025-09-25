'use client';

import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import { AdminSettingsPage } from '@/components/features/admin/components/admin-settings';

export default function SettingsPageLayout() {
  return (
    <AdminLayout>
      <AdminSettingsPage />
    </AdminLayout>
  );
}
