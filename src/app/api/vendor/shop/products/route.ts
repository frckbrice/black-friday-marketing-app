import { firestoreService } from '@/lib/firebase/services';
import { requireRole } from '@/lib/utils/auth-helpers';
import { Product, Shop } from '@/types';
import { NextRequest, NextResponse } from 'next/server';
import { apiLogger } from '@/lib/utils/logger';

export async function GET(request: NextRequest) {
  try {
    // Verify authentication and vendor role
    const user = await requireRole(request, 'VENDOR');

    // Find the vendor's shop using database-level filtering (more efficient)
    const result = await firestoreService.getShops({
      ownerId: user.id,
      limit: 1,
    });
    const vendorShop = result.shops[0];

    if (!vendorShop) {
      return NextResponse.json({ error: 'Shop not found' }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);

    // Enhanced filtering parameters from query string
    const limit = parseInt(searchParams.get('limit') || '50');
    const categoryId = searchParams.get('categoryId') || undefined;
    const status = searchParams.get('status') || undefined;
    const featured = searchParams.get('featured')
      ? searchParams.get('featured') === 'true'
      : undefined;
    const hasLottery = searchParams.get('hasLottery')
      ? searchParams.get('hasLottery') === 'true'
      : undefined;
    const sortBy =
      (searchParams.get('sortBy') as
        | 'createdAt'
        | 'price'
        | 'name'
        | 'rating'
        | 'popularity') || 'createdAt';
    const sortOrder =
      (searchParams.get('sortOrder') as 'asc' | 'desc') || 'desc';
    const priceMin = searchParams.get('priceMin')
      ? parseFloat(searchParams.get('priceMin')!)
      : undefined;
    const priceMax = searchParams.get('priceMax')
      ? parseFloat(searchParams.get('priceMax')!)
      : undefined;
    const tagsParam = searchParams.get('tags');
    const tags = tagsParam ? tagsParam.split(',').filter(Boolean) : undefined;

    // Fetch vendor's products with database-level filtering
    const products = await firestoreService.getProducts({
      shopId: vendorShop.id,
      limit,
      categoryId,
      status: status || 'active', // Default to active products
      featured,
      hasLottery,
      sortBy,
      sortOrder,
      priceMin,
      priceMax,
      tags,
    });

    return NextResponse.json({
      products,
      pagination: {
        limit,
        count: products.length,
        hasMore: products.length === limit,
      },
      filters: {
        shopId: vendorShop.id,
        categoryId,
        status,
        featured,
        hasLottery,
        sortBy,
        sortOrder,
        priceRange: { min: priceMin, max: priceMax },
        tags,
      },
    });
  } catch (error) {
    apiLogger.error('Error fetching vendor products:', error);

    if (error instanceof Error && error.message.includes('required')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Verify authentication and vendor role
    const user = await requireRole(request, 'VENDOR');

    // Find the vendor's shop using database-level filtering
    const result = await firestoreService.getShops({
      ownerId: user.id,
      limit: 1,
    });
    const vendorShop = result.shops[0];

    if (!vendorShop) {
      return NextResponse.json({ error: 'Shop not found' }, { status: 404 });
    }

    const productData = await request.json();

    // Validation: require minimal fields and association
    if (!productData?.name || typeof productData.name !== 'string') {
      return NextResponse.json(
        { error: 'Product name is required' },
        { status: 400 }
      );
    }
    if (productData?.shopId && productData.shopId !== vendorShop.id) {
      return NextResponse.json(
        { error: 'Invalid shop association' },
        { status: 400 }
      );
    }

    // Add enforced shop linkage and defaults
    const newProduct = {
      ...productData,
      shopId: vendorShop.id,
      status: productData.status ?? 'active',
      rating: productData.rating ?? 0,
      reviewsCount: productData.reviewsCount ?? 0,
      likesCount: productData.likesCount ?? 0,
      viewsCount: productData.viewsCount ?? 0,
      playedCount: productData.playedCount ?? 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    } as Record<string, unknown>;

    const productId = await firestoreService.createDocumentWithTimestamps(
      'products',
      newProduct
    );

    // Update shop counters and denormalized list
    const existingProducts = await firestoreService.getProducts({
      shopId: vendorShop.id,
      limit: 1_000,
    });
    const productIds = existingProducts.map((p: Product) => p.id);
    if (!productIds.includes(productId)) productIds.push(productId);
    await firestoreService.updateShop(vendorShop.id, {
      productCount: productIds.length,
      productIds,
      updatedAt: Date.now(),
    });

    return NextResponse.json({ id: productId, ...newProduct });
  } catch (error) {
    apiLogger.error('Error creating product:', error);

    if (error instanceof Error && error.message.includes('required')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
