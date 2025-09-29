// Rate limiter utility to prevent excessive API calls
class RateLimiter {
  private static instance: RateLimiter;
  private callTimes: Map<string, number[]> = new Map();

  public static getInstance(): RateLimiter {
    if (!RateLimiter.instance) {
      RateLimiter.instance = new RateLimiter();
    }
    return RateLimiter.instance;
  }

  public canMakeCall(
    key: string,
    maxCalls: number = 5,
    windowMs: number = 60000
  ): boolean {
    const now = Date.now();
    const calls = this.callTimes.get(key) || [];

    // Remove calls outside the time window
    const validCalls = calls.filter(time => now - time < windowMs);

    if (validCalls.length >= maxCalls) {
      return false;
    }

    // Add current call
    validCalls.push(now);
    this.callTimes.set(key, validCalls);

    return true;
  }

  public reset(key: string): void {
    this.callTimes.delete(key);
  }

  public resetAll(): void {
    this.callTimes.clear();
  }
}

export const rateLimiter = RateLimiter.getInstance();

// Specific rate limiters for different API endpoints
export const streakRateLimiter = {
  canUpdate: (userId: string) =>
    rateLimiter.canMakeCall(`streak_${userId}`, 3, 300000), // 3 calls per 5 minutes
  reset: (userId: string) => rateLimiter.reset(`streak_${userId}`),
};

export const gamificationRateLimiter = {
  canUpdate: (userId: string, endpoint: string) =>
    rateLimiter.canMakeCall(`gamification_${endpoint}_${userId}`, 5, 60000), // 5 calls per minute
  reset: (userId: string, endpoint: string) =>
    rateLimiter.reset(`gamification_${endpoint}_${userId}`),
};
