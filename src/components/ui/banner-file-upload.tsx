'use client';

import { Button } from '@/components/ui/Button';
import { useCloudinaryUpload } from '@/lib/hooks/useCloudinaryUpload';
import { useFileUpload } from '@/lib/hooks/useFirebaseStorage';
import {
  CLOUDINARY_FOLDERS,
  CLOUDINARY_VALIDATION_RULES,
  FileValidation,
} from '@/lib/services/cloudinary-service';
import { cn } from '@/lib/utils';
import { File as FileIcon, FileText, Image, Upload, X } from 'lucide-react';
import React, { useCallback, useState } from 'react';
import { logger } from '@/lib/utils/logger';
import { useTranslation } from 'react-i18next';

interface BannerFileUploadProps {
  className?: string;
  accept?: string;
  placeholder?: string;
  onUploadSuccess?: (url: string, file: File) => void;
  onUploadError?: (error: Error, file: File) => void;
  disabled?: boolean;
  // Cloudinary specific props
  folder?: string;
  validation?: FileValidation;
  // Upload service preference (always cloudinary for banners)
  uploadService?: 'cloudinary' | 'firebase';
  // Unique identifier to prevent conflicts
  instanceId?: string;
}

interface BannerFilePreview {
  file: File;
  preview?: string;
  uploading?: boolean;
  uploaded?: boolean;
  url?: string;
  error?: string;
}

export function BannerFileUpload({
  className,
  accept = 'image/*',
  placeholder,
  onUploadSuccess,
  onUploadError,
  disabled = false,
  // Cloudinary props
  folder = CLOUDINARY_FOLDERS.SHOP_BANNERS,
  validation = CLOUDINARY_VALIDATION_RULES.SHOP_BANNER,
  // Upload service preference (force cloudinary for banners)
  uploadService = 'cloudinary',
  // Unique identifier
  instanceId = 'banner-upload',
}: BannerFileUploadProps) {
  const { t } = useTranslation();
  const defaultPlaceholder = placeholder || t('upload.placeholder');
  const [file, setFile] = useState<BannerFilePreview | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  // Force Cloudinary for banner uploads to avoid conflicts
  const cloudinaryUpload = useCloudinaryUpload({
    folder: folder,
    validation: validation as FileValidation,
    onSuccess: result => {
      // logger.log(
      //   '🎉 BannerFileUpload - Cloudinary upload success:',
      //   result.secureUrl
      // );
      // Always call onUploadSuccess if provided, even if file state is not ready
      if (onUploadSuccess) {
        // Get the file from current state or create a dummy file object
        const currentFile = file?.file;
        if (currentFile) {
          onUploadSuccess(result.secureUrl, currentFile);
        } else {
          logger.warn(
            'File object not available in state, calling onUploadSuccess anyway'
          );
          // Create a dummy file object if needed
          const dummyFile = new globalThis.File([''], 'banner.jpg', {
            type: 'image/jpeg',
          });
          onUploadSuccess(result.secureUrl, dummyFile);
        }
      }

      // Update the file preview with upload success
      setFile(prev =>
        prev
          ? { ...prev, uploading: false, uploaded: true, url: result.secureUrl }
          : null
      );
    },
    onError: error => {
      logger.error('Banner upload failed:', error);
      if (onUploadError) {
        const currentFile = file?.file;
        if (currentFile) {
          onUploadError(error, currentFile);
        } else {
          // Create a dummy file object for error callback
          const dummyFile = new globalThis.File([''], 'banner.jpg', {
            type: 'image/jpeg',
          });
          onUploadError(error, dummyFile);
        }
      }
      setFile(prev =>
        prev ? { ...prev, uploading: false, error: error.message } : null
      );
    },
  });

  // Firebase upload hook (fallback - though we prefer Cloudinary for banners)
  const firebaseUpload = useFileUpload({
    directory: 'shops/banners',
    validation: {
      maxSize: 5 * 1024 * 1024,
      allowedTypes: ['image/'],
    },
    onSuccess: result => {
      // logger.log('🎉 BannerFileUpload - Firebase upload success:', result.url);
      if (onUploadSuccess) {
        const currentFile = file?.file;
        if (currentFile) {
          onUploadSuccess(result.url, currentFile);
        } else {
          logger.warn('File object not available in state for Firebase upload');
          const dummyFile = new globalThis.File([''], 'banner.jpg', {
            type: 'image/jpeg',
          });
          onUploadSuccess(result.url, dummyFile);
        }
      }
      setFile(prev =>
        prev
          ? { ...prev, uploading: false, uploaded: true, url: result.url }
          : null
      );
    },
    onError: error => {
      if (onUploadError) {
        const currentFile = file?.file;
        if (currentFile) {
          onUploadError(error, currentFile);
        } else {
          const dummyFile = new globalThis.File([''], 'banner.jpg', {
            type: 'image/jpeg',
          });
          onUploadError(error, dummyFile);
        }
      }
      setFile(prev =>
        prev ? { ...prev, uploading: false, error: error.message } : null
      );
    },
  });

  // Helper function to upload with specific service
  const uploadFileWithService = async (
    file: File,
    service: 'cloudinary' | 'firebase'
  ) => {
    try {
      if (service === 'cloudinary') {
        await cloudinaryUpload.uploadFile(file);
      } else {
        await firebaseUpload.uploadFile(file);
      }
    } catch (error) {
      logger.error(`Error uploading banner file with ${service}:`, error);
    }
  };

  // Get current upload progress
  const getCurrentProgress = () => {
    if (uploadService === 'cloudinary') {
      return cloudinaryUpload.progress;
    } else {
      return firebaseUpload.progress;
    }
  };

  const handleFileSelect = useCallback(
    (selectedFiles: FileList | File[]) => {
      const fileArray = Array.from(selectedFiles);
      const selectedFile = fileArray[0]; // Only handle single file for banners

      if (!selectedFile) return;

      const newFile: BannerFilePreview = {
        file: selectedFile,
        preview: selectedFile.type.startsWith('image/')
          ? URL.createObjectURL(selectedFile)
          : undefined,
      };

      setFile(newFile);

      // Auto-upload if not disabled
      if (!disabled) {
        // Mark as uploading
        setFile(prev => (prev ? { ...prev, uploading: true } : null));

        // Upload with Cloudinary (preferred for banners)
        uploadFileWithService(selectedFile, 'cloudinary');
      }
    },
    [disabled, uploadFileWithService]
  );

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = event.target.files;
    if (selectedFiles && selectedFiles.length > 0) {
      handleFileSelect(selectedFiles);
    }
  };

  const handleDragOver = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      if (!disabled) {
        setIsDragOver(true);
      }
    },
    [disabled]
  );

  const handleDragLeave = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      setIsDragOver(false);

      if (disabled) return;

      const droppedFiles = event.dataTransfer.files;
      if (droppedFiles.length > 0) {
        handleFileSelect(droppedFiles);
      }
    },
    [disabled, handleFileSelect]
  );

  const removeFile = useCallback(() => {
    if (file?.preview) {
      URL.revokeObjectURL(file.preview);
    }
    setFile(null);
  }, [file]);

  const getFileIcon = (file: File) => {
    if (file.type.startsWith('image/')) {
      return <Image className='w-4 h-4' />;
    } else if (file.type.includes('pdf') || file.type.includes('document')) {
      return <FileText className='w-4 h-4' />;
    }
    return <FileIcon className='w-4 h-4' />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className={cn('space-y-4', className)}>
      {/* Upload Area */}
      <div
        className={cn(
          'border-2 border-dashed rounded-lg transition-all duration-200',
          {
            'border-gray-300 dark:border-gray-600': !isDragOver && !disabled,
            'border-orange-500 bg-orange-50 dark:bg-orange-900/20': isDragOver,
            'border-gray-200 dark:border-gray-700 opacity-50 cursor-not-allowed':
              disabled,
            'hover:border-orange-500 cursor-pointer': !disabled,
          }
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className='p-6 text-center'>
          <Upload
            className={cn(
              'w-10 h-10 mx-auto mb-3',
              disabled ? 'text-gray-400' : 'text-gray-500'
            )}
          />

          <div className='space-y-2'>
            <p
              className={cn(
                'text-sm',
                disabled ? 'text-gray-400' : 'text-gray-600 dark:text-gray-400'
              )}
            >
              {defaultPlaceholder}
            </p>

            <input
              type='file'
              accept={accept}
              onChange={handleInputChange}
              disabled={disabled}
              className='hidden'
              id={`${instanceId}-input`}
            />

            <label
              htmlFor={`${instanceId}-input`}
              className={cn(
                'inline-block px-4 py-2 text-sm rounded-md transition-colors',
                disabled
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-orange-500 text-white hover:bg-orange-600 cursor-pointer'
              )}
            >
              {t('upload.chooseBannerImage')}
            </label>
          </div>

          <p className='text-xs text-gray-500 mt-2'>
            {t('upload.recommended')}
          </p>
        </div>
      </div>

      {/* File Preview */}
      {file && (
        <div className='space-y-2'>
          <div className='flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg'>
            <div className='flex items-center space-x-3'>
              {file.preview ? (
                <img
                  src={file.preview}
                  alt={file.file.name}
                  className='w-10 h-10 rounded object-cover'
                />
              ) : (
                <div className='w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded flex items-center justify-center'>
                  {getFileIcon(file.file)}
                </div>
              )}

              <div className='flex-1 min-w-0'>
                <p className='text-sm font-medium text-gray-900 dark:text-white truncate'>
                  {file.file.name}
                </p>
                <p className='text-xs text-gray-500'>
                  {formatFileSize(file.file.size)}
                </p>

                {file.error && (
                  <p className='text-xs text-red-600 mt-1'>{file.error}</p>
                )}
              </div>
            </div>

            <div className='flex items-center space-x-2'>
              {file.uploading && getCurrentProgress() && (
                <div className='w-20'>
                  <div className='w-full bg-gray-200 rounded-full h-1.5'>
                    <div
                      className='bg-orange-500 h-1.5 rounded-full transition-all duration-300'
                      style={{
                        width: `${getCurrentProgress()?.progress || 0}%`,
                      }}
                    />
                  </div>
                  <p className='text-xs text-gray-500 mt-1 text-center'>
                    {Math.round(getCurrentProgress()?.progress || 0)}%
                  </p>
                  <p className='text-xs text-blue-500 mt-1 text-center'>
                    ☁️ {t('upload.uploading')}
                  </p>
                </div>
              )}

              {file.uploaded && (
                <span className='text-green-600 text-xs font-medium'>
                  ✅ {t('upload.uploaded')}
                </span>
              )}

              <Button
                variant='ghost'
                size='sm'
                onClick={removeFile}
                disabled={file.uploading}
                className='h-8 w-8 p-0'
              >
                <X className='w-4 h-4' />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
