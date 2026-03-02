import { firestoreService } from '@/lib/firebase/client-services';
import { storageService } from '@/lib/firebase/storage-service';
import { sanitizeErrorMessage } from '@/lib/utils/error-sanitizer';
import { apiLogger } from '@/lib/utils/logger';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { vendorApplicationQueryKeys } from './queries';
import type { VendorApplication } from './types';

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
      const firebaseResult = await storageService.upload(file, folder, userId);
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

// Submit vendor application
export const useSubmitVendorApplication = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      applicationData,
      companyLogo,
      businessCertificate,
    }: {
      userId: string;
      applicationData: Omit<
        VendorApplication,
        'id' | 'userId' | 'status' | 'submittedAt' | 'updatedAt'
      >;
      companyLogo?: File;
      businessCertificate?: File;
    }) => {
      try {
        let companyLogoUrl = '';
        let businessCertificateUrl = '';

        // Upload company logo if provided (Cloudinary first, Firebase fallback)
        if (companyLogo) {
          companyLogoUrl = await uploadFile(
            companyLogo,
            'vendor-applications/logos',
            userId
          );
        }

        // Upload business certificate if provided (Cloudinary first, Firebase fallback)
        if (businessCertificate) {
          businessCertificateUrl = await uploadFile(
            businessCertificate,
            'vendor-applications/documents',
            userId
          );
        }

        // Create the application
        const newApplication: Omit<VendorApplication, 'id'> = {
          ...applicationData,
          userId,
          companyLogoUrl,
          businessCertificateUrl,
          status: 'PENDING',
          submittedAt: Date.now(),
          updatedAt: Date.now(),
        };

        // Submit to Firebase
        const result =
          await firestoreService.submitVendorApplication(newApplication);
        return result;
      } catch (error) {
        apiLogger.error('Error submitting vendor application:', error);
        throw error;
      }
    },
    onSuccess: () => {
      // Invalidate and refetch relevant queries
      queryClient.invalidateQueries({
        queryKey: vendorApplicationQueryKeys.all,
      });
      toast.success(
        'Vendor application submitted successfully! We will review it within 2-3 business days.'
      );
    },
    onError: error => {
      apiLogger.error('Vendor application submission failed:', error);
      toast.error(sanitizeErrorMessage(error));
    },
  });
};

// Update vendor application (for admin review)
export const useUpdateVendorApplication = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      updateData,
    }: {
      id: string;
      updateData: Partial<VendorApplication>;
    }) => {
      try {
        const updatedApplication =
          await firestoreService.updateVendorApplication(id, {
            ...updateData,
            updatedAt: Date.now(),
          });
        return updatedApplication;
      } catch (error) {
        apiLogger.error('Error updating vendor application:', error);
        throw error;
      }
    },
    onSuccess: (_, variables) => {
      // Invalidate queries
      queryClient.invalidateQueries({
        queryKey: vendorApplicationQueryKeys.all,
      });
      queryClient.invalidateQueries({
        queryKey: vendorApplicationQueryKeys.application(variables.id),
      });
      toast.success('Vendor application updated successfully!');
    },
    onError: error => {
      apiLogger.error('Vendor application update failed:', error);
      toast.error(sanitizeErrorMessage(error));
    },
  });
};

// Approve vendor application
export const useApproveVendorApplication = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      reviewerId,
    }: {
      id: string;
      reviewerId: string;
    }) => {
      try {
        const result = await firestoreService.updateVendorApplication(id, {
          status: 'APPROVED',
          reviewedAt: Date.now(),
          reviewedBy: reviewerId,
          updatedAt: Date.now(),
        });

        // Get the application to find the user ID
        const application = await firestoreService.getVendorApplicationById(id);
        if (application && application.userId) {
          // Update user role to VENDOR
          await firestoreService.updateUser(application.userId, {
            role: 'VENDOR',
            updatedAt: Date.now(),
          });
        }

        return result;
      } catch (error) {
        apiLogger.error('Error approving vendor application:', error);
        throw error;
      }
    },
    onSuccess: (_, variables) => {
      // Invalidate queries
      queryClient.invalidateQueries({
        queryKey: vendorApplicationQueryKeys.all,
      });
      queryClient.invalidateQueries({
        queryKey: vendorApplicationQueryKeys.application(variables.id),
      });
      toast.success('Vendor application approved successfully!');
    },
    onError: error => {
      apiLogger.error('Vendor application approval failed:', error);
      toast.error(sanitizeErrorMessage(error));
    },
  });
};

// Reject vendor application
export const useRejectVendorApplication = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      reviewerId,
      reason,
    }: {
      id: string;
      reviewerId: string;
      reason: string;
    }) => {
      try {
        const result = await firestoreService.updateVendorApplication(id, {
          status: 'REJECTED',
          rejectionReason: reason,
          reviewedAt: Date.now(),
          reviewedBy: reviewerId,
          updatedAt: Date.now(),
        });
        return result;
      } catch (error) {
        apiLogger.error('Error rejecting vendor application:', error);
        throw error;
      }
    },
    onSuccess: (_, variables) => {
      // Invalidate queries
      queryClient.invalidateQueries({
        queryKey: vendorApplicationQueryKeys.all,
      });
      queryClient.invalidateQueries({
        queryKey: vendorApplicationQueryKeys.application(variables.id),
      });
      toast.success('Vendor application rejected.');
    },
    onError: error => {
      apiLogger.error('Vendor application rejection failed:', error);
      toast.error(sanitizeErrorMessage(error));
    },
  });
};

// Delete vendor application
export const useDeleteVendorApplication = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      try {
        await firestoreService.deleteVendorApplication(id);
        return id;
      } catch (error) {
        apiLogger.error('Error deleting vendor application:', error);
        throw error;
      }
    },
    onSuccess: () => {
      // Invalidate queries
      queryClient.invalidateQueries({
        queryKey: vendorApplicationQueryKeys.all,
      });
      toast.success('Vendor application deleted successfully!');
    },
    onError: error => {
      apiLogger.error('Vendor application deletion failed:', error);
      toast.error(sanitizeErrorMessage(error));
    },
  });
};

// File upload helpers (can be used by components) - Updated to use Cloudinary first
export const useUploadCompanyLogo = (userId?: string) => {
  return useMutation({
    mutationFn: async (file: File) => {
      if (!userId) throw new Error('User ID is required');

      // Validate file
      const allowedTypes = [
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/gif',
      ];
      if (!allowedTypes.includes(file.type)) {
        throw new Error(
          'Invalid file type. Please upload a PNG, JPG, WebP, or GIF image.'
        );
      }

      if (file.size > 5 * 1024 * 1024) {
        // 5MB
        throw new Error('File size too large. Maximum size is 5MB.');
      }

      // Use Cloudinary first, Firebase storage as fallback
      const downloadURL = await uploadFile(
        file,
        'vendor-applications/logos',
        userId
      );

      return { downloadURL, fileName: file.name };
    },
    onSuccess: () => {
      toast.success('Company logo uploaded successfully!');
    },
    onError: error => {
      toast.error(sanitizeErrorMessage(error));
    },
  });
};

export const useUploadBusinessDocument = (userId?: string) => {
  return useMutation({
    mutationFn: async (file: File) => {
      if (!userId) throw new Error('User ID is required');

      // Validate file
      const allowedTypes = [
        'application/pdf',
        'image/jpeg',
        'image/png',
        'image/webp',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ];

      if (!allowedTypes.includes(file.type)) {
        throw new Error(
          'Invalid file type. Please upload a PDF, PNG, JPG, WebP, or Word document.'
        );
      }

      if (file.size > 10 * 1024 * 1024) {
        // 10MB
        throw new Error('File size too large. Maximum size is 10MB.');
      }

      // Use Cloudinary first, Firebase storage as fallback
      const downloadURL = await uploadFile(
        file,
        'vendor-applications/documents',
        userId
      );

      return { downloadURL, fileName: file.name };
    },
    onSuccess: () => {
      toast.success('Business document uploaded successfully!');
    },
    onError: error => {
      toast.error(sanitizeErrorMessage(error));
    },
  });
};
