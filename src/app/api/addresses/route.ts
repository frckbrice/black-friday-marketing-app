import { db } from '@/lib/firebase/config';
import { apiLogger } from '@/lib/utils/api-logger';
import { Address } from '@/types';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { NextResponse } from 'next/server';

const MAX_ADDRESSES = 2;

/**
 * GET /api/addresses?userId={userId}
 * Fetch user addresses from their user document
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }

    // Fetch user document
    const userRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userRef);

    if (!userDoc.exists()) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const userData = userDoc.data();
    const addresses = userData.addresses || [];

    return NextResponse.json(addresses, { status: 200 });
  } catch (error) {
    apiLogger.error('Error fetching addresses:', error);
    return NextResponse.json(
      { error: 'Failed to fetch addresses' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/addresses
 * Add a new address to user document (max 2 addresses)
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId, address } = body;

    if (!userId || !address) {
      return NextResponse.json(
        { error: 'User ID and address are required' },
        { status: 400 }
      );
    }

    // Validate address fields
    const requiredFields = [
      'fullName',
      'phoneNumber',
      'streetAddress',
      'city',
      'state',
      'country',
    ];
    for (const field of requiredFields) {
      if (!address[field]) {
        return NextResponse.json(
          { error: `${field} is required` },
          { status: 400 }
        );
      }
    }

    // Fetch user document
    const userRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userRef);

    if (!userDoc.exists()) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const userData = userDoc.data();
    const existingAddresses: Address[] = userData.addresses || [];

    // Check if user already has max addresses
    if (existingAddresses.length >= MAX_ADDRESSES) {
      return NextResponse.json(
        {
          error: `Maximum ${MAX_ADDRESSES} addresses allowed. Please update an existing address.`,
        },
        { status: 400 }
      );
    }

    // Create new address (we generate a simple ID client-side, not a Firestore doc ID)
    const timestamp = Date.now();
    const newAddress: Address = {
      id: `addr_${timestamp}_${Math.random().toString(36).substr(2, 9)}`,
      userId,
      type: address.type || 'HOME',
      fullName: address.fullName,
      phoneNumber: address.phoneNumber,
      streetAddress: address.streetAddress,
      city: address.city,
      state: address.state,
      postalCode: address.postalCode || '',
      country: address.country,
      additionalInfo: address.additionalInfo || '',
      isDefault:
        existingAddresses.length === 0 ? true : address.isDefault || false,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    // If new address is set as default, unset other defaults
    let updatedAddresses = existingAddresses;
    if (newAddress.isDefault) {
      updatedAddresses = existingAddresses.map(addr => ({
        ...addr,
        isDefault: false,
      }));
    }

    // Add new address
    updatedAddresses.push(newAddress);

    // Update user document with new addresses array
    await updateDoc(userRef, {
      addresses: updatedAddresses,
      updatedAt: timestamp,
    });

    return NextResponse.json(newAddress, { status: 201 });
  } catch (error) {
    apiLogger.error('Error creating address:', error);
    return NextResponse.json(
      { error: 'Failed to create address' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/addresses
 * Update an existing address in user document
 */
export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { userId, addressId, updates } = body;

    if (!userId || !addressId || !updates) {
      return NextResponse.json(
        { error: 'User ID, address ID, and updates are required' },
        { status: 400 }
      );
    }

    // Fetch user document
    const userRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userRef);

    if (!userDoc.exists()) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const userData = userDoc.data();
    const addresses: Address[] = userData.addresses || [];

    // Find address index
    const addressIndex = addresses.findIndex(addr => addr.id === addressId);

    if (addressIndex === -1) {
      return NextResponse.json({ error: 'Address not found' }, { status: 404 });
    }

    // If setting this address as default, unset other defaults
    let updatedAddresses = [...addresses];
    if (updates.isDefault === true) {
      updatedAddresses = addresses.map(addr => ({
        ...addr,
        isDefault: addr.id === addressId,
      }));
    }

    // Update the specific address
    updatedAddresses[addressIndex] = {
      ...updatedAddresses[addressIndex],
      ...updates,
      id: addressId, // Ensure ID doesn't change
      userId, // Ensure userId doesn't change
      updatedAt: Date.now(),
    };

    // Update user document
    await updateDoc(userRef, {
      addresses: updatedAddresses,
      updatedAt: Date.now(),
    });

    return NextResponse.json(updatedAddresses[addressIndex], { status: 200 });
  } catch (error) {
    apiLogger.error('Error updating address:', error);
    return NextResponse.json(
      { error: 'Failed to update address' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/addresses?userId={userId}&addressId={addressId}
 * Delete an address from user document
 */
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const addressId = searchParams.get('addressId');

    if (!userId || !addressId) {
      return NextResponse.json(
        { error: 'User ID and address ID are required' },
        { status: 400 }
      );
    }

    // Fetch user document
    const userRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userRef);

    if (!userDoc.exists()) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const userData = userDoc.data();
    const addresses: Address[] = userData.addresses || [];

    // Filter out the address to delete
    const updatedAddresses = addresses.filter(addr => addr.id !== addressId);

    if (updatedAddresses.length === addresses.length) {
      return NextResponse.json({ error: 'Address not found' }, { status: 404 });
    }

    // If deleted address was default and there are remaining addresses, make the first one default
    if (updatedAddresses.length > 0) {
      const hasDefault = updatedAddresses.some(addr => addr.isDefault);
      if (!hasDefault) {
        updatedAddresses[0].isDefault = true;
        updatedAddresses[0].updatedAt = Date.now();
      }
    }

    // Update user document
    await updateDoc(userRef, {
      addresses: updatedAddresses,
      updatedAt: Date.now(),
    });

    return NextResponse.json(
      { success: true, message: 'Address deleted successfully' },
      { status: 200 }
    );
  } catch (error) {
    apiLogger.error('Error deleting address:', error);
    return NextResponse.json(
      { error: 'Failed to delete address' },
      { status: 500 }
    );
  }
}
