'use client';

import { AdminLayout } from '@/components/features/admin/components/admin-layout';
import { AdminWinnersPage } from '@/components/features/admin/components/admin-winners';

interface AdminWinnersClientProps {
  locale: string;
}

export function AdminWinnersClient({ locale }: AdminWinnersClientProps) {
  return (
    <AdminLayout>
      <AdminWinnersPage />
    </AdminLayout>
  );
}
