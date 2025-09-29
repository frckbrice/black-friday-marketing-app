import { db } from '@/lib/firebase/config';
import {
  collection,
  getDocs,
  query,
  where,
  orderBy,
  limit as firestoreLimit,
} from 'firebase/firestore';
import { NextRequest, NextResponse } from 'next/server';
import { Product } from '@/types';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ shopId: string }> }
) {
  try {
    const { shopId } = await params;
    const { searchParams } = new URL(request.url);

    const search = searchParams.get('search') || '';
    const category = searchParams.get('category') || '';
    const sortBy = searchParams.get('sortBy') || 'newest';
    const limit = parseInt(searchParams.get('limit') || '50');
    const featured = searchParams.get('featured') === 'true';

    if (!shopId) {
      return NextResponse.json(
        {
          success: false,
          error: 'Shop ID is required',
          message: 'Please provide a valid shop ID',
        },
        { status: 400 }
      );
    }

    // Build Firebase query constraints
    const whereConstraints = [
      where('status', '==', 'ACTIVE'),
      where('shop.id', '==', shopId), // Filter by specific shop
    ];

    // Add category filter if provided
    if (category) {
      whereConstraints.push(where('category', '==', category));
    }

    // Add featured filter if requested
    if (featured) {
      whereConstraints.push(where('isFeatured', '==', true));
    }

    // Add ordering based on sortBy parameter
    const orderConstraints = [];
    switch (sortBy) {
      case 'newest':
        orderConstraints.push(orderBy('createdAt', 'desc'));
        break;
      case 'price-low':
        orderConstraints.push(orderBy('price', 'asc'));
        break;
      case 'price-high':
        orderConstraints.push(orderBy('price', 'desc'));
        break;
      case 'popular':
        orderConstraints.push(orderBy('playedCount', 'desc'));
        break;
      case 'rating':
        orderConstraints.push(orderBy('rating', 'desc'));
        break;
      default:
        orderConstraints.push(orderBy('createdAt', 'desc'));
    }

    // Add limit
    const limitConstraint = firestoreLimit(limit * 2); // Get more to account for client-side filtering

    // Execute Firebase query
    const productsQuery = query(
      collection(db, 'products'),
      ...whereConstraints,
      ...orderConstraints,
      limitConstraint
    );
    const snapshot = await getDocs(productsQuery);

    let products = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    })) as Product[];

    // Apply search filter on the client side (Firebase doesn't support full-text search)
    if (search) {
      const searchTerm = search.toLowerCase();
      products = products.filter(
        product =>
          product.name?.toLowerCase().includes(searchTerm) ||
          product.description?.toLowerCase().includes(searchTerm) ||
          product.tags?.some(tag => tag.toLowerCase().includes(searchTerm))
      );
    }

    // Apply final limit
    products = products.slice(0, limit);

    return NextResponse.json({
      success: true,
      data: products,
      meta: {
        total: products.length,
        shopId,
        filters: {
          search,
          category,
          sortBy,
          featured,
        },
      },
    });
  } catch (error) {
    console.error('Error fetching shop products:', error);

    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch shop products',
        message: 'Unable to retrieve products for this shop',
      },
      { status: 500 }
    );
  }
}
