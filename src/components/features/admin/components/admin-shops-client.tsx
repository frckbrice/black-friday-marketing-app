'use client';

import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import { AdminShopsPage } from '@/components/features/admin/components/admin-shops';

interface AdminShopsClientProps {
  locale: string;
}

export function AdminShopsClient({ locale }: AdminShopsClientProps) {
  return (
    <AdminLayout>
      <AdminShopsPage locale={locale} />
    </AdminLayout>
  );
}
