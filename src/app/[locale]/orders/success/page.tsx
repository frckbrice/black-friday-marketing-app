import OrderSuccessClient from '@/components/features/orders/components/OrderSuccessClient';
import { Metadata } from 'next';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: 'Order Success | BlackFriday  Marketing App',
    description: 'Your order has been processed successfully',
  };
}

interface PageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    status?: string;
    orderId?: string;
    transactionId?: string;
  }>;
}

export default async function OrderSuccessPage({ searchParams }: PageProps) {
  const resolvedSearchParams = await searchParams;

  return <OrderSuccessClient searchParams={resolvedSearchParams} />;
}
