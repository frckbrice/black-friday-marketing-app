import { useAuth } from '@/lib/contexts/AuthContext';
import { useReferralCode } from '@/lib/hooks/useReferralCode';
import { errorTracker } from '@/lib/services/errorTrackingService';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { z } from 'zod';
import { apiLogger } from '@/lib/utils/logger';

// Auth schemas
const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const registerSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string().min(6, 'Password must be at least 6 characters'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().optional(),
});

const phoneAuthSchema = z.object({
  phoneNumber: z.string().min(10, 'Please enter a valid phone number'),
});

const verifyPhoneSchema = z.object({
  phoneNumber: z.string().min(10, 'Please enter a valid phone number'),
  verificationCode: z.string().min(6, 'Verification code must be 6 digits'),
});

export type LoginFormData = z.infer<typeof loginSchema>;
export type RegisterFormData = z.infer<typeof registerSchema>;
export type PhoneAuthData = z.infer<typeof phoneAuthSchema>;
export type VerifyPhoneData = z.infer<typeof verifyPhoneSchema>;

// Email login mutation
export const useEmailLogin = () => {
  const { login } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: LoginFormData) => {
      try {
        const result = await login(data.email, data.password);
        return result;
      } catch (error) {
        errorTracker.captureError(error as Error, {
          action: 'email_login',
        });
        throw error;
      }
    },
    onSuccess: () => {
      // Invalidate user-related queries
      queryClient.invalidateQueries({ queryKey: ['user'] });
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
      toast.success('Login successful!');
    },
    onError: error => {
      apiLogger.error('Email login failed:', error);
      toast.error('Login failed. Please check your credentials.');
    },
  });
};

// Email registration mutation
export const useEmailRegister = () => {
  const { register: registerUser } = useAuth();
  const queryClient = useQueryClient();
  const { referralCode } = useReferralCode();

  return useMutation({
    mutationFn: async (data: RegisterFormData) => {
      try {
        // Validate password confirmation
        if (data.password !== data.confirmPassword) {
          throw new Error('Passwords do not match');
        }

        const result = await registerUser(
          data.firstName,
          data.lastName || '',
          data.email,
          data.password,
          'USER',
          undefined, // language - use default
          undefined, // currency - use default
          undefined, // phoneNumber - not provided
          true // dataSharing - default opt-in for GDPR
        );
        return result;
      } catch (error) {
        errorTracker.captureError(error as Error, {
          action: 'email_registration',
        });
        throw error;
      }
    },
    onSuccess: () => {
      // Invalidate user-related queries
      queryClient.invalidateQueries({ queryKey: ['user'] });
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
      toast.success('Registration successful! Welcome to our platform!');
    },
    onError: error => {
      apiLogger.error('Email registration failed:', error);
      if (error.message === 'Passwords do not match') {
        toast.error('Passwords do not match');
      } else {
        toast.error('Registration failed. Please try again.');
      }
    },
  });
};

// Google authentication mutation
export const useGoogleAuth = () => {
  const { signInWithGoogle } = useAuth();
  const queryClient = useQueryClient();
  const { referralCode } = useReferralCode();

  return useMutation({
    mutationFn: async () => {
      try {
        const result = await signInWithGoogle();
        return result;
      } catch (error) {
        errorTracker.captureError(error as Error, {
          action: 'google_auth',
        });
        throw error;
      }
    },
    onSuccess: () => {
      // Invalidate user-related queries
      queryClient.invalidateQueries({ queryKey: ['user'] });
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
      toast.success('Google authentication successful!');
    },
    onError: error => {
      apiLogger.error('Google authentication failed:', error);
      toast.error('Google authentication failed. Please try again.');
    },
  });
};

// Phone authentication mutation
export const usePhoneAuth = () => {
  const { sendPhoneVerificationCode } = useAuth();

  return useMutation({
    mutationFn: async (data: PhoneAuthData) => {
      try {
        const result = await sendPhoneVerificationCode(data.phoneNumber);
        return result;
      } catch (error) {
        errorTracker.captureError(error as Error, {
          action: 'phone_auth',
        });
        throw error;
      }
    },
    onSuccess: () => {
      toast.success('Verification code sent to your phone!');
    },
    onError: error => {
      apiLogger.error('Phone authentication failed:', error);
      toast.error('Failed to send verification code. Please try again.');
    },
  });
};

// Phone verification mutation
export const usePhoneVerification = () => {
  const { verifyPhoneCode } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: VerifyPhoneData) => {
      try {
        const result = await verifyPhoneCode(
          data.phoneNumber,
          data.verificationCode
        );
        return result;
      } catch (error) {
        errorTracker.captureError(error as Error, {
          action: 'phone_verification',
        });
        throw error;
      }
    },
    onSuccess: () => {
      // Invalidate user-related queries
      queryClient.invalidateQueries({ queryKey: ['user'] });
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
      toast.success('Phone verification successful!');
    },
    onError: error => {
      apiLogger.error('Phone verification failed:', error);
      toast.error('Verification failed. Please check your code.');
    },
  });
};

// Logout mutation
export const useLogout = () => {
  const { logout } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      try {
        await logout();
      } catch (error) {
        errorTracker.captureError(error as Error, {
          action: 'logout',
        });
        throw error;
      }
    },
    onSuccess: () => {
      // Clear all cached data
      queryClient.clear();
      toast.success('Logged out successfully!');
    },
    onError: error => {
      apiLogger.error('Logout failed:', error);
      toast.error('Logout failed. Please try again.');
    },
  });
};

// Password reset mutation
export const usePasswordReset = () => {
  const { sendPasswordResetEmail } = useAuth();

  return useMutation({
    mutationFn: async (email: string) => {
      try {
        const result = await sendPasswordResetEmail(email);
        return result;
      } catch (error) {
        errorTracker.captureError(error as Error, {
          action: 'password_reset',
        });
        throw error;
      }
    },
    onSuccess: () => {
      toast.success('Password reset email sent! Check your inbox.');
    },
    onError: error => {
      apiLogger.error('Password reset failed:', error);
      toast.error('Failed to send password reset email. Please try again.');
    },
  });
};

// Update password mutation
export const useUpdatePassword = () => {
  const { updatePassword } = useAuth();

  return useMutation({
    mutationFn: async ({
      currentPassword,
      newPassword,
    }: {
      currentPassword: string;
      newPassword: string;
    }) => {
      try {
        const result = await updatePassword(newPassword);
        return result;
      } catch (error) {
        errorTracker.captureError(error as Error, {
          action: 'update_password',
        });
        throw error;
      }
    },
    onSuccess: () => {
      toast.success('Password updated successfully!');
    },
    onError: error => {
      apiLogger.error('Password update failed:', error);
      toast.error(
        'Failed to update password. Please check your current password.'
      );
    },
  });
};

// Export schemas for component use
export { loginSchema, phoneAuthSchema, registerSchema, verifyPhoneSchema };
