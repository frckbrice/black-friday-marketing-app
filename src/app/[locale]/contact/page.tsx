import { Metadata } from 'next';
import dynamic from 'next/dynamic';

// Dynamically import client component to prevent build-time evaluation
const ContactPageClient = dynamic(
  () =>
    import('@/components/pages/contact-page/contact-page').then(mod => ({
      default: mod.ContactPageClient,
    })),
  {
    loading: () => (
      <div className='min-h-screen flex items-center justify-center'>
        <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500'></div>
      </div>
    ),
  }
);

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
