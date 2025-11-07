'use client';

import { LoadingSkeleton } from '@/components/ui/loading-skeleton';
import dynamic from 'next/dynamic';

const DynamicAdminWinnersClient = dynamic(
  () =>
    import('./admin-winners-client').then(mod => ({
      default: mod.AdminWinnersClient,
    })),
  {
    loading: () => <LoadingSkeleton type='dashboard' />,
    ssr: false,
  }
);

interface AdminWinnersClientWrapperProps {
  locale: string;
}

export function AdminWinnersClientWrapper({
  locale,
}: AdminWinnersClientWrapperProps) {
  return <DynamicAdminWinnersClient locale={locale} />;
}
