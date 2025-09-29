import { useAuth } from '@/lib/contexts/AuthContext';
import { firestoreService } from '@/lib/firebase/client-services';
import type { User } from '@/types';
import { useQuery } from '@tanstack/react-query';

// Query keys
export const authQueryKeys = {
  user: ['auth', 'user'] as const,
  userProfile: (userId: string) => ['auth', 'user-profile', userId] as const,
  userSettings: (userId: string) => ['auth', 'user-settings', userId] as const,
  userSessions: (userId: string) => ['auth', 'user-sessions', userId] as const,
} as const;

// Get current authenticated user
export const useCurrentUser = () => {
  const { user, loading } = useAuth();

  return useQuery({
    queryKey: authQueryKeys.user,
    queryFn: async (): Promise<User | null> => {
      if (!user) return null;
      
      try {
        // Get the full user profile from Firestore
        const userProfile = await firestoreService.getUser(user.id);
        return userProfile;
      } catch (error) {
        console.error('Error fetching current user profile:', error);
        // Return the basic user info from auth context as fallback
        return user;
      }
    },
    enabled: !!user && !loading,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: 2,
  });
};

// Get user profile by ID
export const useUserProfile = (userId: string) => {
  return useQuery({
    queryKey: authQueryKeys.userProfile(userId),
    queryFn: async (): Promise<User | null> => {
      if (!userId) return null;
      
      try {
        const userProfile = await firestoreService.getUser(userId);
        return userProfile;
      } catch (error) {
        console.error('Error fetching user profile:', error);
        return null;
      }
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: 2,
  });
};

// Get user settings
export const useUserSettings = (userId: string) => {
  return useQuery({
    queryKey: authQueryKeys.userSettings(userId),
    queryFn: async () => {
      if (!userId) return null;
      
      try {
        // Fetch user settings from Firestore
        const user = await firestoreService.getUser(userId);
        const settings = user?.preferences;
        return settings;
      } catch (error) {
        console.error('Error fetching user settings:', error);
        return null;
      }
    },
    enabled: !!userId,
    staleTime: 10 * 60 * 1000, // 10 minutes - settings don't change often
    gcTime: 30 * 60 * 1000, // 30 minutes
    retry: 1,
  });
};

// Get user authentication sessions
export const useUserSessions = (userId: string) => {
  return useQuery({
    queryKey: authQueryKeys.userSessions(userId),
    queryFn: async () => {
      if (!userId) return [];
      
      try {
        // Fetch user authentication sessions
        // getUserSessions method doesn't exist, return empty array for now
        // TODO: Implement user sessions tracking if needed
        const sessions: any[] = [];
        return sessions;
      } catch (error) {
        console.error('Error fetching user sessions:', error);
        return [];
      }
    },
    enabled: !!userId,
    staleTime: 2 * 60 * 1000, // 2 minutes - sessions can change frequently
    gcTime: 5 * 60 * 1000, // 5 minutes
    retry: 1,
  });
};

// Check if user has specific permissions
export const useUserPermissions = (userId: string, permission?: string) => {
  return useQuery({
    queryKey: ['auth', 'permissions', userId, permission],
    queryFn: async () => {
      if (!userId) return false;
      
      try {
        const user = await firestoreService.getUser(userId);
        if (!user) return false;
        
        // Check specific permission if provided
        if (permission) {
          return user.role === permission || false;
        }
        
        // Return all permissions
        return user?.role ? [user.role] : [];
      } catch (error) {
        console.error('Error checking user permissions:', error);
        return false;
      }
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 15 * 60 * 1000, // 15 minutes
    retry: 1,
  });
};

// Check if user has specific role
export const useUserRole = (userId: string) => {
  return useQuery({
    queryKey: ['auth', 'role', userId],
    queryFn: async () => {
      if (!userId) return null;
      
      try {
        const user = await firestoreService.getUser(userId);
        return user?.role || 'USER';
      } catch (error) {
        console.error('Error fetching user role:', error);
        return 'USER'; // Default to USER role
      }
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 15 * 60 * 1000, // 15 minutes
    retry: 1,
  });
};

// Get user verification status
export const useUserVerificationStatus = (userId: string) => {
  return useQuery({
    queryKey: ['auth', 'verification', userId],
    queryFn: async () => {
      if (!userId) return null;
      
      try {
        const user = await firestoreService.getUser(userId);
        return {
          emailVerified: user?.emailVerified || false,
          phoneVerified: user?.phoneVerified || false,
          documentsVerified: false,
          identityVerified: false,
        };
      } catch (error) {
        console.error('Error fetching user verification status:', error);
        return {
          emailVerified: false,
          phoneVerified: false,
          documentsVerified: false,
          identityVerified: false,
        };
      }
    },
    enabled: !!userId,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: 1,
  });
};

// Check if email is available for registration
export const useEmailAvailability = (email: string) => {
  return useQuery({
    queryKey: ['auth', 'email-availability', email],
    queryFn: async () => {
      if (!email || email.length < 5) return null;
      
      try {
        // Check if email is already in use
        // checkEmailAvailability method doesn't exist, implement basic check
        try {
          const users = await firestoreService.getUsers();
          const emailExists = users.some(user => user.email === email);
          return !emailExists;
        } catch {
          return false;
        }
      } catch (error) {
        console.error('Error checking email availability:', error);
        return null;
      }
    },
    enabled: !!email && email.length >= 5,
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 2 * 60 * 1000, // 2 minutes
    retry: 1,
  });
};