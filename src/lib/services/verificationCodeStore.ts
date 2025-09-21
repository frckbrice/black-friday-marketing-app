// In-memory store for verification codes (in production, use Redis or database)
const verificationCodes = new Map<
  string,
  { code: string; expiresAt: number }
>();

export function storeVerificationCode(phoneNumber: string, code: string) {
  const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes
  verificationCodes.set(phoneNumber, { code, expiresAt });
}

export function getVerificationCode(phoneNumber: string) {
  return verificationCodes.get(phoneNumber);
}

export function deleteVerificationCode(phoneNumber: string) {
  return verificationCodes.delete(phoneNumber);
}

// Cleanup expired codes every hour
if (typeof global !== 'undefined') {
  setInterval(
    () => {
      const now = Date.now();
      for (const [phoneNumber, data] of verificationCodes.entries()) {
        if (now > data.expiresAt) {
          verificationCodes.delete(phoneNumber);
        }
      }
    },
    60 * 60 * 1000
  ); // 1 hour
}
