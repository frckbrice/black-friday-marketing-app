import React from 'react';
import { Metadata } from 'next';
import PaymentSuccessClient from '@/components/features/payment/components/PaymentSuccessClient';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: 'Payment Success | BlackFriday Marketing App',
    description: 'Your payment has been processed successfully',
  };
}

interface PageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    status?: string;
    orderId?: string;
    order_id?: string;
    transactionId?: string;
    transaction_id?: string;
    amount?: string;
    phone?: string;
  }>;
}

export default async function PaymentSuccessPage({ searchParams }: PageProps) {
  const resolvedSearchParams = await searchParams;

  return <PaymentSuccessClient searchParams={resolvedSearchParams} />;
}
