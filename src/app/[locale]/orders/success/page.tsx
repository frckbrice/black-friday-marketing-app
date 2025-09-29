import React from 'react';
import { Metadata } from 'next';
import OrderSuccessClient from '@/components/features/orders/components/OrderSuccessClient';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: 'Order Success | Lottery App',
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
