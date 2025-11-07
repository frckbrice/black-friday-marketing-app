'use client';

import Script from 'next/script';

interface GoogleAnalyticsProps {
  trackingId: string;
}

export function GoogleAnalytics({ trackingId }: GoogleAnalyticsProps) {
  if (!trackingId) {
    return null;
  }

  // Use the final URL without redirects - Google Tag Manager doesn't redirect, but ensure direct access
  const gtagUrl = `https://www.googletagmanager.com/gtag/js?id=${trackingId}`;

  return (
    <>
      <Script
        src={gtagUrl}
        strategy='afterInteractive'
        onError={e => {
          console.error('Google Analytics script failed to load:', e);
        }}
      />
      <Script id='google-analytics' strategy='afterInteractive'>
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${trackingId}');
        `}
      </Script>
    </>
  );
}
