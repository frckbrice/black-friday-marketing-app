'use client';

import React from 'react';
import { AdBanner } from './AdBanner';

/**
 * Example usage of the enhanced AdBanner component with BlackFriday logo
 * This demonstrates how to use the auto-scrolling functionality
 */
export const AdBannerExample = () => {
  return (
    <div className='space-y-4 p-4'>
      {/* Example 1: BlackFriday banner with auto-scroll */}
      <AdBanner
        type='horizontal'
        title='BlackFriday Special Offers'
        description='Get up to 70% off on all products! Limited time offer ending soon.'
        imageUrl='https://images.unsplash.com/photo-1607083206869-4c7672e72a8a?w=800&h=400&fit=crop'
        ctaText='Shop Now'
        ctaUrl='https://example.com/blackfriday'
        company={{
          name: 'BlackFriday Store',
          logo: '/images/blackfriday_logo.jpeg',
        }}
        autoScroll={true}
        scrollInterval={4000} // 4 seconds
        className='max-w-4xl mx-auto'
      />

      {/* Example 2: Vertical banner with faster scroll */}
      <AdBanner
        type='vertical'
        title='Tech Deals of the Day'
        description='Latest gadgets and electronics at unbeatable prices!'
        imageUrl='https://images.unsplash.com/photo-1560472355-a9a6429d1ddd?w=800&h=600&fit=crop'
        ctaText='Explore'
        ctaUrl='https://example.com/tech-deals'
        company={{
          name: 'TechZone',
          logo: '/images/blackfriday_logo.jpeg',
        }}
        autoScroll={true}
        scrollInterval={2500} // 2.5 seconds
        className='max-w-md mx-auto'
      />

      {/* Example 3: Wide banner without additional image (BlackFriday only) */}
      <AdBanner
        type='wide'
        title='BlackFriday Exclusive'
        description='Join millions of shoppers for the biggest sale of the year!'
        ctaText='Join Now'
        ctaUrl='https://example.com/join'
        company={{
          name: 'BlackFriday Platform',
          logo: '/images/blackfriday_logo.jpeg',
        }}
        autoScroll={false} // Only shows BlackFriday logo
        className='max-w-6xl mx-auto'
      />
    </div>
  );
};

export default AdBannerExample;
