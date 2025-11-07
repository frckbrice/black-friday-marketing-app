/**
 * Sanitize error messages to hide backend implementation details from users
 * Converts Firebase-specific errors to user-friendly messages
 */

export function sanitizeErrorMessage(error: unknown): string {
  if (!(error instanceof Error)) {
    return 'An unexpected error occurred. Please try again.';
  }

  const message = error.message.toLowerCase();

  // Authentication errors
  if (
    message.includes('auth/user-not-found') ||
    message.includes('user not found')
  ) {
    return 'No account found with this email address.';
  }
  if (
    message.includes('auth/wrong-password') ||
    message.includes('wrong password')
  ) {
    return 'Incorrect password. Please try again.';
  }
  if (
    message.includes('auth/email-already-in-use') ||
    message.includes('email already in use')
  ) {
    return 'An account with this email already exists.';
  }
  if (
    message.includes('auth/invalid-email') ||
    message.includes('invalid email')
  ) {
    return 'Please enter a valid email address.';
  }
  if (
    message.includes('auth/weak-password') ||
    message.includes('weak password')
  ) {
    return 'Password is too weak. Please use at least 6 characters.';
  }
  if (
    message.includes('auth/too-many-requests') ||
    message.includes('too many requests')
  ) {
    return 'Too many failed attempts. Please try again later.';
  }
  if (
    message.includes('auth/network-request-failed') ||
    message.includes('network')
  ) {
    return 'Network error. Please check your connection and try again.';
  }
  if (message.includes('auth/requires-recent-login')) {
    return 'For security reasons, please log in again to continue.';
  }
  if (
    message.includes('auth/invalid-verification-code') ||
    message.includes('invalid code')
  ) {
    return 'Invalid verification code. Please try again.';
  }
  if (message.includes('auth/code-expired') || message.includes('expired')) {
    return 'Verification code has expired. Please request a new one.';
  }

  // Firestore/Database errors
  if (message.includes('firestore') || message.includes('firebase')) {
    if (message.includes('permission') || message.includes('denied')) {
      return "You don't have permission to perform this action.";
    }
    if (message.includes('not found') || message.includes('does not exist')) {
      return 'The requested item could not be found.';
    }
    if (message.includes('already exists') || message.includes('duplicate')) {
      return 'This item already exists.';
    }
    if (message.includes('quota exceeded') || message.includes('limit')) {
      return 'Service limit reached. Please try again later.';
    }
    // Generic database error
    return 'Unable to complete your request. Please try again.';
  }

  // Storage errors
  if (message.includes('storage') || message.includes('upload')) {
    if (message.includes('unauthorized') || message.includes('permission')) {
      return "You don't have permission to upload files.";
    }
    if (message.includes('file too large') || message.includes('size')) {
      return 'File is too large. Please choose a smaller file.';
    }
    if (message.includes('invalid file') || message.includes('format')) {
      return 'Invalid file format. Please choose a different file.';
    }
    return 'File upload failed. Please try again.';
  }

  // Payment errors
  if (message.includes('payment') || message.includes('transaction')) {
    if (message.includes('insufficient') || message.includes('balance')) {
      return 'Insufficient funds. Please check your balance.';
    }
    if (message.includes('declined') || message.includes('rejected')) {
      return 'Payment was declined. Please try a different method.';
    }
    if (message.includes('timeout') || message.includes('timed out')) {
      return 'Payment request timed out. Please try again.';
    }
    return 'Payment failed. Please try again or use a different method.';
  }

  // Review/moderation errors
  if (message.includes('moderation') || message.includes('inappropriate')) {
    return "Your content doesn't meet our community guidelines.";
  }

  // Generic fallback - strip any Firebase/technical details
  const sanitized = error.message
    .replace(/firebase/gi, 'service')
    .replace(/firestore/gi, 'database')
    .replace(/auth\//g, '')
    .replace(/\(auth\/[^)]+\)/g, '')
    .replace(/Error: /gi, '');

  // If message is too technical or contains code, use generic message
  if (
    sanitized.length > 100 ||
    sanitized.includes('undefined') ||
    sanitized.includes('null') ||
    sanitized.includes('stack') ||
    sanitized.match(/[A-Z_]{3,}/) // Matches error codes like AUTH_ERROR
  ) {
    return 'An error occurred. Please try again.';
  }

  return sanitized.charAt(0).toUpperCase() + sanitized.slice(1);
}

/**
 * Sanitize error for logging - keeps technical details but marks sensitive data
 */
export function sanitizeErrorForLogging(error: unknown): {
  message: string;
  code?: string;
  stack?: string;
} {
  if (!(error instanceof Error)) {
    return { message: 'Unknown error occurred' };
  }

  return {
    message: error.message,
    code: (error as any).code,
    stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
  };
}
