import { adminFirestore } from '@/lib/firebase/admin';
import { logger } from '@/lib/utils/logger';

interface DeviceFingerprint {
  userId: string;
  ipAddress: string;
  userAgent: string;
  deviceId: string;
  createdAt: number;
  lastSeen: number;
  referralCount: number;
}

interface ReferralAttempt {
  userId: string;
  referralCode: string;
  ipAddress: string;
  userAgent: string;
  timestamp: number;
  success: boolean;
}

class AntiFraudService {
  // Track device/IP for referral validation
  async trackReferralAttempt(
    userId: string,
    referralCode: string,
    ipAddress: string,
    userAgent: string,
    success: boolean
  ): Promise<void> {
    try {
      const attempt: Omit<ReferralAttempt, 'id'> = {
        userId,
        referralCode,
        ipAddress,
        userAgent,
        timestamp: Date.now(),
        success,
      };

      await adminFirestore.collection('referralAttempts').add(attempt);

      // Update device fingerprint
      await this.updateDeviceFingerprint(userId, ipAddress, userAgent);
    } catch (error) {
      logger.error('Error tracking referral attempt:', error);
    }
  }

  // Check for suspicious referral patterns
  async validateReferralAttempt(
    userId: string,
    ipAddress: string,
    userAgent: string
  ): Promise<{ allowed: boolean; reason?: string }> {
    try {
      const today = new Date().toDateString();

      // Check daily referral attempts from same IP
      const todayAttempts = await adminFirestore
        .collection('referralAttempts')
        .where('ipAddress', '==', ipAddress)
        .where('timestamp', '>=', new Date(today).getTime())
        .get();

      if (todayAttempts.size >= 5) {
        return {
          allowed: false,
          reason: 'Too many referral attempts from this IP today',
        };
      }

      // Check user's referral attempts today
      const userAttempts = await adminFirestore
        .collection('referralAttempts')
        .where('userId', '==', userId)
        .where('timestamp', '>=', new Date(today).getTime())
        .get();

      if (userAttempts.size >= 3) {
        return {
          allowed: false,
          reason: 'Too many referral attempts by this user today',
        };
      }

      // Check for duplicate device fingerprints
      const deviceId = this.generateDeviceId(ipAddress, userAgent);
      const existingFingerprint = await adminFirestore
        .collection('deviceFingerprints')
        .where('deviceId', '==', deviceId)
        .where('userId', '!=', userId)
        .limit(1)
        .get();

      if (!existingFingerprint.empty) {
        logger.warn('Potential duplicate device fingerprint detected', {
          userId,
          deviceId,
          ipAddress,
        });
        return {
          allowed: false,
          reason: 'Device already associated with another user',
        };
      }

      return { allowed: true };
    } catch (error) {
      logger.error('Error validating referral attempt:', error);
      return { allowed: false, reason: 'Validation error' };
    }
  }

  private async updateDeviceFingerprint(
    userId: string,
    ipAddress: string,
    userAgent: string
  ): Promise<void> {
    try {
      const deviceId = this.generateDeviceId(ipAddress, userAgent);
      const fingerprintRef = adminFirestore
        .collection('deviceFingerprints')
        .doc(`${userId}_${deviceId}`);

      const fingerprint: Omit<DeviceFingerprint, 'id'> = {
        userId,
        ipAddress,
        userAgent,
        deviceId,
        createdAt: Date.now(),
        lastSeen: Date.now(),
        referralCount: 1,
      };

      await fingerprintRef.set(fingerprint, { merge: true });
    } catch (error) {
      logger.error('Error updating device fingerprint:', error);
    }
  }

  private generateDeviceId(ipAddress: string, userAgent: string): string {
    // Create a simple hash of IP + User Agent for device identification
    const combined = `${ipAddress}_${userAgent}`;
    let hash = 0;
    for (let i = 0; i < combined.length; i++) {
      const char = combined.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36);
  }

  // Clean up old referral attempts (run periodically)
  async cleanupOldAttempts(daysOld: number = 30): Promise<number> {
    try {
      const cutoffTime = Date.now() - daysOld * 24 * 60 * 60 * 1000;

      const oldAttempts = await adminFirestore
        .collection('referralAttempts')
        .where('timestamp', '<', cutoffTime)
        .limit(1000)
        .get();

      const batch = adminFirestore.batch();
      oldAttempts.docs.forEach(doc => {
        batch.delete(doc.ref);
      });

      await batch.commit();

      logger.info('Cleaned up old referral attempts', {
        count: oldAttempts.size,
      });
      return oldAttempts.size;
    } catch (error) {
      logger.error('Error cleaning up old attempts:', error);
      return 0;
    }
  }

  async getOldAttemptsCount(daysOld: number): Promise<number> {
    try {
      const cutoffTime = Date.now() - daysOld * 24 * 60 * 60 * 1000;
      const oldAttempts = await adminFirestore
        .collection('referralAttempts')
        .where('timestamp', '<', cutoffTime)
        .get();

      return oldAttempts.size;
    } catch (error) {
      logger.error('Error getting old attempts count:', error);
      return 0;
    }
  }
}

export const antiFraudService = new AntiFraudService();
