import { useState, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  storageService,
  UploadProgress,
  UploadResult,
  FileValidation,
  VALIDATION_RULES,
  STORAGE_DIRECTORIES,
} from '@/lib/firebase/storage-service';
import { toast } from 'sonner';

export interface UseFileUploadOptions {
  directory: string;
  validation?: FileValidation;
  userId?: string;
  onSuccess?: (result: UploadResult) => void;
  onError?: (error: Error) => void;
  showToast?: boolean;
}

export interface UseFileUploadState {
  isUploading: boolean;
  progress: UploadProgress | null;
  error: Error | null;
}

/**
 * Hook for uploading single files with progress tracking
 */
export const useFileUpload = (options: UseFileUploadOptions) => {
  const [state, setState] = useState<UseFileUploadState>({
    isUploading: false,
    progress: null,
    error: null,
  });

  const uploadFile = useCallback(
    async (file: File): Promise<UploadResult> => {
      setState({
        isUploading: true,
        progress: null,
        error: null,
      });

      try {
        const result = await storageService.uploadWithProgress(
          file,
          options.directory,
          progress => {
            setState(prev => ({
              ...prev,
              progress,
            }));
          },
          options.userId,
          options.validation
        );

        setState({
          isUploading: false,
          progress: null,
          error: null,
        });

        if (options.showToast !== false) {
          toast.success('File uploaded successfully');
        }

        options.onSuccess?.(result);
        return result;
      } catch (error) {
        const uploadError =
          error instanceof Error ? error : new Error('Upload failed');

        setState({
          isUploading: false,
          progress: null,
          error: uploadError,
        });

        if (options.showToast !== false) {
          toast.error(uploadError.message || 'Failed to upload file');
        }

        options.onError?.(uploadError);
        throw uploadError;
      }
    },
    [options]
  );

  return {
    uploadFile,
    ...state,
    reset: () =>
      setState({
        isUploading: false,
        progress: null,
        error: null,
      }),
  };
};

/**
 * Hook for uploading multiple files
 */
export const useMultipleFileUpload = (options: UseFileUploadOptions) => {
  const [state, setState] = useState<{
    isUploading: boolean;
    progress: { [fileIndex: number]: UploadProgress };
    error: Error | null;
    completed: number;
    total: number;
  }>({
    isUploading: false,
    progress: {},
    error: null,
    completed: 0,
    total: 0,
  });

  const uploadFiles = useCallback(
    async (files: File[]): Promise<UploadResult[]> => {
      setState({
        isUploading: true,
        progress: {},
        error: null,
        completed: 0,
        total: files.length,
      });

      try {
        const results = await storageService.uploadMultiple(
          files,
          options.directory,
          options.userId,
          options.validation,
          (fileIndex, progress) => {
            setState(prev => ({
              ...prev,
              progress: {
                ...prev.progress,
                [fileIndex]: progress,
              },
              completed: Object.values(prev.progress).filter(
                p => p.state === 'success'
              ).length,
            }));
          }
        );

        setState({
          isUploading: false,
          progress: {},
          error: null,
          completed: files.length,
          total: files.length,
        });

        if (options.showToast !== false) {
          toast.success(`${files.length} files uploaded successfully`);
        }

        options.onSuccess?.(results[0]); // Pass first result for compatibility
        return results;
      } catch (error) {
        const uploadError =
          error instanceof Error ? error : new Error('Upload failed');

        setState(prev => ({
          ...prev,
          isUploading: false,
          error: uploadError,
        }));

        if (options.showToast !== false) {
          toast.error(uploadError.message || 'Failed to upload files');
        }

        options.onError?.(uploadError);
        throw uploadError;
      }
    },
    [options]
  );

  return {
    uploadFiles,
    ...state,
    reset: () =>
      setState({
        isUploading: false,
        progress: {},
        error: null,
        completed: 0,
        total: 0,
      }),
  };
};

/**
 * Hook for deleting files with TanStack Query integration
 */
export const useFileDelete = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (filePath: string) => {
      await storageService.deleteFile(filePath);
      return filePath;
    },
    onSuccess: () => {
      toast.success('File deleted successfully');
      // Invalidate related queries if needed
      queryClient.invalidateQueries({ queryKey: ['files'] });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to delete file');
    },
  });
};

/**
 * Pre-configured hooks for common use cases
 */

// Avatar upload hook
export const useAvatarUpload = (userId: string) => {
  return useFileUpload({
    directory: STORAGE_DIRECTORIES.AVATARS,
    validation: VALIDATION_RULES.AVATAR,
    userId,
  });
};

// Game image upload hook
export const useGameImageUpload = (userId?: string) => {
  return useFileUpload({
    directory: STORAGE_DIRECTORIES.GAME_IMAGES,
    validation: VALIDATION_RULES.GAME_IMAGE,
    userId,
  });
};

// Product image upload hook
export const useProductImageUpload = (userId?: string) => {
  return useFileUpload({
    directory: STORAGE_DIRECTORIES.PRODUCT_IMAGES,
    validation: VALIDATION_RULES.PRODUCT_IMAGE,
    userId,
  });
};

// Company logo upload hook
export const useCompanyLogoUpload = (userId?: string) => {
  return useFileUpload({
    directory: STORAGE_DIRECTORIES.COMPANY_LOGOS,
    validation: VALIDATION_RULES.COMPANY_LOGO,
    userId,
  });
};

// Business document upload hook
export const useBusinessDocumentUpload = (userId?: string) => {
  return useFileUpload({
    directory: STORAGE_DIRECTORIES.BUSINESS_DOCUMENTS,
    validation: VALIDATION_RULES.BUSINESS_DOCUMENT,
    userId,
  });
};

// Shop banner upload hook
export const useShopBannerUpload = (userId?: string) => {
  return useFileUpload({
    directory: STORAGE_DIRECTORIES.SHOP_BANNERS,
    validation: VALIDATION_RULES.SHOP_BANNER,
    userId,
  });
};

// Shop logo upload hook
export const useShopLogoUpload = (userId?: string) => {
  return useFileUpload({
    directory: STORAGE_DIRECTORIES.SHOP_LOGOS,
    validation: VALIDATION_RULES.COMPANY_LOGO,
    userId,
  });
};

/**
 * Hook for validating files before upload
 */
export const useFileValidation = () => {
  const validateFile = useCallback(
    async (file: File, validation: FileValidation): Promise<boolean> => {
      try {
        await storageService.validateFile(file, validation);
        return true;
      } catch (error) {
        if (error instanceof Error) {
          toast.error(error.message);
        }
        return false;
      }
    },
    []
  );

  return { validateFile };
};
