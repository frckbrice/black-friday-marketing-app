'use client';

import { useState, useCallback } from 'react';
import {
  cloudinaryService,
  UploadProgress,
  UploadResult,
  FileValidation,
} from '@/lib/services/cloudinary-service';

export interface UseCloudinaryUploadOptions {
  folder: string;
  validation?: FileValidation;
  onSuccess?: (result: UploadResult) => void;
  onError?: (error: Error) => void;
  onProgress?: (progress: UploadProgress) => void;
}

export function useCloudinaryUpload(options: UseCloudinaryUploadOptions) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [result, setResult] = useState<UploadResult | null>(null);

  const uploadFile = useCallback(
    async (file: File) => {
      try {
        setUploading(true);
        setError(null);
        setProgress(null);
        setResult(null);

        const uploadResult = await cloudinaryService.uploadWithProgress(
          file,
          options.folder,
          progressData => {
            setProgress(progressData);
            options.onProgress?.(progressData);
          },
          options.validation
        );

        setResult(uploadResult);
        options.onSuccess?.(uploadResult);

        return uploadResult;
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Upload failed');
        setError(error);
        options.onError?.(error);
        throw error;
      } finally {
        setUploading(false);
      }
    },
    [options]
  );

  const uploadMultiple = useCallback(
    async (files: File[]) => {
      try {
        setUploading(true);
        setError(null);
        setProgress(null);
        setResult(null);

        const results = await cloudinaryService.uploadMultiple(
          files,
          options.folder,
          options.validation,
          (fileIndex, progressData) => {
            setProgress(progressData);
            options.onProgress?.(progressData);
          }
        );

        return results;
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Upload failed');
        setError(error);
        options.onError?.(error);
        throw error;
      } finally {
        setUploading(false);
      }
    },
    [options]
  );

  const reset = useCallback(() => {
    setUploading(false);
    setProgress(null);
    setError(null);
    setResult(null);
  }, []);

  return {
    uploadFile,
    uploadMultiple,
    uploading,
    progress,
    error,
    result,
    reset,
  };
}
