# Health Endpoint Documentation

## Overview

The health endpoint (`/api/health`) provides comprehensive monitoring and status checking for the Lottery Marketing Application. It checks the health of all critical services, external dependencies, and system metrics.

## Endpoint Details

- **URL**: `/api/health`
- **Method**: `GET`
- **Authentication**: None required
- **Rate Limiting**: No specific limits (designed for monitoring)

## Query Parameters

| Parameter  | Type    | Default | Description                                          |
| ---------- | ------- | ------- | ---------------------------------------------------- |
| `quick`    | boolean | `false` | Perform quick health check (essential services only) |
| `detailed` | boolean | `false` | Include external services and detailed metrics       |

## Response Format

```typescript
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

interface HealthCheck {
  service: string;
  status: 'healthy' | 'degraded' | 'unhealthy';
  responseTime?: number;
  error?: string;
  details?: Record<string, any>;
}
```

## Health Check Services

### Critical Services (Required for App Functionality)

1. **Firestore** - Primary database
2. **Environment** - Configuration validation
3. **System** - Memory and performance metrics

### Optional Services (Can be Degraded)

1. **Realtime Database** - Real-time features
2. **Storage** - File storage
3. **Cloudinary** - Image processing
4. **Notifications** - Push notifications and SMS
5. **Payments** - Payment processing services

## Usage Examples

### Basic Health Check

```bash
curl http://localhost:3000/api/health
```

### Quick Health Check (Essential Services Only)

```bash
curl http://localhost:3000/api/health?quick=true
```

### Detailed Health Check (All Services)

```bash
curl http://localhost:3000/api/health?detailed=true
```

### Using the Test Script

```bash
# Quick health check with formatted output
node scripts/test-health-endpoint.js --quick --format

# Detailed health check with formatted output
node scripts/test-health-endpoint.js --detailed --format

# Raw JSON output
node scripts/test-health-endpoint.js --detailed
```

## Response Status Codes

| Status Code | Description                   |
| ----------- | ----------------------------- |
| `200`       | All services healthy          |
| `503`       | Service unhealthy or degraded |

## Health Status Levels

### Healthy ✅

- All critical services are operational
- Response times are within acceptable limits
- No errors detected

### Degraded ⚠️

- Some optional services are unavailable
- Performance may be impacted
- Core functionality remains available

### Unhealthy ❌

- Critical services are down
- App functionality is compromised
- Immediate attention required

## Monitoring Integration

### Health Check Utility

The health check utility provides helper functions for monitoring:

```typescript
import {
  quickHealthCheck,
  detailedHealthCheck,
  createHealthMonitor,
} from '@/lib/utils/health-check';

// Quick check
const status = await quickHealthCheck();
console.log('App is healthy:', status.isHealthy);

// Detailed check
const detailedStatus = await detailedHealthCheck();

// Continuous monitoring
const monitor = createHealthMonitor();
monitor.onStatusChange(status => {
  if (status.isUnhealthy) {
    console.error('App is unhealthy!');
  }
});
monitor.start(30000); // Check every 30 seconds
```

### Monitoring Setup

1. **Uptime Monitoring**: Use services like UptimeRobot or Pingdom
2. **Application Monitoring**: Integrate with services like DataDog or New Relic
3. **Logging**: Monitor health check logs for patterns and issues

## Environment Variables

The health endpoint checks for the following environment variables:

### Required

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

### Optional (for detailed checks)

- `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `TWILIO_ACCOUNT_SID`
- `TWILIO_AUTH_TOKEN`
- `SENDGRID_API_KEY`
- `STRIPE_SECRET_KEY`
- `NOKASH_API_KEY`

## Troubleshooting

### Common Issues

1. **Firebase Connection Issues**
   - Check Firebase configuration
   - Verify network connectivity
   - Check Firebase project status

2. **Environment Configuration**
   - Ensure all required environment variables are set
   - Verify no demo configuration in production

3. **Memory Issues**
   - Monitor memory usage
   - Check for memory leaks
   - Consider scaling resources

### Debug Mode

Enable debug logging by setting the log level in your environment:

```bash
NODE_ENV=development
```

## Security Considerations

- Health endpoint is public (no authentication required)
- No sensitive data is exposed in health responses
- Response times and error messages are safe to log
- Environment variable names are shown but not values

## Performance Impact

- Quick checks: ~100-500ms
- Detailed checks: ~500-2000ms
- Designed for monitoring without impacting app performance
- Caching headers prevent unnecessary requests

## Integration with CI/CD

### GitHub Actions Example

```yaml
- name: Health Check
  run: |
    node scripts/test-health-endpoint.js --quick
    if [ $? -ne 0 ]; then
      echo "Health check failed"
      exit 1
    fi
```

### Docker Health Check

```dockerfile
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD node scripts/test-health-endpoint.js --quick || exit 1
```

## Best Practices

1. **Regular Monitoring**: Check health every 30-60 seconds
2. **Alert Thresholds**: Set up alerts for degraded/unhealthy status
3. **Logging**: Log health check results for analysis
4. **Documentation**: Keep this documentation updated
5. **Testing**: Test health endpoint in all environments
