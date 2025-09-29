// Authentication configuration and mock data
import { Permission } from '@/types';

// User role configurations
export const USER_ROLES = {
  USER: {
    id: 'USER',
    name: 'User',
    description: 'Regular platform user',
    permissions: ['games.play', 'profile.edit', 'tickets.view'] as Permission[],
    color: '#10B981',
    icon: '👤',
  },
  VENDOR: {
    id: 'VENDOR',
    name: 'Vendor',
    description: 'Verified business vendor',
    permissions: [
      'games.play',
      'profile.edit',
      'tickets.view',
      'games.create',
      'games.manage',
      'analytics.view',
      'ads.create',
    ] as Permission[],
    color: '#3B82F6',
    icon: '🏪',
  },
  ADMIN: {
    id: 'ADMIN',
    name: 'Administrator',
    description: 'Platform administrator',
    permissions: [
      'games.play',
      'profile.edit',
      'tickets.view',
      'games.create',
      'games.manage',
      'analytics.view',
      'ads.create',
      'users.manage',
      'vendors.manage',
      'settings.manage',
      'reports.generate',
    ] as Permission[],
    color: '#EF4444',
    icon: '👑',
  },
};

// Authentication provider configurations
export const AUTH_PROVIDERS = {
  EMAIL: {
    id: 'email',
    name: 'Email',
    icon: '📧',
    enabled: true,
    requiresVerification: true,
  },
  GOOGLE: {
    id: 'google',
    name: 'Google',
    icon: '🔍',
    enabled: true,
    requiresVerification: false,
  },
  PHONE: {
    id: 'phone',
    name: 'Phone',
    icon: '📱',
    enabled: false, // Disabled until Twilio setup
    requiresVerification: true,
  },
} as const;

// Password requirements
export const PASSWORD_REQUIREMENTS = {
  minLength: 6,
  maxLength: 128,
  requireUppercase: false,
  requireLowercase: false,
  requireNumbers: false,
  requireSpecialChars: false,
  prohibitCommonPasswords: true,
} as const;

// Session configurations
export const SESSION_CONFIG = {
  maxSessions: 5, // Maximum concurrent sessions per user
  sessionTimeout: 30 * 24 * 60 * 60 * 1000, // 30 days
  refreshTokenTimeout: 90 * 24 * 60 * 60 * 1000, // 90 days
  rememberMeDuration: 365 * 24 * 60 * 60 * 1000, // 1 year
} as const;

// Verification settings
export const VERIFICATION_CONFIG = {
  email: {
    codeLength: 6,
    codeExpiry: 10 * 60 * 1000, // 10 minutes
    maxAttempts: 3,
    resendDelay: 60 * 1000, // 1 minute
  },
  phone: {
    codeLength: 6,
    codeExpiry: 5 * 60 * 1000, // 5 minutes
    maxAttempts: 3,
    resendDelay: 30 * 1000, // 30 seconds
  },
} as const;

// Rate limiting configurations
export const RATE_LIMITS = {
  login: {
    maxAttempts: 5,
    windowMs: 15 * 60 * 1000, // 15 minutes
    blockDuration: 30 * 60 * 1000, // 30 minutes
  },
  registration: {
    maxAttempts: 3,
    windowMs: 60 * 60 * 1000, // 1 hour
    blockDuration: 24 * 60 * 60 * 1000, // 24 hours
  },
  passwordReset: {
    maxAttempts: 5,
    windowMs: 60 * 60 * 1000, // 1 hour
    blockDuration: 24 * 60 * 60 * 1000, // 24 hours
  },
} as const;

// Mock user data for development
export const MOCK_USERS = [
  {
    id: 'user_1',
    email: 'user@example.com',
    firstName: 'John',
    lastName: 'Doe',
    role: 'USER',
    emailVerified: true,
    phoneVerified: false,
    createdAt: Date.now() - 30 * 24 * 60 * 60 * 1000, // 30 days ago
    lastLogin: Date.now() - 24 * 60 * 60 * 1000, // 1 day ago
    avatar: null,
    preferences: {
      language: 'en',
      currency: 'XAF',
      notifications: {
        email: true,
        push: true,
        sms: false,
      },
    },
  },
  {
    id: 'vendor_1',
    email: 'vendor@example.com',
    firstName: 'Jane',
    lastName: 'Smith',
    role: 'VENDOR',
    emailVerified: true,
    phoneVerified: true,
    createdAt: Date.now() - 60 * 24 * 60 * 60 * 1000, // 60 days ago
    lastLogin: Date.now() - 2 * 60 * 60 * 1000, // 2 hours ago
    avatar: null,
    companyName: 'Smith Electronics',
    vendorStatus: 'APPROVED',
    preferences: {
      language: 'en',
      currency: 'XAF',
      notifications: {
        email: true,
        push: true,
        sms: true,
      },
    },
  },
  {
    id: 'admin_1',
    email: 'admin@example.com',
    firstName: 'Admin',
    lastName: 'User',
    role: 'ADMIN',
    emailVerified: true,
    phoneVerified: true,
    createdAt: Date.now() - 365 * 24 * 60 * 60 * 1000, // 1 year ago
    lastLogin: Date.now() - 30 * 60 * 1000, // 30 minutes ago
    avatar: null,
    preferences: {
      language: 'en',
      currency: 'XAF',
      notifications: {
        email: true,
        push: true,
        sms: true,
      },
    },
  },
] as const;

// Utility functions
export const getUserRoleInfo = (roleId: string) => {
  return USER_ROLES[roleId as keyof typeof USER_ROLES] || USER_ROLES.USER;
};

export const hasPermission = (
  userRole: string,
  permission: Permission
): boolean => {
  const roleInfo = getUserRoleInfo(userRole);
  return roleInfo.permissions.includes(permission);
};

export const canAccessFeature = (
  userRole: string,
  feature: string
): boolean => {
  const permissions: Record<string, Permission[]> = {
    'admin-dashboard': ['users.manage'],
    'vendor-dashboard': ['games.create'],
    'create-games': ['games.create'],
    'manage-users': ['users.manage'],
    'generate-reports': ['reports.generate'],
  };

  const requiredPermissions = permissions[feature] || [];
  return requiredPermissions.every(permission =>
    hasPermission(userRole, permission)
  );
};

export const isAuthProviderEnabled = (providerId: string): boolean => {
  const provider = AUTH_PROVIDERS[providerId as keyof typeof AUTH_PROVIDERS];
  return provider ? provider.enabled : false;
};

export const getDefaultUserPreferences = () => ({
  language: 'en',
  currency: 'XAF',
  theme: 'system',
  notifications: {
    email: true,
    push: true,
    sms: false,
    marketing: false,
  },
  privacy: {
    profileVisibility: 'public',
    showActivity: true,
    allowMessages: true,
  },
});
