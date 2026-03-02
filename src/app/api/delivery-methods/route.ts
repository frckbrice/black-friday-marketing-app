import { NextResponse } from 'next/server';
import { apiLogger } from '@/lib/utils/api-logger';

// Default delivery methods - these are standard options available to all shops
const defaultDeliveryMethods = [
  {
    id: 'pickup',
    name: 'Store Pickup',
    description: 'Pick up your order from the shop location',
    price: 0,
    currency: 'XAF',
    estimatedDays: 0,
    isAvailable: true,
    type: 'PICKUP',
  },
  {
    id: 'standard',
    name: 'Standard Delivery',
    description: 'Delivery within 3-5 business days',
    price: 2500,
    currency: 'XAF',
    estimatedDays: 4,
    isAvailable: true,
    type: 'HOME_DELIVERY',
  },
  {
    id: 'express',
    name: 'Express Delivery',
    description: 'Next day delivery for urgent orders',
    price: 5000,
    currency: 'XAF',
    estimatedDays: 1,
    isAvailable: true,
    type: 'HOME_DELIVERY',
  },
  {
    id: 'same-day',
    name: 'Same Day Delivery',
    description: 'Order before 12 PM for same day delivery',
    price: 8000,
    currency: 'XAF',
    estimatedDays: 0,
    isAvailable: true,
    type: 'HOME_DELIVERY',
  },
];

/**
 * GET /api/delivery-methods
 * Returns available delivery methods
 * Query params:
 *   - shopId (optional): Filter by shop if needed in future
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    // Acknowledge shopId parameter but don't use it for now
    void searchParams.get('shopId');

    // For now, return all available delivery methods
    // In the future, you could filter by shop or fetch from database
    const availableMethods = defaultDeliveryMethods.filter(
      method => method.isAvailable
    );

    return NextResponse.json(availableMethods, {
      status: 200,
      headers: {
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200',
      },
    });
  } catch (error) {
    apiLogger.error('Error fetching delivery methods:', error);
    return NextResponse.json(
      { error: 'Failed to fetch delivery methods' },
      { status: 500 }
    );
  }
}
