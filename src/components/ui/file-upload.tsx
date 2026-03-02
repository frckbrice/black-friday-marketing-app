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
import { File, FileText, Image, Upload, X } from 'lucide-react';
import React, { useCallback, useState } from 'react';
import { logger } from '@/lib/utils/logger';

interface FileUploadProps {
  className?: string;
  accept?: string;
  multiple?: boolean;
  maxFiles?: number;
  placeholder?: string;
  showProgress?: boolean;
  dragAndDrop?: boolean;
  onUploadSuccess?: (url: string, file: File) => void;
  onUploadError?: (error: Error, file: File) => void;
  onFileSelect?: (file: File) => void;
  children?: React.ReactNode;
  disabled?: boolean;
  // Cloudinary specific props
  folder?: string;
  validation?: FileValidation;
  // Firebase Storage fallback props
  directory?: string;
  userId?: string;
  // Upload service preference
  uploadService?: 'cloudinary' | 'firebase' | 'auto';
}

interface FilePreview {
  file: File;
  preview?: string;
  uploading?: boolean;
  uploaded?: boolean;
  url?: string;
  error?: string;
}

export function FileUpload({
  className,
  accept = '*/*',
  multiple = false,
  maxFiles = 1,
  placeholder = 'Click to upload file or drag and drop',
  showProgress = true,
  dragAndDrop = true,
  onUploadSuccess,
  onUploadError,
  onFileSelect,
  children,
  disabled = false,
  // Cloudinary props
  folder,
  validation,
  // Firebase Storage props (fallback)
  directory,
  userId,
  // Upload service preference
  uploadService = 'auto',
}: FileUploadProps) {
  const [files, setFiles] = useState<FilePreview[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [currentUploadService, setCurrentUploadService] = useState<
    'cloudinary' | 'firebase'
  >('cloudinary');

  // Determine which upload service to use
  const useCloudinary =
    uploadService === 'cloudinary' ||
    (uploadService === 'auto' && process.env.NEXT_PUBLIC_CLOUDINARY_NAME);

  // Cloudinary upload hook
  const cloudinaryUpload = useCloudinaryUpload({
    folder: folder || CLOUDINARY_FOLDERS.SHOP_LOGOS,
    validation: validation || CLOUDINARY_VALIDATION_RULES.SHOP_LOGO,
  });

  // Firebase upload hook (fallback)
  const firebaseUpload = useFileUpload({
    directory: directory || 'shops/logos',
    userId,
    validation: (validation as FileValidation) || {
      maxSize: 5 * 1024 * 1024,
      allowedTypes: ['image/'],
    },
  });

  // Helper function to upload with specific service
  const uploadFileWithService = async (
    file: File,
    service: 'cloudinary' | 'firebase'
  ) => {
    try {
      if (service === 'cloudinary') {
        const result = await cloudinaryUpload.uploadFile(file);
        // Handle success
        // logger.log(
        //   'Cloudinary upload success - file:',
        //   file.name,
        //   'url:',
        //   result.secureUrl
        // );
        if (onUploadSuccess) {
          // logger.log(
          //   'Calling onUploadSuccess callback with:',
          //   result.secureUrl,
          //   file.name
          // );
          onUploadSuccess(result.secureUrl, file);
        }
        // Update the file preview with upload success
        setFiles(prev =>
          prev.map(f =>
            f.file === file
              ? {
                  ...f,
                  uploading: false,
                  uploaded: true,
                  url: result.secureUrl,
                }
              : f
          )
        );
      } else {
        const result = await firebaseUpload.uploadFile(file);
        // Handle success
        // logger.log(
        //   'Firebase upload success - file:',
        //   file.name,
        //   'url:',
        //   result.url
        // );
        if (onUploadSuccess) {
          // logger.log(
          //   'Calling onUploadSuccess callback with:',
          //   result.url,
          //   file.name
          // );
          onUploadSuccess(result.url, file);
        }
        // Update the file preview with upload success
        setFiles(prev =>
          prev.map(f =>
            f.file === file
              ? { ...f, uploading: false, uploaded: true, url: result.url }
              : f
          )
        );
      }
    } catch (error) {
      logger.error(`Error uploading file with ${service}:`, error);
      // Handle error
      if (onUploadError) {
        onUploadError(error as Error, file);
      }
      setFiles(prev =>
        prev.map(f =>
          f.file === file
            ? { ...f, uploading: false, error: (error as Error).message }
            : f
        )
      );
    }
  };

  // Get current upload progress
  const getCurrentProgress = () => {
    if (currentUploadService === 'cloudinary') {
      return cloudinaryUpload.progress;
    } else {
      return firebaseUpload.progress;
    }
  };

  const handleFileSelect = useCallback(
    (selectedFiles: FileList | File[]) => {
      const fileArray = Array.from(selectedFiles);

      // Limit the number of files
      const limitedFiles = multiple
        ? fileArray.slice(0, maxFiles - files.length)
        : [fileArray[0]];

      const newFiles: FilePreview[] = limitedFiles.map(file => ({
        file,
        preview: file.type.startsWith('image/')
          ? URL.createObjectURL(file)
          : undefined,
      }));

      if (multiple) {
        setFiles(prev => [...prev, ...newFiles]);
      } else {
        setFiles(newFiles);
      }

      // Notify parent component
      limitedFiles.forEach(file => onFileSelect?.(file));

      // Auto-upload if not disabled
      if (!disabled && limitedFiles.length > 0) {
        limitedFiles.forEach(async file => {
          // logger.log('Starting upload for file:', file.name);
          // Mark as uploading
          setFiles(prev =>
            prev.map(f => (f.file === file ? { ...f, uploading: true } : f))
          );

          try {
            // Use Cloudinary by default, with Firebase fallback
            const serviceToUse = useCloudinary ? 'cloudinary' : 'firebase';
            setCurrentUploadService(serviceToUse);

            if (serviceToUse === 'cloudinary' && uploadService === 'auto') {
              // Try Cloudinary first, with Firebase fallback
              try {
                await uploadFileWithService(file, 'cloudinary');
              } catch (cloudinaryError) {
                logger.warn(
                  'Cloudinary upload failed, trying Firebase fallback:',
                  cloudinaryError
                );
                setCurrentUploadService('firebase');
                await uploadFileWithService(file, 'firebase');
              }
            } else {
              await uploadFileWithService(file, serviceToUse);
            }
          } catch (error) {
            logger.error('Error uploading file:', error);
            // Error is handled in the uploadFileWithService function
          }
        });
      }
    },
    [
      files,
      multiple,
      maxFiles,
      onFileSelect,
      disabled,
      useCloudinary,
      uploadService,
      onUploadSuccess,
      onUploadError,
    ]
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
      if (dragAndDrop && !disabled) {
        setIsDragOver(true);
      }
    },
    [dragAndDrop, disabled]
  );

  const handleDragLeave = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      setIsDragOver(false);

      if (!dragAndDrop || disabled) return;

      const droppedFiles = event.dataTransfer.files;
      if (droppedFiles.length > 0) {
        handleFileSelect(droppedFiles);
      }
    },
    [dragAndDrop, disabled, handleFileSelect]
  );

  const removeFile = useCallback((index: number) => {
    setFiles(prev => {
      const newFiles = [...prev];
      const file = newFiles[index];

      // Revoke preview URL to prevent memory leaks
      if (file.preview) {
        URL.revokeObjectURL(file.preview);
      }

      newFiles.splice(index, 1);
      return newFiles;
    });
  }, []);

  const getFileIcon = (file: File) => {
    if (file.type.startsWith('image/')) {
      return <Image className='w-4 h-4' />;
    } else if (file.type.includes('pdf') || file.type.includes('document')) {
      return <FileText className='w-4 h-4' />;
    }
    return <File className='w-4 h-4' />;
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
            'hover:border-orange-500 cursor-pointer': !disabled && dragAndDrop,
          }
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className='p-6 text-center'>
          {children || (
            <>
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
                    disabled
                      ? 'text-gray-400'
                      : 'text-gray-600 dark:text-gray-400'
                  )}
                >
                  {placeholder}
                </p>

                <input
                  type='file'
                  accept={accept}
                  multiple={multiple}
                  onChange={handleInputChange}
                  disabled={disabled}
                  className='hidden'
                  id='file-upload-input'
                />

                <label
                  htmlFor='file-upload-input'
                  className={cn(
                    'inline-block px-4 py-2 text-sm rounded-md transition-colors',
                    disabled
                      ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      : 'bg-orange-500 text-white hover:bg-orange-600 cursor-pointer'
                  )}
                >
                  Choose Files
                </label>
              </div>

              {multiple && (
                <p className='text-xs text-gray-500 mt-2'>
                  Max {maxFiles} files
                </p>
              )}
            </>
          )}
        </div>
      </div>

      {/* File Previews */}
      {files.length > 0 && (
        <div className='space-y-2'>
          {files.map((filePreview, index) => (
            <div
              key={index}
              className='flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg'
            >
              <div className='flex items-center space-x-3'>
                {filePreview.preview ? (
                  <img
                    src={filePreview.preview}
                    alt={filePreview.file.name}
                    className='w-10 h-10 rounded object-cover'
                  />
                ) : (
                  <div className='w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded flex items-center justify-center'>
                    {getFileIcon(filePreview.file)}
                  </div>
                )}

                <div className='flex-1 min-w-0'>
                  <p className='text-sm font-medium text-gray-900 dark:text-white truncate'>
                    {filePreview.file.name}
                  </p>
                  <p className='text-xs text-gray-500'>
                    {formatFileSize(filePreview.file.size)}
                  </p>

                  {filePreview.error && (
                    <p className='text-xs text-red-600 mt-1'>
                      {filePreview.error}
                    </p>
                  )}
                </div>
              </div>

              <div className='flex items-center space-x-2'>
                {filePreview.uploading &&
                  showProgress &&
                  getCurrentProgress() && (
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
                        {currentUploadService === 'cloudinary' ? '☁️' : '🔥'}
                      </p>
                    </div>
                  )}

                {filePreview.uploaded && (
                  <span className='text-green-600 text-xs font-medium'>
                    Uploaded
                  </span>
                )}

                <Button
                  variant='ghost'
                  size='sm'
                  onClick={() => removeFile(index)}
                  disabled={filePreview.uploading}
                  className='h-8 w-8 p-0'
                >
                  <X className='w-4 h-4' />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
