import { db } from '@/lib/firebase/config';
import { firestoreService } from '@/lib/firebase/services';
import { withRetry } from '@/lib/utils/firestore-retry';
import {
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit as firestoreLimit,
  query,
  where,
} from 'firebase/firestore';
import { NextRequest, NextResponse } from 'next/server';
import { apiLogger } from '@/lib/utils/logger';

/**
 * Optimized Shop Products API
 *
 * This API efficiently fetches products for a specific shop using three approaches:
 * 1. Primary: Use shop.productIds for efficient batch queries (Firestore 'in' operator)
 * 2. Fallback: Query products where product.shop.id matches shopId
 * 3. Cache-optimized with proper pagination and filtering
 *
 * Performance Optimizations:
 * - Batch queries using Firestore 'in' operator (up to 30 IDs per query)
 * - Multiple batched queries for shops with >30 products
 * - Server-side filtering, sorting, and pagination
 * - Proper caching headers and error handling
 * - Firebase offline resilience
 */

interface ShopProductsParams {
  shopId: string;
}

interface ProductQueryParams {
  search?: string;
  category?: string;
  featured?: boolean;
  sortBy?: 'newest' | 'price-low' | 'price-high' | 'popular' | 'rating';
  limit?: number;
  page?: number;
}

const MAX_IN_QUERY_SIZE = 30; // Firestore 'in' operator limit

export async function GET(
  request: NextRequest,
  context: { params: Promise<ShopProductsParams> }
) {
  const startTime = Date.now();

  try {
    const { shopId } = await context.params;
    const { searchParams } = new URL(request.url);

    // Parse query parameters
    const queryParams: ProductQueryParams = {
      search: searchParams.get('search') || undefined,
      category: searchParams.get('category') || undefined,
      featured: searchParams.get('featured') === 'true',
      sortBy:
        (searchParams.get('sortBy') as ProductQueryParams['sortBy']) ||
        'newest',
      limit: parseInt(searchParams.get('limit') || '20'),
      page: parseInt(searchParams.get('page') || '1'),
    };

    apiLogger.log(`🔍 Fetching products for shop ${shopId}:`, {
      queryParams,
      timestamp: new Date().toISOString(),
    });

    // Step 1: Get shop details to check for productIds
    const shop = await getShopWithRetry(shopId);

    if (!shop) {
      return NextResponse.json(
        {
          success: false,
          error: 'Shop not found',
          data: [],
          total: 0,
          hasMore: false,
        },
        { status: 404 }
      );
    }

    // Step 2: Fetch products using optimized approach
    let products = await fetchShopProducts(shop, queryParams);

    // Step 3: Apply additional filtering and sorting
    products = applyFiltersAndSorting(products, queryParams);

    // Step 4: Apply pagination
    const { paginatedProducts, totalCount, hasMore } = applyPagination(
      products,
      queryParams.page || 1,
      queryParams.limit || 20
    );

    const processingTime = Date.now() - startTime;

    apiLogger.log(`✅ Shop products fetch completed:`, {
      shopId,
      shopName: shop.name,
      totalProducts: totalCount,
      returnedProducts: paginatedProducts.length,
      processingTime,
      method: shop.productIds?.length ? 'productIds-batch' : 'shop-field-query',
    });

    // Return results with performance headers
    const response = NextResponse.json({
      success: true,
      data: paginatedProducts,
      total: totalCount,
      page: queryParams.page || 1,
      limit: queryParams.limit || 20,
      hasMore,
      shop: {
        id: shop.id,
        name: shop.name,
        productCount: shop.productCount || shop.productsCount || 0,
      },
      processingTime,
      queryMethod: shop.productIds?.length ? 'batch-query' : 'shop-field-query',
    });

    // Add caching headers for performance
    response.headers.set(
      'Cache-Control',
      'public, s-maxage=300, stale-while-revalidate=600'
    ); // 5min cache, 10min stale
    response.headers.set('X-Processing-Time', processingTime.toString());

    return response;
  } catch (error: any) {
    const processingTime = Date.now() - startTime;

    apiLogger.error('❌ Shop products API error:', {
      error: error.message,
      stack: error.stack,
      processingTime,
    });

    // Enhanced error handling with specific Firebase error codes
    if (error.code === 'unavailable' || error.message.includes('offline')) {
      return NextResponse.json(
        {
          success: false,
          error: 'Database temporarily unavailable. Please try again.',
          code: 'DATABASE_OFFLINE',
          data: [],
          total: 0,
          hasMore: false,
          processingTime,
        },
        {
          status: 503,
          headers: { 'Retry-After': '30' },
        }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch shop products',
        code: 'INTERNAL_ERROR',
        data: [],
        total: 0,
        hasMore: false,
        processingTime,
      },
      { status: 500 }
    );
  }
}

/**
 * Get shop with retry logic and offline resilience
 */
async function getShopWithRetry(shopId: string) {
  try {
    return await withRetry(
      async () => {
        // Try direct Firestore service first
        if (firestoreService.getShop) {
          const shop = await firestoreService.getShop(shopId);
          if (shop) return shop;
        }

        // Fallback to direct Firestore query
        const shopDoc = await getDoc(doc(db, 'shops', shopId));
        if (!shopDoc.exists()) return null;

        return {
          id: shopDoc.id,
          ...shopDoc.data(),
        };
      },
      {
        maxAttempts: 3,
        baseDelay: 500,
        maxDelay: 2000,
      }
    );
  } catch (error) {
    apiLogger.error(`Error fetching shop ${shopId}:`, error);
    return null;
  }
}

/**
 * Fetch shop products using the most efficient approach available
 */
async function fetchShopProducts(shop: any, queryParams: ProductQueryParams) {
  // Method 1: Use shop.productIds for batch queries (most efficient)
  if (
    shop.productIds &&
    Array.isArray(shop.productIds) &&
    shop.productIds.length > 0
  ) {
    apiLogger.log(
      `📦 Using productIds batch query: ${shop.productIds.length} products`
    );
    return await fetchProductsByIds(shop.productIds, queryParams);
  }

  // Method 2: Query products by shop.id field (less efficient but works)
  apiLogger.log(`🔍 Using shop field query for shop: ${shop.id}`);
  return await fetchProductsByShopField(shop.id, queryParams);
}

/**
 * Fetch products by IDs using efficient batch queries
 * Handles shops with >30 products by splitting into multiple queries
 */
async function fetchProductsByIds(
  productIds: string[],
  queryParams: ProductQueryParams
) {
  try {
    // Split productIds into batches of 30 (Firestore 'in' operator limit)
    const batches = [];
    for (let i = 0; i < productIds.length; i += MAX_IN_QUERY_SIZE) {
      batches.push(productIds.slice(i, i + MAX_IN_QUERY_SIZE));
    }

    apiLogger.log(
      `📊 Executing ${batches.length} batch queries for ${productIds.length} products`
    );

    // Execute all batch queries in parallel for performance
    const batchPromises = batches.map(async batch => {
      let baseQuery = query(
        collection(db, 'products'),
        where(documentId(), 'in', batch),
        where('status', '==', 'ACTIVE')
      );

      // Add category filter if specified
      if (queryParams.category) {
        baseQuery = query(
          baseQuery,
          where('category', '==', queryParams.category)
        );
      }

      // Add featured filter if specified
      if (queryParams.featured) {
        baseQuery = query(baseQuery, where('isFeatured', '==', true));
      }

      return await withRetry(() => getDocs(baseQuery), {
        maxAttempts: 3,
        baseDelay: 500,
      });
    });

    // Wait for all batch queries to complete
    const batchResults = await Promise.all(batchPromises);

    // Combine results from all batches
    const allProducts = batchResults.flatMap(snapshot =>
      snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      }))
    );

    apiLogger.log(
      `✅ Batch queries completed: ${allProducts.length} products found`
    );
    return allProducts;
  } catch (error) {
    apiLogger.error('❌ Batch query error:', error);
    throw error;
  }
}

/**
 * Fetch products by querying the shop field (fallback method)
 */
async function fetchProductsByShopField(
  shopId: string,
  queryParams: ProductQueryParams
) {
  try {
    let productsQuery = query(
      collection(db, 'products'),
      where('shop.id', '==', shopId),
      where('status', '==', 'ACTIVE')
    );

    // Add filters
    if (queryParams.category) {
      productsQuery = query(
        productsQuery,
        where('category', '==', queryParams.category)
      );
    }

    if (queryParams.featured) {
      productsQuery = query(productsQuery, where('isFeatured', '==', true));
    }

    // Add basic limit to prevent overwhelming queries
    productsQuery = query(productsQuery, firestoreLimit(200));

    const snapshot = await withRetry(() => getDocs(productsQuery), {
      maxAttempts: 3,
      baseDelay: 500,
    });

    const products = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    }));

    apiLogger.log(
      `✅ Shop field query completed: ${products.length} products found`
    );
    return products;
  } catch (error) {
    apiLogger.error('❌ Shop field query error:', error);
    throw error;
  }
}

/**
 * Apply client-side filtering and sorting for complex operations
 */
function applyFiltersAndSorting(
  products: any[],
  queryParams: ProductQueryParams
) {
  let filtered = [...products];

  // Apply search filter
  if (queryParams.search) {
    const searchTerm = queryParams.search.toLowerCase();
    filtered = filtered.filter(
      product =>
        product.name?.toLowerCase().includes(searchTerm) ||
        product.description?.toLowerCase().includes(searchTerm) ||
        product.tags?.some((tag: string) =>
          tag.toLowerCase().includes(searchTerm)
        )
    );
  }

  // Apply sorting
  if (queryParams.sortBy) {
    switch (queryParams.sortBy) {
      case 'newest':
        filtered.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        break;
      case 'price-low':
        filtered.sort((a, b) => (a.price || 0) - (b.price || 0));
        break;
      case 'price-high':
        filtered.sort((a, b) => (b.price || 0) - (a.price || 0));
        break;
      case 'popular':
        filtered.sort(
          (a, b) =>
            (b.playedCount || b.purchaseCount || 0) -
            (a.playedCount || a.purchaseCount || 0)
        );
        break;
      case 'rating':
        filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      default:
        // Default to newest
        filtered.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    }
  }

  return filtered;
}

/**
 * Apply pagination to the filtered results
 */
function applyPagination(products: any[], page: number, limit: number) {
  const totalCount = products.length;
  const startIndex = (page - 1) * limit;
  const endIndex = startIndex + limit;

  const paginatedProducts = products.slice(startIndex, endIndex);
  const hasMore = endIndex < totalCount;

  return {
    paginatedProducts,
    totalCount,
    hasMore,
  };
}
