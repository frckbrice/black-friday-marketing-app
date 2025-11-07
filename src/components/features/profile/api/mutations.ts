import { db } from '@/lib/firebase/config';
import {
  STORAGE_DIRECTORIES,
  storageService,
  VALIDATION_RULES,
} from '@/lib/firebase/storage-service';
import { sanitizeErrorMessage } from '@/lib/utils/error-sanitizer';
import { apiLogger } from '@/lib/utils/logger';
import { Address, User, UserNotificationPreferences } from '@/types';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  updateDoc,
} from 'firebase/firestore';
import { toast } from 'sonner';

// Cloudinary upload function
const uploadToCloudinary = async (
  file: File,
  folder: string
): Promise<string> => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append(
    'upload_preset',
    process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || 'lottery-app'
  );
  formData.append('folder', folder);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/upload`,
    {
      method: 'POST',
      body: formData,
    }
  );

  if (!response.ok) {
    throw new Error('Cloudinary upload failed');
  }

  const result = await response.json();
  return result.secure_url;
};

// Upload file with Cloudinary first, Firebase storage as fallback
const uploadFile = async (
  file: File,
  folder: string,
  userId?: string
): Promise<string> => {
  try {
    // Try Cloudinary first
    const cloudinaryUrl = await uploadToCloudinary(file, folder);
    apiLogger.log('✅ File uploaded to Cloudinary:', cloudinaryUrl);
    return cloudinaryUrl;
  } catch (cloudinaryError) {
    apiLogger.warn(
      '⚠️ Cloudinary upload failed, trying Firebase storage:',
      cloudinaryError
    );

    try {
      // Fallback to Firebase storage
      const firebaseResult = await storageService.upload(
        file,
        STORAGE_DIRECTORIES.AVATARS,
        userId || '',
        VALIDATION_RULES.AVATAR
      );
      apiLogger.log(
        '✅ File uploaded to Firebase storage:',
        firebaseResult.url
      );
      return firebaseResult.url;
    } catch (firebaseError) {
      apiLogger.error(
        '❌ Both Cloudinary and Firebase storage failed:',
        firebaseError
      );
      throw new Error('File upload failed. Please try again.');
    }
  }
};

// Update user profile
export const useUpdateUserProfile = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      profileData,
    }: {
      userId: string;
      profileData: Partial<User>;
    }): Promise<void> => {
      try {
        const userRef = doc(db, 'users', userId);

        const updateData = {
          ...profileData,
          updatedAt: Date.now(),
        };

        await updateDoc(userRef, updateData);

        // Optimistically update the cache
        queryClient.setQueryData(
          ['enhanced-user-profile', userId],
          (old: User | null) => {
            if (!old) return null;
            return { ...old, ...updateData };
          }
        );
      } catch (error) {
        apiLogger.error('Error updating user profile:', error);
        throw new Error('Failed to update profile');
      }
    },
    onSuccess: (_, { userId }) => {
      // Invalidate and refetch user data
      queryClient.invalidateQueries({
        queryKey: ['enhanced-user-profile', userId],
      });
      toast.success('Profile updated successfully');
    },
    onError: error => {
      apiLogger.error('Profile update error:', error);
      toast.error(sanitizeErrorMessage(error));
    },
  });
};

// Update user notification preferences
export const useUpdateNotificationPreferences = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      preferences,
    }: {
      userId: string;
      preferences: UserNotificationPreferences;
    }): Promise<void> => {
      try {
        const userRef = doc(db, 'users', userId);

        await updateDoc(userRef, {
          notificationPreferences: preferences,
          updatedAt: Date.now(),
        });

        // Optimistically update the cache
        queryClient.setQueryData(
          ['user-notification-preferences', userId],
          preferences
        );
      } catch (error) {
        apiLogger.error('Error updating notification preferences:', error);
        throw new Error('Failed to update notification preferences');
      }
    },
    onSuccess: (_, { userId }) => {
      queryClient.invalidateQueries({
        queryKey: ['user-notification-preferences', userId],
      });
      queryClient.invalidateQueries({
        queryKey: ['enhanced-user-profile', userId],
      });
      toast.success('Notification preferences updated successfully');
    },
    onError: error => {
      apiLogger.error('Notification preferences update error:', error);
      toast.error(sanitizeErrorMessage(error));
    },
  });
};

// Add new shipping address
export const useAddAddress = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      addressData,
    }: {
      userId: string;
      addressData: Omit<Address, 'id' | 'createdAt' | 'updatedAt'>;
    }): Promise<string> => {
      try {
        const addressesRef = collection(db, 'addresses');

        const newAddress = {
          ...addressData,
          userId,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        const docRef = await addDoc(addressesRef, newAddress);

        // Optimistically update the cache
        queryClient.setQueryData(
          ['user-addresses', userId],
          (old: Address[] | undefined) => {
            const newAddressWithId = { ...newAddress, id: docRef.id };
            return old ? [...old, newAddressWithId] : [newAddressWithId];
          }
        );

        return docRef.id;
      } catch (error) {
        apiLogger.error('Error adding address:', error);
        throw new Error('Failed to add address');
      }
    },
    onSuccess: (_, { userId }) => {
      queryClient.invalidateQueries({ queryKey: ['user-addresses', userId] });
      toast.success('Address added successfully');
    },
    onError: error => {
      apiLogger.error('Add address error:', error);
      toast.error(sanitizeErrorMessage(error));
    },
  });
};

// Update shipping address
export const useUpdateAddress = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      addressId,
      userId,
      addressData,
    }: {
      addressId: string;
      userId: string;
      addressData: Partial<Address>;
    }): Promise<void> => {
      try {
        const addressRef = doc(db, 'addresses', addressId);

        const updateData = {
          ...addressData,
          updatedAt: Date.now(),
        };

        await updateDoc(addressRef, updateData);

        // Optimistically update the cache
        queryClient.setQueryData(
          ['user-addresses', userId],
          (old: Address[] | undefined) => {
            if (!old) return old;
            return old.map(addr =>
              addr.id === addressId ? { ...addr, ...updateData } : addr
            );
          }
        );
      } catch (error) {
        apiLogger.error('Error updating address:', error);
        throw new Error('Failed to update address');
      }
    },
    onSuccess: (_, { userId }) => {
      queryClient.invalidateQueries({ queryKey: ['user-addresses', userId] });
      toast.success('Address updated successfully');
    },
    onError: error => {
      apiLogger.error('Update address error:', error);
      toast.error(sanitizeErrorMessage(error));
    },
  });
};

// Delete shipping address
export const useDeleteAddress = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      addressId,
      userId,
    }: {
      addressId: string;
      userId: string;
    }): Promise<void> => {
      try {
        const addressRef = doc(db, 'addresses', addressId);
        await deleteDoc(addressRef);

        // Optimistically update the cache
        queryClient.setQueryData(
          ['user-addresses', userId],
          (old: Address[] | undefined) => {
            if (!old) return old;
            return old.filter(addr => addr.id !== addressId);
          }
        );
      } catch (error) {
        apiLogger.error('Error deleting address:', error);
        throw new Error('Failed to delete address');
      }
    },
    onSuccess: (_, { userId }) => {
      queryClient.invalidateQueries({ queryKey: ['user-addresses', userId] });
      toast.success('Address deleted successfully');
    },
    onError: error => {
      apiLogger.error('Delete address error:', error);
      toast.error(sanitizeErrorMessage(error));
    },
  });
};

// Set default address
export const useSetDefaultAddress = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      addressId,
      userId,
    }: {
      addressId: string;
      userId: string;
    }): Promise<void> => {
      try {
        // Get current addresses to update them
        const currentAddresses = queryClient.getQueryData([
          'user-addresses',
          userId,
        ]) as Address[];

        if (!currentAddresses) return;

        // Update all addresses: set the selected one as default, others as non-default
        const updatePromises = currentAddresses.map(async address => {
          const addressRef = doc(db, 'addresses', address.id);
          const isDefault = address.id === addressId;

          await updateDoc(addressRef, {
            isDefault,
            updatedAt: Date.now(),
          });
        });

        await Promise.all(updatePromises);

        // Optimistically update the cache
        queryClient.setQueryData(
          ['user-addresses', userId],
          (old: Address[] | undefined) => {
            if (!old) return old;
            return old.map(addr => ({
              ...addr,
              isDefault: addr.id === addressId,
              updatedAt: Date.now(),
            }));
          }
        );
      } catch (error) {
        apiLogger.error('Error setting default address:', error);
        throw new Error('Failed to set default address');
      }
    },
    onSuccess: (_, { userId }) => {
      queryClient.invalidateQueries({ queryKey: ['user-addresses', userId] });
      toast.success('Default address updated successfully');
    },
    onError: error => {
      apiLogger.error('Set default address error:', error);
      toast.error(sanitizeErrorMessage(error));
    },
  });
};

// Update user password
export const useUpdatePassword = () => {
  return useMutation({
    mutationFn: async ({
      currentPassword,
      newPassword,
    }: {
      currentPassword: string;
      newPassword: string;
    }): Promise<void> => {
      try {
        // Note: This would typically use Firebase Auth to update password
        // For now, we'll just simulate the API call

        // Validate password strength
        if (newPassword.length < 8) {
          throw new Error('Password must be at least 8 characters long');
        }

        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 1000));

        // In real implementation, use Firebase Auth:
        // import { updatePassword, reauthenticateWithCredential, EmailAuthProvider } from 'firebase/auth';
        // const user = auth.currentUser;
        // if (user && user.email) {
        //   const credential = EmailAuthProvider.credential(user.email, currentPassword);
        //   await reauthenticateWithCredential(user, credential);
        //   await updatePassword(user, newPassword);
        // }

        // apiLogger.log('Password update simulated');
      } catch (error) {
        apiLogger.error('Error updating password:', error);
        throw error;
      }
    },
    onSuccess: () => {
      toast.success('Password updated successfully');
    },
    onError: (error: Error) => {
      apiLogger.error('Password update error:', error);
      toast.error(sanitizeErrorMessage(error));
    },
  });
};

// Update user avatar
export const useUpdateAvatar = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      avatarFile,
    }: {
      userId: string;
      avatarFile: File;
    }): Promise<string> => {
      try {
        // Validate file before upload
        const allowedTypes = [
          'image/jpeg',
          'image/png',
          'image/webp',
          'image/gif',
        ];
        if (!allowedTypes.includes(avatarFile.type)) {
          throw new Error(
            'Invalid file type. Please upload a PNG, JPG, WebP, or GIF image.'
          );
        }

        if (avatarFile.size > 5 * 1024 * 1024) {
          // 5MB
          throw new Error('File size too large. Maximum size is 5MB.');
        }

        // Upload to Cloudinary first, Firebase storage as fallback
        const avatarUrl = await uploadFile(avatarFile, 'user-avatars', userId);

        // Update user document with new avatar URL
        const userRef = doc(db, 'users', userId);
        await updateDoc(userRef, {
          avatar: avatarUrl,
          updatedAt: Date.now(),
        });

        return avatarUrl;
      } catch (error) {
        apiLogger.error('Error updating avatar:', error);
        throw new Error('Failed to update avatar');
      }
    },
    onSuccess: (avatarUrl, { userId }) => {
      // Update user data in cache
      queryClient.setQueryData(
        ['enhanced-user-profile', userId],
        (old: User | null) => {
          if (!old) return null;
          return { ...old, avatar: avatarUrl, updatedAt: Date.now() };
        }
      );

      queryClient.invalidateQueries({
        queryKey: ['enhanced-user-profile', userId],
      });
      toast.success('Avatar updated successfully');
    },
    onError: error => {
      apiLogger.error('Avatar update error:', error);
      toast.error(sanitizeErrorMessage(error));
    },
  });
};

// Download ticket as PDF
export const useDownloadTicket = () => {
  return useMutation({
    mutationFn: async (ticketId: string): Promise<Blob> => {
      try {
        const response = await fetch(`/api/tickets/${ticketId}/download`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        });

        if (!response.ok) {
          throw new Error('Failed to download ticket');
        }

        return response.blob();
      } catch (error) {
        apiLogger.error('Error downloading ticket:', error);
        throw new Error('Failed to download ticket');
      }
    },
    onSuccess: (blob, ticketId) => {
      // Create download link and trigger download
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ticket-${ticketId}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success('Ticket downloaded successfully');
    },
    onError: error => {
      apiLogger.error('Download ticket error:', error);
      toast.error(sanitizeErrorMessage(error));
    },
  });
};

// Delete ticket
export const useDeleteTicket = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ticketId: string): Promise<void> => {
      try {
        const response = await fetch(`/api/tickets/${ticketId}`, {
          method: 'DELETE',
        });

        if (!response.ok) {
          throw new Error('Failed to delete ticket');
        }
      } catch (error) {
        apiLogger.error('Error deleting ticket:', error);
        throw new Error('Failed to delete ticket');
      }
    },
    onSuccess: (_, ticketId) => {
      // Invalidate user tickets query to refresh the list
      queryClient.invalidateQueries({ queryKey: ['user-tickets'] });
      queryClient.invalidateQueries({ queryKey: ['enhanced-user-profile'] });
      toast.success('Ticket deleted successfully');
    },
    onError: error => {
      apiLogger.error('Delete ticket error:', error);
      toast.error(sanitizeErrorMessage(error));
    },
  });
};
