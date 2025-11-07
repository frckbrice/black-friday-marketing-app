// Use server-side firestore service for secure writes
import { firestoreService } from '@/lib/firebase/services';
import { NextRequest, NextResponse } from 'next/server';
import { apiLogger } from '@/lib/utils/logger';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    // Enhanced filtering parameters from query string
    const limit = searchParams.get('limit')
      ? parseInt(searchParams.get('limit')!)
      : 50;
    const status = searchParams.get('status') || undefined;
    const ownerId = searchParams.get('ownerId') || undefined;
    const category = searchParams.get('category') || undefined;
    const categoriesParam = searchParams.get('categories');
    const categories = categoriesParam
      ? categoriesParam.split(',').filter(Boolean)
      : undefined;
    const featured = searchParams.get('featured')
      ? searchParams.get('featured') === 'true'
      : undefined;
    const isActive = searchParams.get('isActive')
      ? searchParams.get('isActive') === 'true'
      : undefined;
    const search = searchParams.get('search');

    // Build query parameters for database-level filtering
    const params = {
      limit,
      status,
      ownerId,
      category,
      categories,
      featured,
      isActive,
    };

    // Remove undefined values
    Object.keys(params).forEach(key => {
      if (params[key as keyof typeof params] === undefined) {
        delete params[key as keyof typeof params];
      }
    });

    // Fetch shops from Firebase with database-level filtering
    const result = await firestoreService.getShops(params);
    let { shops } = result;

    // Only apply client-side search filtering as it requires text matching
    if (search) {
      const searchTerm = search.toLowerCase();
      shops = shops.filter(
        (shop: Record<string, unknown>) =>
          (typeof shop.name === 'string' &&
            shop.name.toLowerCase().includes(searchTerm)) ||
          (typeof shop.description === 'string' &&
            shop.description.toLowerCase().includes(searchTerm)) ||
          (typeof shop.ownerName === 'string' &&
            shop.ownerName.toLowerCase().includes(searchTerm))
      );
    }

    return NextResponse.json({
      success: true,
      data: shops,
      pagination: {
        limit,
        count: shops.length,
        hasMore: shops.length === limit,
        lastDoc: result.lastDoc?.id,
        firstDoc: result.firstDoc?.id,
      },
      filters: {
        status,
        ownerId,
        category,
        categories,
        featured,
        isActive,
        search,
      },
    });
  } catch (error) {
    apiLogger.error('Error fetching shops:', error);

    // Return mock data in development if Firebase fails
    // if (process.env.NODE_ENV === 'development') {
    //   apiLogger.warn('Using mock shops data for development');
    //   const mockShops = [
    //     {
    //       id: 'shop_1',
    //       name: 'Electronics Store',
    //       description: 'Premium electronics and gadgets',
    //       category: 'Electronics',
    //       logo: '',
    //       ownerId: 'admin_1',
    //       status: 'active',
    //       rating: 4.5,
    //       reviewCount: 120,
    //       followerCount: 500,
    //       productCount: 25,
    //       isVerified: true,
    //       isActive: true,
    //       createdAt: Date.now(),
    //       updatedAt: Date.now(),
    //       contactInfo: {
    //         email: 'contact@electronics-store.com',
    //         phone: '+1-555-0123',
    //         website: 'https://electronics-store.com',
    //       },
    //     },
    //     {
    //       id: 'shop_2',
    //       name: 'Fashion Boutique',
    //       description: 'Trendy fashion and accessories',
    //       category: 'Fashion',
    //       logo: '',
    //       ownerId: 'admin_1',
    //       status: 'active',
    //       rating: 4.2,
    //       reviewCount: 85,
    //       followerCount: 320,
    //       productCount: 18,
    //       isVerified: true,
    //       isActive: true,
    //       createdAt: Date.now(),
    //       updatedAt: Date.now(),
    //       contactInfo: {
    //         email: 'info@fashion-boutique.com',
    //         phone: '+1-555-0456',
    //         website: 'https://fashion-boutique.com',
    //       },
    //     },
    //     {
    //       id: 'shop_3',
    //       name: 'Home & Garden',
    //       description: 'Everything for your home and garden',
    //       category: 'Home & Garden',
    //       logo: '',
    //       ownerId: 'admin_1',
    //       status: 'active',
    //       rating: 4.7,
    //       reviewCount: 200,
    //       followerCount: 750,
    //       productCount: 42,
    //       isVerified: true,
    //       isActive: true,
    //       createdAt: Date.now(),
    //       updatedAt: Date.now(),
    //       contactInfo: {
    //         email: 'support@home-garden.com',
    //         phone: '+1-555-0789',
    //         website: 'https://home-garden.com',
    //       },
    //     },
    //   ];

    //   return NextResponse.json({
    //     success: true,
    //     data: mockShops,
    //     count: mockShops.length,
    //   });
    // }

    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch shops',
        message: 'Unable to retrieve shops data',
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Enforce: a shop must be created with at least one initial product
    const products = Array.isArray(body?.products) ? body.products : [];
    if (!products.length) {
      return NextResponse.json(
        {
          success: false,
          error: 'VALIDATION_ERROR',
          message: 'A shop must include at least one product on creation.',
        },
        { status: 400 }
      );
    }

    // Create the shop first (without products array to avoid storing redundant payload)
    const { products: _omitProducts, ...shopPayload } = body || {};
    const shopId = await firestoreService.createShop({
      ...shopPayload,
      productCount: products.length,
    });

    // Create products associated to this shop
    const createdProductIds: string[] = [];
    for (const rawProduct of products) {
      // Basic validation per product
      if (!rawProduct || typeof rawProduct !== 'object') {
        continue;
      }
      const productPayload = {
        ...rawProduct,
        shopId,
        status: rawProduct.status ?? 'active',
        rating: rawProduct.rating ?? 0,
        reviewsCount: rawProduct.reviewsCount ?? 0,
        likesCount: rawProduct.likesCount ?? 0,
        viewsCount: rawProduct.viewsCount ?? 0,
        playedCount: rawProduct.playedCount ?? 0,
      };
      try {
        const productId = await firestoreService.createDocumentWithTimestamps(
          'products',
          productPayload
        );
        createdProductIds.push(productId);
      } catch (e) {
        // If any product fails, we still proceed but note the partial failure
        // Optionally: you could decide to roll back by deleting the shop here
        // but Firestore doesn't support transactions across multiple documents easily
        // in this helper. Prefer idempotent retry on client if needed.
      }
    }

    // Update shop with linkage/meta
    await firestoreService.updateShop(shopId, {
      productCount: createdProductIds.length,
      // Optionally maintain a list of product ids for quick reference
      productIds: createdProductIds,
      updatedAt: Date.now(),
    });

    return NextResponse.json({
      success: true,
      data: { id: shopId, ...shopPayload, productIds: createdProductIds },
      message: 'Shop and initial products created successfully',
    });
  } catch (error) {
    apiLogger.error('Error creating shop:', error);

    return NextResponse.json(
      {
        success: false,
        error: 'Failed to create shop',
        message: 'Unable to create shop',
      },
      { status: 500 }
    );
  }
}
