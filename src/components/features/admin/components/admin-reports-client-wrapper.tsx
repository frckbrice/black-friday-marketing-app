'use client';

import { LoadingSkeleton } from '@/components/ui/loading-skeleton';
import dynamic from 'next/dynamic';

const DynamicAdminReportsClient = dynamic(
  () =>
    import('./admin-reports-client').then(mod => ({
      default: mod.AdminReportsClient,
    })),
  {
    loading: () => <LoadingSkeleton type='dashboard' />,
    ssr: false,
  }
);

interface AdminReportsClientWrapperProps {
  locale: string;
}

export function AdminReportsClientWrapper({
  locale,
}: AdminReportsClientWrapperProps) {
  return <DynamicAdminReportsClient locale={locale} />;
}
