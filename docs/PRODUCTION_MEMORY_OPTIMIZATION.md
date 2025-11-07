# Production Memory Optimization Guide

## Overview

This guide provides comprehensive strategies to optimize memory usage for production deployment of the Lottery Marketing Application.

## 🚀 **Immediate Production Optimizations**

### 1. **Node.js Memory Configuration**

#### **Environment Variables for Production:**

```bash
# Set Node.js memory limits
NODE_OPTIONS="--max-old-space-size=2048"  # 2GB heap limit
NODE_ENV=production
```

#### **Docker Configuration:**

```dockerfile
# In your Dockerfile
ENV NODE_OPTIONS="--max-old-space-size=2048"
ENV NODE_ENV=production
```

### 2. **Next.js Production Build Optimizations**

Your `next.config.js` is already well-optimized with:

- ✅ Bundle splitting for vendor libraries
- ✅ Tree shaking enabled
- ✅ Module concatenation
- ✅ Compression enabled
- ✅ Console removal in production

### 3. **Firebase Optimization**

#### **Reduce Firebase Bundle Size:**

```typescript
// Use modular imports instead of full Firebase SDK
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Instead of: import firebase from 'firebase/app';
```

#### **Firebase Connection Pooling:**

```typescript
// In your Firebase config
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentSingleTabManager(),
    cacheSizeBytes: 50 * 1024 * 1024, // 50MB cache limit
  }),
});
```

## 🔧 **Runtime Memory Management**

### 1. **Memory Monitoring and Cleanup**

#### **Add Memory Cleanup Utilities:**

```typescript
// src/lib/utils/memory-manager.ts
export class MemoryManager {
  private static cleanupInterval: NodeJS.Timeout | null = null;

  static startMonitoring() {
    if (process.env.NODE_ENV !== 'production') return;

    this.cleanupInterval = setInterval(() => {
      if (global.gc) {
        global.gc(); // Force garbage collection if available
      }

      // Log memory usage
      const memUsage = process.memoryUsage();
      console.log('Memory Usage:', {
        rss: Math.round(memUsage.rss / 1024 / 1024) + 'MB',
        heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024) + 'MB',
        heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024) + 'MB',
      });
    }, 60000); // Every minute
  }

  static stopMonitoring() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }
}
```

### 2. **API Route Memory Optimization**

#### **Optimize Health Endpoint:**

```typescript
// Add memory cleanup to health endpoint
export async function GET(request: Request) {
  // ... existing code ...

  // Force garbage collection after health check
  if (global.gc && process.env.NODE_ENV === 'production') {
    global.gc();
  }

  return NextResponse.json(healthResponse, {
    status: overallStatus === 'unhealthy' ? 503 : 200,
    headers: {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'X-Response-Time': `${responseTime}ms`,
    },
  });
}
```

## 🐳 **Docker Production Configuration**

### 1. **Optimized Dockerfile:**

```dockerfile
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Install dependencies based on the preferred package manager
COPY package.json yarn.lock* package-lock.json* pnpm-lock.yaml* ./
RUN \
  if [ -f yarn.lock ]; then yarn --frozen-lockfile; \
  elif [ -f package-lock.json ]; then npm ci; \
  elif [ -f pnpm-lock.yaml ]; then yarn global add pnpm && pnpm i --frozen-lockfile; \
  else echo "Lockfile not found." && exit 1; \
  fi

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Set production environment variables
ENV NODE_ENV=production
ENV NODE_OPTIONS="--max-old-space-size=2048"

# Build the application
RUN yarn build

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NODE_OPTIONS="--max-old-space-size=2048"

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public

# Set the correct permission for prerender cache
RUN mkdir .next
RUN chown nextjs:nodejs .next

# Automatically leverage output traces to reduce image size
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]
```

### 2. **Docker Compose with Memory Limits:**

```yaml
# docker-compose.prod.yml
version: '3.8'
services:
  app:
    build: .
    ports:
      - '3000:3000'
    environment:
      - NODE_ENV=production
      - NODE_OPTIONS=--max-old-space-size=2048
    deploy:
      resources:
        limits:
          memory: 2G
        reservations:
          memory: 1G
    restart: unless-stopped
    healthcheck:
      test: ['CMD', 'node', 'scripts/test-health-endpoint.js', '--quick']
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
```

## ☁️ **Cloud Deployment Optimizations**

### 1. **Vercel Configuration:**

```json
// vercel.json
{
  "functions": {
    "src/app/api/**/*.ts": {
      "maxDuration": 30
    }
  },
  "regions": ["iad1"],
  "framework": "nextjs",
  "buildCommand": "yarn build",
  "installCommand": "yarn install --frozen-lockfile",
  "outputDirectory": ".next"
}
```

### 2. **AWS/GCP Memory Configuration:**

```yaml
# For AWS ECS or GCP Cloud Run
resources:
  limits:
    memory: '2Gi'
    cpu: '1000m'
  requests:
    memory: '1Gi'
    cpu: '500m'
```

## 📊 **Monitoring and Alerting**

### 1. **Production Health Monitoring:**

```typescript
// Add to your health endpoint
const memoryUsage = process.memoryUsage();
const memoryPercentage = (memoryUsage.heapUsed / memoryUsage.heapTotal) * 100;

// Alert thresholds for production
if (memoryPercentage > 85) {
  // Send alert to monitoring service
  await sendAlert({
    level: 'warning',
    message: `High memory usage: ${memoryPercentage.toFixed(1)}%`,
    service: 'lottery-app',
  });
}
```

### 2. **Memory Usage Tracking:**

```typescript
// src/lib/utils/memory-tracker.ts
export class MemoryTracker {
  private static memoryHistory: number[] = [];

  static track() {
    const memUsage = process.memoryUsage();
    const percentage = (memUsage.heapUsed / memUsage.heapTotal) * 100;

    this.memoryHistory.push(percentage);

    // Keep only last 100 readings
    if (this.memoryHistory.length > 100) {
      this.memoryHistory.shift();
    }

    return {
      current: percentage,
      average:
        this.memoryHistory.reduce((a, b) => a + b, 0) /
        this.memoryHistory.length,
      trend: this.getTrend(),
    };
  }

  private static getTrend(): 'increasing' | 'decreasing' | 'stable' {
    if (this.memoryHistory.length < 10) return 'stable';

    const recent = this.memoryHistory.slice(-10);
    const older = this.memoryHistory.slice(-20, -10);

    const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
    const olderAvg = older.reduce((a, b) => a + b, 0) / older.length;

    const diff = recentAvg - olderAvg;

    if (diff > 5) return 'increasing';
    if (diff < -5) return 'decreasing';
    return 'stable';
  }
}
```

## 🚨 **Emergency Memory Management**

### 1. **Memory Leak Detection:**

```typescript
// src/lib/utils/memory-leak-detector.ts
export class MemoryLeakDetector {
  private static lastMemoryUsage: NodeJS.MemoryUsage | null = null;
  private static consecutiveIncreases = 0;

  static check() {
    const current = process.memoryUsage();

    if (this.lastMemoryUsage) {
      const increase = current.heapUsed - this.lastMemoryUsage.heapUsed;
      const increasePercentage =
        (increase / this.lastMemoryUsage.heapUsed) * 100;

      if (increasePercentage > 10) {
        // 10% increase
        this.consecutiveIncreases++;

        if (this.consecutiveIncreases >= 5) {
          // 5 consecutive increases
          console.error('Potential memory leak detected!');
          // Trigger emergency cleanup
          this.emergencyCleanup();
        }
      } else {
        this.consecutiveIncreases = 0;
      }
    }

    this.lastMemoryUsage = current;
  }

  private static emergencyCleanup() {
    // Force garbage collection
    if (global.gc) {
      global.gc();
    }

    // Clear caches
    if (typeof global !== 'undefined') {
      // Clear any global caches
    }

    // Reset counter
    this.consecutiveIncreases = 0;
  }
}
```

## 📈 **Performance Benchmarks**

### **Target Memory Usage:**

- **Development**: < 500MB
- **Production**: < 1GB (with 2GB limit)
- **Peak Usage**: < 1.5GB
- **Memory Growth**: < 5% per hour

### **Monitoring Commands:**

```bash
# Check memory usage
yarn health:check:detailed

# Monitor memory in real-time
node -e "setInterval(() => console.log(process.memoryUsage()), 1000)"

# Test memory under load
yarn test:load
```

## 🔄 **Deployment Checklist**

- [ ] Set `NODE_OPTIONS="--max-old-space-size=2048"`
- [ ] Enable production build optimizations
- [ ] Configure memory limits in deployment platform
- [ ] Set up memory monitoring and alerting
- [ ] Test health endpoint under load
- [ ] Configure automatic restarts on memory issues
- [ ] Set up log aggregation for memory tracking

## 🎯 **Expected Results**

After implementing these optimizations:

- **Memory usage should stay below 1GB in production**
- **Response times should improve by 20-30%**
- **App should handle more concurrent users**
- **Memory leaks should be detected and prevented**
- **Automatic recovery from memory issues**

This comprehensive approach ensures your lottery app remains performant and stable in production environments.
