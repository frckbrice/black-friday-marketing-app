import { NextRequest, NextResponse } from 'next/server';
import { getAuth } from 'firebase-admin/auth';
import {
  getApps,
  initializeApp as initializeAdminApp,
  cert,
} from 'firebase-admin/app';
import { getStorage as getAdminStorage } from 'firebase-admin/storage';
import { apiLogger } from '@/lib/utils/logger';

// Initialize Firebase Admin (server-side)
let adminApp: unknown;
try {
  if (!getApps().length) {
    adminApp = initializeAdminApp({
      credential: cert({
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL!,
        privateKey:
          process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n') || '',
      }),
      storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET!,
    });
  } else {
    adminApp = getApps()[0];
  }
} catch (error) {
  apiLogger.error('Firebase Admin initialization error:', error);
}

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const authHeader = request.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Missing or invalid authorization header' },
        { status: 401 }
      );
    }

    const idToken = authHeader.split('Bearer ')[1];
    let decodedToken;

    try {
      decodedToken = await getAuth().verifyIdToken(idToken);
    } catch (error) {
      return NextResponse.json(
        { error: 'Invalid authentication token' },
        { status: 401 }
      );
    }

    // Parse form data
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const directory = formData.get('directory') as string;
    const userId = formData.get('userId') as string;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (!directory) {
      return NextResponse.json(
        { error: 'No directory provided' },
        { status: 400 }
      );
    }

    // Validate user authorization
    if (userId && userId !== decodedToken.uid) {
      return NextResponse.json(
        { error: 'Unauthorized: User ID mismatch' },
        { status: 403 }
      );
    }

    // Generate file path
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(2, 15);
    const sanitizedFileName = file.name
      .replace(/[^a-zA-Z0-9.-]/g, '_')
      .toLowerCase();

    const filePath = userId
      ? `${directory}/${userId}/${timestamp}_${randomId}_${sanitizedFileName}`
      : `${directory}/${timestamp}_${randomId}_${sanitizedFileName}`;

    // Convert file to buffer
    const buffer = Buffer.from(await file.arrayBuffer());

    // Upload to Firebase Storage using Admin SDK
    const bucket = getAdminStorage().bucket();
    const fileRef = bucket.file(filePath);

    await fileRef.save(buffer, {
      metadata: {
        contentType: file.type,
        customMetadata: {
          uploadedBy: decodedToken.uid,
          originalName: file.name,
          uploadedAt: new Date().toISOString(),
        },
      },
    });

    // Make file publicly readable
    await fileRef.makePublic();

    // Generate public URL
    const url = `https://storage.googleapis.com/${process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET}/${filePath}`;

    return NextResponse.json({
      success: true,
      url,
      path: filePath,
      metadata: {
        size: file.size,
        type: file.type,
        name: file.name,
      },
    });
  } catch (error) {
    apiLogger.error('Upload error:', error);
    return NextResponse.json(
      {
        error: 'Upload failed',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
