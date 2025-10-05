import { User } from '@/types';
// Import utilities from centralized location
import {
  isValidEmail,
  isValidPhoneNumber,
  formatPhoneNumber,
  formatDate,
  formatDateTime,
  formatCurrency,
  generateId,
  generateRandomString,
  generateInitials,
  truncateText,
  debounce,
  throttle,
  deepClone,
  isEmpty,
  isNullOrUndefined,
  toTitleCase,
  removeDuplicates,
  sortBy,
  filterBySearch,
  isEqual,
  getNestedProperty,
  sleep,
} from '@/lib/utils/index';

/**
 * Normalize phone number for Cameroon
 */
export const normalizePhoneNumber = (phone: string): string => {
  // Remove all non-digit characters except +
  const cleaned = phone.replace(/[^\d+]/g, '');

  // Add country code if not present
  if (cleaned.startsWith('+')) {
    return cleaned;
  }

  // Assume Cameroon country code if not present
  if (cleaned.startsWith('6')) {
    return `+237${cleaned}`;
  }

  return `+237${cleaned}`;
};

/**
 * Validate password strength
 */
export const validatePassword = (
  password: string
): {
  isValid: boolean;
  errors: string[];
} => {
  const errors: string[] = [];

  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }

  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }

  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }

  if (!/\d/.test(password)) {
    errors.push('Password must contain at least one number');
  }

  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push('Password must contain at least one special character');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Generate secure password
 */
export const generateSecurePassword = (length: number = 12): string => {
  const lowercase = 'abcdefghijklmnopqrstuvwxyz';
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const numbers = '0123456789';
  const symbols = '!@#$%^&*()_+-=[]{}|;:,.<>?';

  const allChars = lowercase + uppercase + numbers + symbols;

  // Ensure at least one character from each category
  let password = '';
  password += lowercase[Math.floor(Math.random() * lowercase.length)];
  password += uppercase[Math.floor(Math.random() * uppercase.length)];
  password += numbers[Math.floor(Math.random() * numbers.length)];
  password += symbols[Math.floor(Math.random() * symbols.length)];

  // Fill the rest randomly
  for (let i = password.length; i < length; i++) {
    password += allChars[Math.floor(Math.random() * allChars.length)];
  }

  // Shuffle the password
  return password
    .split('')
    .sort(() => 0.5 - Math.random())
    .join('');
};

/**
 * Check if user has required role
 */
export const hasRole = (user: User, requiredRole: string): boolean => {
  if (!user || !user.role) return false;

  // Admin has access to everything
  if (user.role === 'ADMIN') return true;

  return user.role === requiredRole;
};

/**
 * Check if user has any of the specified roles
 */
export const hasAnyRole = (user: User, roles: string[]): boolean => {
  if (!user || !user.role) return false;
  return roles.includes(user.role);
};

/**
 * Get user display name
 */
export const getUserDisplayName = (user: User): string => {
  if (user.firstName && user.lastName) {
    return `${user.firstName} ${user.lastName}`;
  }

  if (user.firstName) {
    return user.firstName;
  }

  if (user.email) {
    return user.email.split('@')[0];
  }

  return 'Unknown User';
};

/**
 * Get user avatar URL or initials
 */
export const getUserAvatar = (
  user: User
): { type: 'url' | 'initials'; value: string } => {
  if (user.avatar) {
    return { type: 'url', value: user.avatar };
  }

  const displayName = getUserDisplayName(user);
  return { type: 'initials', value: generateInitials(displayName) };
};

/**
 * Validate user registration data
 */
export const validateUserRegistration = (
  data: any
): {
  isValid: boolean;
  errors: Record<string, string>;
} => {
  const errors: Record<string, string> = {};

  if (!data.email || !isValidEmail(data.email)) {
    errors.email = 'Valid email is required';
  }

  if (!data.password) {
    errors.password = 'Password is required';
  } else {
    const passwordValidation = validatePassword(data.password);
    if (!passwordValidation.isValid) {
      errors.password = passwordValidation.errors[0];
    }
  }

  if (!data.firstName || data.firstName.trim().length < 2) {
    errors.firstName = 'First name must be at least 2 characters';
  }

  if (!data.lastName || data.lastName.trim().length < 2) {
    errors.lastName = 'Last name must be at least 2 characters';
  }

  if (data.phoneNumber && !isValidPhoneNumber(data.phoneNumber)) {
    errors.phoneNumber = 'Valid phone number is required';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

/**
 * Generate verification code
 */
export const generateVerificationCode = (length: number = 6): string => {
  const digits = '0123456789';
  let code = '';

  for (let i = 0; i < length; i++) {
    code += digits[Math.floor(Math.random() * digits.length)];
  }

  return code;
};

/**
 * Check if user session is expired
 */
export const isSessionExpired = (
  lastActivity: number,
  timeoutMinutes: number = 30
): boolean => {
  const now = Date.now();
  const timeout = timeoutMinutes * 60 * 1000; // Convert to milliseconds
  return now - lastActivity > timeout;
};

/**
 * Sanitize user input
 */
export const sanitizeUserInput = (input: string): string => {
  return input
    .trim()
    .replace(/[<>"']/g, '') // Remove potentially dangerous characters
    .slice(0, 1000); // Limit length
};

// Re-export commonly used utilities for backward compatibility
export {
  isValidEmail,
  isValidPhoneNumber,
  formatPhoneNumber,
  formatDate,
  formatDateTime,
  formatCurrency,
  generateId,
  generateRandomString,
  generateInitials,
  truncateText,
  debounce,
  throttle,
  deepClone,
  isEmpty,
  isNullOrUndefined,
  toTitleCase,
  removeDuplicates,
  sortBy,
  filterBySearch,
  isEqual,
  getNestedProperty,
  sleep,
};
