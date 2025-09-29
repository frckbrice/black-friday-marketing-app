import { firestoreService } from '@/lib/firebase/client-services';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = searchParams.get('limit');
    const status = searchParams.get('status');
    const category = searchParams.get('category');
    const search = searchParams.get('search');

    // Build query parameters
    const params: Record<string, string | number> = {};
    if (limit) params.limit = parseInt(limit);
    if (status) params.status = status;

    // Fetch shops from Firebase
    const shops = await firestoreService.getShops(params);

    // If no shops found in Firebase, use mock data for development
    let filteredShops = shops;
    if (shops.length === 0 && process.env.NODE_ENV === 'development') {
      // console.log('No shops found in Firebase, using mock data');
      filteredShops = [
        {
          id: 'shop_1',
          name: 'Electronics Store',
          description: 'Premium electronics and gadgets',
          category: 'Electronics',
          logo: '',
          ownerId: 'admin_1',
          status: 'active',
          rating: 4.5,
          reviewCount: 120,
          followerCount: 500,
          productCount: 25,
          isVerified: true,
          isActive: true,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          contactInfo: {
            email: 'contact@electronics-store.com',
            phone: '+1-555-0123',
            website: 'https://electronics-store.com',
          },
        },
        {
          id: 'shop_2',
          name: 'Fashion Boutique',
          description: 'Trendy fashion and accessories',
          category: 'Fashion',
          logo: '',
          ownerId: 'admin_1',
          status: 'active',
          rating: 4.2,
          reviewCount: 85,
          followerCount: 320,
          productCount: 18,
          isVerified: true,
          isActive: true,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          contactInfo: {
            email: 'info@fashion-boutique.com',
            phone: '+1-555-0456',
            website: 'https://fashion-boutique.com',
          },
        },
      ];
    }

    if (category) {
      filteredShops = filteredShops.filter(
        (shop: Record<string, unknown>) =>
          shop.category === category ||
          (Array.isArray(shop.categories) && shop.categories.includes(category))
      );
    }

    if (search) {
      const searchTerm = search.toLowerCase();
      filteredShops = filteredShops.filter(
        (shop: Record<string, unknown>) =>
          (typeof shop.name === 'string' &&
            shop.name.toLowerCase().includes(searchTerm)) ||
          (typeof shop.description === 'string' &&
            shop.description.toLowerCase().includes(searchTerm))
      );
    }

    return NextResponse.json({
      success: true,
      data: filteredShops,
      count: filteredShops.length,
    });
  } catch (error) {
    console.error('Error fetching shops:', error);

    // Return mock data in development if Firebase fails
    if (process.env.NODE_ENV === 'development') {
      console.warn('Using mock shops data for development');
      const mockShops = [
        {
          id: 'shop_1',
          name: 'Electronics Store',
          description: 'Premium electronics and gadgets',
          category: 'Electronics',
          logo: '',
          ownerId: 'admin_1',
          status: 'active',
          rating: 4.5,
          reviewCount: 120,
          followerCount: 500,
          productCount: 25,
          isVerified: true,
          isActive: true,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          contactInfo: {
            email: 'contact@electronics-store.com',
            phone: '+1-555-0123',
            website: 'https://electronics-store.com',
          },
        },
        {
          id: 'shop_2',
          name: 'Fashion Boutique',
          description: 'Trendy fashion and accessories',
          category: 'Fashion',
          logo: '',
          ownerId: 'admin_1',
          status: 'active',
          rating: 4.2,
          reviewCount: 85,
          followerCount: 320,
          productCount: 18,
          isVerified: true,
          isActive: true,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          contactInfo: {
            email: 'info@fashion-boutique.com',
            phone: '+1-555-0456',
            website: 'https://fashion-boutique.com',
          },
        },
        {
          id: 'shop_3',
          name: 'Home & Garden',
          description: 'Everything for your home and garden',
          category: 'Home & Garden',
          logo: '',
          ownerId: 'admin_1',
          status: 'active',
          rating: 4.7,
          reviewCount: 200,
          followerCount: 750,
          productCount: 42,
          isVerified: true,
          isActive: true,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          contactInfo: {
            email: 'support@home-garden.com',
            phone: '+1-555-0789',
            website: 'https://home-garden.com',
          },
        },
      ];

      return NextResponse.json({
        success: true,
        data: mockShops,
        count: mockShops.length,
      });
    }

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

    // Create a new shop
    const shopId = await firestoreService.createShop(body);

    return NextResponse.json({
      success: true,
      data: { id: shopId, ...body },
      message: 'Shop created successfully',
    });
  } catch (error) {
    console.error('Error creating shop:', error);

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
