import { ContactPageClient } from '@/components/pages/contact-page/contact-page';
import { Metadata } from 'next';

interface ContactPageProps {
  params: Promise<{
    locale: string;
  }>;
}

export const metadata: Metadata = {
  title: 'Contact Us - <Marketing> App',
  description:
    'Get in touch with our support team. We are here to help you with any questions or concerns.',
  keywords: 'contact us, support, help, <Marketing> app, customer service',
};

export default async function ContactPage({ params }: ContactPageProps) {
  const { locale } = await params;
  return <ContactPageClient locale={locale} />;
}
