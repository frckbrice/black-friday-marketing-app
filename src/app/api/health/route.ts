import { database, db, storage } from '@/lib/firebase/config';
import { apiLogger } from '@/lib/utils/api-logger';
import MemoryManager from '@/lib/utils/memory-manager';
import { get, ref } from 'firebase/database';
import { doc, getDoc } from 'firebase/firestore';
import { getMetadata, ref as storageRef } from 'firebase/storage';
import { NextResponse } from 'next/server';

interface HealthCheck {
  service: string;
  status: 'healthy' | 'degraded' | 'unhealthy';
  responseTime?: number;
  error?: string;
  details?: Record<string, unknown>;
}

interface HealthResponse {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  uptime: number;
  version: string;
  environment: string;
  checks: HealthCheck[];
  system: {
    memory: {
      used: number;
      total: number;
      percentage: number;
    };
    uptime: number;
  };
}

/**
 * GET /api/health
 * Comprehensive health check endpoint for the lottery app
 * Checks Firebase services, external dependencies, and system metrics
 */
export async function GET(request: Request) {
  const startTime = Date.now();
  const timestamp = new Date().toISOString();
  const uptime = process.uptime();

  try {
    const { searchParams } = new URL(request.url);
    const detailed = searchParams.get('detailed') === 'true';
    const quick = searchParams.get('quick') === 'true';

    apiLogger.info('Health check requested', { detailed, quick });

    const checks: HealthCheck[] = [];
    let overallStatus: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';

    // Quick health check - only essential services
    if (quick) {
      const essentialChecks = await Promise.allSettled([
        checkFirestoreHealth(),
        checkRealtimeDatabaseHealth(),
        checkStorageHealth(),
      ]);

      essentialChecks.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          checks.push(result.value);
        } else {
          checks.push({
            service: ['Firestore', 'Realtime Database', 'Storage'][index],
            status: 'unhealthy',
            error: result.reason?.message || 'Unknown error',
          });
        }
      });
    } else {
      // Comprehensive health check
      const healthCheckPromises = [
        checkFirestoreHealth(),
        checkRealtimeDatabaseHealth(),
        checkStorageHealth(),
        checkEnvironmentHealth(),
        checkSystemHealth(),
      ];

      // Add external services if detailed check is requested
      if (detailed) {
        healthCheckPromises.push(
          checkCloudinaryHealth(),
          checkNotificationServicesHealth(),
          checkPaymentServicesHealth()
        );
      }

      const results = await Promise.allSettled(healthCheckPromises);

      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          checks.push(result.value);
        } else {
          const serviceNames = [
            'Firestore',
            'Realtime Database',
            'Storage',
            'Environment',
            'System',
            ...(detailed ? ['Cloudinary', 'Notifications', 'Payments'] : []),
          ];
          checks.push({
            service: serviceNames[index],
            status: 'unhealthy',
            error: result.reason?.message || 'Unknown error',
          });
        }
      });
    }

    // Determine overall status
    const unhealthyCount = checks.filter(c => c.status === 'unhealthy').length;
    const degradedCount = checks.filter(c => c.status === 'degraded').length;

    if (unhealthyCount > 0) {
      overallStatus = 'unhealthy';
    } else if (degradedCount > 0) {
      overallStatus = 'degraded';
    }

    // Get system metrics
    const systemMetrics = await getSystemMetrics();

    const healthResponse: HealthResponse = {
      status: overallStatus,
      timestamp,
      uptime: Math.floor(uptime),
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      checks,
      system: systemMetrics,
    };

    const responseTime = Date.now() - startTime;
    apiLogger.info('Health check completed', {
      status: overallStatus,
      responseTime,
      checksCount: checks.length,
    });

    return NextResponse.json(healthResponse, {
      status: overallStatus === 'unhealthy' ? 503 : 200,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'X-Response-Time': `${responseTime}ms`,
      },
    });
  } catch (error) {
    apiLogger.error('Health check failed', error);

    const errorResponse: HealthResponse = {
      status: 'unhealthy',
      timestamp,
      uptime: Math.floor(uptime),
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      checks: [
        {
          service: 'Health Check',
          status: 'unhealthy',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
      ],
      system: {
        memory: { used: 0, total: 0, percentage: 0 },
        uptime: Math.floor(uptime),
      },
    };

    return NextResponse.json(errorResponse, { status: 503 });
  }
}

/**
 * Check Firestore database health
 */
async function checkFirestoreHealth(): Promise<HealthCheck> {
  const startTime = Date.now();

  try {
    // Test Firestore connection with a simple read operation
    const testDocRef = doc(db, 'health', 'test');
    await getDoc(testDocRef);

    const responseTime = Date.now() - startTime;

    return {
      service: 'Firestore',
      status: 'healthy',
      responseTime,
      details: {
        connected: true,
        responseTime: `${responseTime}ms`,
      },
    };
  } catch (error) {
    return {
      service: 'Firestore',
      status: 'unhealthy',
      error: error instanceof Error ? error.message : 'Connection failed',
    };
  }
}

/**
 * Check Firebase Realtime Database health
 */
async function checkRealtimeDatabaseHealth(): Promise<HealthCheck> {
  const startTime = Date.now();

  try {
    if (!database) {
      return {
        service: 'Realtime Database',
        status: 'degraded',
        error: 'Database not configured',
        details: {
          configured: false,
        },
      };
    }

    // Test Realtime Database connection
    const testRef = ref(database, 'health/test');
    await get(testRef);

    const responseTime = Date.now() - startTime;

    return {
      service: 'Realtime Database',
      status: 'healthy',
      responseTime,
      details: {
        connected: true,
        responseTime: `${responseTime}ms`,
      },
    };
  } catch (error) {
    return {
      service: 'Realtime Database',
      status: 'unhealthy',
      error: error instanceof Error ? error.message : 'Connection failed',
    };
  }
}

/**
 * Check Firebase Storage health
 */
async function checkStorageHealth(): Promise<HealthCheck> {
  const startTime = Date.now();

  try {
    // Test Storage connection with metadata retrieval
    const testRef = storageRef(storage, 'health/test.txt');
    await getMetadata(testRef);

    const responseTime = Date.now() - startTime;

    return {
      service: 'Storage',
      status: 'healthy',
      responseTime,
      details: {
        connected: true,
        responseTime: `${responseTime}ms`,
      },
    };
  } catch (error) {
    // Storage test might fail if file doesn't exist, which is expected
    if (
      error instanceof Error &&
      (error.message.includes('not found') ||
        error.message.includes('object-not-found'))
    ) {
      return {
        service: 'Storage',
        status: 'healthy',
        responseTime: Date.now() - startTime,
        details: {
          connected: true,
          note: 'Storage accessible (test file not found is expected)',
        },
      };
    }

    return {
      service: 'Storage',
      status: 'unhealthy',
      error: error instanceof Error ? error.message : 'Connection failed',
    };
  }
}

/**
 * Check environment configuration health
 */
async function checkEnvironmentHealth(): Promise<HealthCheck> {
  const requiredEnvVars = [
    'NEXT_PUBLIC_FIREBASE_API_KEY',
    'NEXT_PUBLIC_FIREBASE_PROJECT_ID',
    'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN',
    'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET',
    'NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
    'NEXT_PUBLIC_FIREBASE_APP_ID',
  ];

  const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
  const hasDemoConfig =
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY === 'demo-api-key';

  let status: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';
  let error: string | undefined;

  if (missingVars.length > 0) {
    status = 'unhealthy';
    error = `Missing environment variables: ${missingVars.join(', ')}`;
  } else if (hasDemoConfig) {
    status = 'degraded';
    error = 'Using demo configuration - not suitable for production';
  }

  return {
    service: 'Environment',
    status,
    error,
    details: {
      nodeEnv: process.env.NODE_ENV,
      hasDemoConfig,
      missingVars: missingVars.length,
      totalRequired: requiredEnvVars.length,
    },
  };
}

/**
 * Check system health metrics
 */
async function checkSystemHealth(): Promise<HealthCheck> {
  try {
    const memoryStats = MemoryManager.getMemoryStats();
    const memoryTrend = MemoryManager.getMemoryTrend();
    const memoryHealth = MemoryManager.isMemoryHealthy();
    const recommendations = MemoryManager.getRecommendations();

    let status: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';

    // More lenient thresholds for development
    const isDevelopment = process.env.NODE_ENV === 'development';
    const unhealthyThreshold = isDevelopment ? 98 : 95;
    const degradedThreshold = isDevelopment ? 90 : 85;

    if (memoryTrend.current > unhealthyThreshold) {
      status = 'unhealthy';
    } else if (memoryTrend.current > degradedThreshold) {
      status = 'degraded';
    }

    // Override status if memory health check fails
    if (!memoryHealth.healthy) {
      status = 'unhealthy';
    }

    return {
      service: 'System',
      status,
      details: {
        memory: {
          used: memoryStats.heapUsed,
          total: memoryStats.heapTotal,
          percentage: memoryTrend.current,
          rss: memoryStats.rss,
          external: memoryStats.external,
        },
        uptime: Math.floor(process.uptime()),
        nodeVersion: process.version,
        platform: process.platform,
        trend: memoryTrend.trend,
        consecutiveIncreases: memoryTrend.consecutiveIncreases,
        recommendations,
        healthCheck: memoryHealth,
      },
    };
  } catch (error) {
    return {
      service: 'System',
      status: 'unhealthy',
      error: error instanceof Error ? error.message : 'System check failed',
    };
  }
}

/**
 * Check Cloudinary service health
 */
async function checkCloudinaryHealth(): Promise<HealthCheck> {
  const startTime = Date.now();

  try {
    // Check if Cloudinary is configured
    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      return {
        service: 'Cloudinary',
        status: 'degraded',
        error: 'Cloudinary not configured',
        details: {
          configured: false,
        },
      };
    }

    // Test Cloudinary API with a simple request
    const testUrl = `https://api.cloudinary.com/v1_1/${cloudName}/ping`;
    const response = await fetch(testUrl, {
      method: 'GET',
      headers: {
        Authorization: `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString('base64')}`,
      },
    });

    const responseTime = Date.now() - startTime;
    const isHealthy = response.ok;

    return {
      service: 'Cloudinary',
      status: isHealthy ? 'healthy' : 'unhealthy',
      responseTime,
      error: isHealthy ? undefined : `HTTP ${response.status}`,
      details: {
        configured: true,
        responseTime: `${responseTime}ms`,
        statusCode: response.status,
      },
    };
  } catch (error) {
    return {
      service: 'Cloudinary',
      status: 'unhealthy',
      error: error instanceof Error ? error.message : 'Connection failed',
    };
  }
}

/**
 * Check notification services health
 */
async function checkNotificationServicesHealth(): Promise<HealthCheck> {
  try {
    const hasTwilio = !!(
      process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN
    );
    const hasFCM = !!process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID;
    const hasEmail = !!(process.env.SENDGRID_API_KEY || process.env.EMAIL_HOST);

    const configuredServices = [hasTwilio, hasFCM, hasEmail].filter(
      Boolean
    ).length;
    const totalServices = 3;

    let status: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';

    if (configuredServices === 0) {
      status = 'unhealthy';
    } else if (configuredServices < totalServices) {
      status = 'degraded';
    }

    return {
      service: 'Notifications',
      status,
      details: {
        twilio: hasTwilio,
        fcm: hasFCM,
        email: hasEmail,
        configuredServices,
        totalServices,
      },
    };
  } catch (error) {
    return {
      service: 'Notifications',
      status: 'unhealthy',
      error: error instanceof Error ? error.message : 'Check failed',
    };
  }
}

/**
 * Check payment services health
 */
async function checkPaymentServicesHealth(): Promise<HealthCheck> {
  try {
    const hasStripe = !!(
      process.env.STRIPE_SECRET_KEY &&
      process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
    );
    const hasNokash = !!(
      process.env.NOKASH_API_KEY && process.env.NOKASH_SECRET_KEY
    );
    const hasMobileMoney = !!process.env.MOBILE_MONEY_API_KEY;

    const configuredServices = [hasStripe, hasNokash, hasMobileMoney].filter(
      Boolean
    ).length;
    const totalServices = 3;

    let status: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';

    if (configuredServices === 0) {
      status = 'unhealthy';
    } else if (configuredServices < totalServices) {
      status = 'degraded';
    }

    return {
      service: 'Payments',
      status,
      details: {
        stripe: hasStripe,
        nokash: hasNokash,
        mobileMoney: hasMobileMoney,
        configuredServices,
        totalServices,
      },
    };
  } catch (error) {
    return {
      service: 'Payments',
      status: 'unhealthy',
      error: error instanceof Error ? error.message : 'Check failed',
    };
  }
}

/**
 * Get system metrics
 */
async function getSystemMetrics() {
  const memoryUsage = process.memoryUsage();
  const totalMemory = memoryUsage.heapTotal;
  const usedMemory = memoryUsage.heapUsed;
  const memoryPercentage = (usedMemory / totalMemory) * 100;

  return {
    memory: {
      used: Math.round(usedMemory / 1024 / 1024), // MB
      total: Math.round(totalMemory / 1024 / 1024), // MB
      percentage: Math.round(memoryPercentage),
    },
    uptime: Math.floor(process.uptime()),
  };
}
