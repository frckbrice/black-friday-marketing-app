import { db } from '@/lib/firebase/config';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { NextRequest, NextResponse } from 'next/server';
import { apiLogger } from '@/lib/utils/logger';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limitParam = searchParams.get('limit');
    const limit = limitParam ? parseInt(limitParam, 10) : 5;

    // Validate limit parameter
    if (isNaN(limit) || limit < 1 || limit > 20) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid limit parameter',
          message: 'Limit must be between 1 and 20',
        },
        { status: 400 }
      );
    }

    // Query Firebase for shops with banners (using existing shop banners)
    const shopsQuery = query(
      collection(db, 'shops'),
      where('status', '==', 'active')
    );

    const snapshot = await getDocs(shopsQuery);
    const shops = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    })) as any[];

    // apiLogger.log('shops', shops);
    // Extract banners from all shops and convert to vendor banner format
    const allBanners: any[] = [];

    shops.forEach(shop => {
      // if (shop.banners && Array.isArray(shop.banners) ) {
      //   shop.banners.forEach((banner: any) => {
      //     // Check if banner is active
      //     if (banner.isActive) {
      //       allBanners.push({
      //         id: banner.id,
      //         title: banner.title,
      //         imageUrl: banner.imageUrl,
      //         // linkUrl: banner.ctaLink,
      //         // shopId: shop.id,
      //         // isActive: banner.isActive,
      //         priority: banner.order || 1, // Use order as priority
      //         // startDate: Date.now(), // Shop banners don't have date ranges
      //         // endDate: Date.now() + 365 * 24 * 60 * 60 * 1000, // 1 year from now
      //         // clickCount: 0,
      //         // impressionCount: 0,
      //         // createdAt: Date.now(),
      //         // updatedAt: Date.now(),
      //       });
      //     }
      //   });
      // }else {
      allBanners.push({
        id: shop.id,
        title: shop.name,
        imageUrl: shop.bannerUrl,
        // linkUrl: shop.banner,
        // shopId: shop.id,
        // isActive: shop.status === 'active',
        priority: shop.order || 1, // Use order as priority
        // startDate: Date.now(), // Shop banners don't have date ranges
        // endDate: Date.now() + 365 * 24 * 60 * 60 * 1000, // 1 year from now
        // clickCount: 0,
        // impressionCount: 0,
        // createdAt: Date.now(),
        // updatedAt: Date.now(),
      });
      // }
    });

    // Sort by priority (order) and limit results
    const sortedBanners = allBanners
      .sort((a, b) => a.priority - b.priority)
      .slice(0, limit);

    // apiLogger.log('sortedBanners', sortedBanners);
    // apiLogger.log('allBanners', allBanners);
    return NextResponse.json({
      success: true,
      data: sortedBanners,
      count: sortedBanners.length,
      total: allBanners.length,
    });
  } catch (error) {
    apiLogger.error('Error fetching vendor banners:', error);

    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch vendor banners',
        message: 'Unable to retrieve vendor banners at this time',
      },
      { status: 500 }
    );
  }
}
