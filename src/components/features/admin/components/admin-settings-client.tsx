'use client';

import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import { AdminSettingsPage } from '@/components/features/admin/components/admin-settings';

interface AdminSettingsClientProps {
  locale: string;
}

export function AdminSettingsClient({ locale }: AdminSettingsClientProps) {
  return (
    <AdminLayout>
      <AdminSettingsPage />
    </AdminLayout>
  );
}
