'use client';

import { logger } from '@/lib/utils/logger';

export interface UploadProgress {
  bytesTransferred: number;
  totalBytes: number;
  progress: number;
  state: 'running' | 'paused' | 'success' | 'canceled' | 'error';
}

export interface UploadResult {
  url: string;
  secureUrl: string;
  publicId: string;
  assetId: string;
  width?: number;
  height?: number;
  format: string;
  resourceType: string;
  bytes: number;
}

export interface FileValidation {
  maxSize?: number; // in bytes
  allowedTypes?: readonly string[];
  maxWidth?: number; // for images
  maxHeight?: number; // for images
}

export class CloudinaryService {
  private static instance: CloudinaryService;
  private cloudName: string;

  constructor() {
    this.cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_NAME || '';
    if (!this.cloudName) {
      throw new Error('NEXT_PUBLIC_CLOUDINARY_NAME is not configured');
    }
  }

  public static getInstance(): CloudinaryService {
    if (!CloudinaryService.instance) {
      CloudinaryService.instance = new CloudinaryService();
    }
    return CloudinaryService.instance;
  }

  /**
   * Validate file before upload
   */
  public validateFile(
    file: File,
    validation?: FileValidation
  ): Promise<boolean> {
    return new Promise((resolve, reject) => {
      const errors: string[] = [];

      // Check file size
      if (validation?.maxSize && file.size > validation.maxSize) {
        errors.push(
          `File size ${(file.size / 1024 / 1024).toFixed(
            2
          )}MB exceeds maximum of ${(validation.maxSize / 1024 / 1024).toFixed(
            2
          )}MB`
        );
      }

      // Check file type
      if (validation?.allowedTypes && validation.allowedTypes.length > 0) {
        const isAllowed = validation.allowedTypes.some(type =>
          file.type.startsWith(type)
        );
        if (!isAllowed) {
          errors.push(
            `File type ${file.type} is not allowed. Allowed types: ${validation.allowedTypes.join(
              ', '
            )}`
          );
        }
      }

      // For images, validate dimensions
      if (
        file.type.startsWith('image/') &&
        (validation?.maxWidth || validation?.maxHeight)
      ) {
        const img = new Image();
        img.onload = () => {
          if (validation.maxWidth && img.width > validation.maxWidth) {
            errors.push(
              `Image width ${img.width}px exceeds maximum of ${validation.maxWidth}px`
            );
          }
          if (validation.maxHeight && img.height > validation.maxHeight) {
            errors.push(
              `Image height ${img.height}px exceeds maximum of ${validation.maxHeight}px`
            );
          }

          if (errors.length > 0) {
            reject(new Error(errors.join(', ')));
          } else {
            resolve(true);
          }
        };
        img.onerror = () => reject(new Error('Invalid image file'));
        img.src = URL.createObjectURL(file);
      } else {
        if (errors.length > 0) {
          reject(new Error(errors.join(', ')));
        } else {
          resolve(true);
        }
      }
    });
  }

  /**
   * Generate upload parameters for client-side upload
   */
  private async getUploadSignature(
    folder: string,
    resourceType: 'image' | 'video' | 'raw' | 'auto' = 'auto'
  ): Promise<{
    signature: string;
    timestamp: number;
    apiKey: string;
    cloudName: string;
    folder: string;
  }> {
    const response = await fetch('/api/cloudinary/signature', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        folder,
        resourceType,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to get upload signature');
    }

    return response.json();
  }

  /**
   * Upload file with progress tracking using Cloudinary
   */
  public async uploadWithProgress(
    file: File,
    folder: string,
    onProgress?: (progress: UploadProgress) => void,
    validation?: FileValidation
  ): Promise<UploadResult> {
    try {
      // Validate file
      if (validation) {
        await this.validateFile(file, validation);
      }

      // Get resource type based on file type
      let resourceType: 'image' | 'video' | 'raw' | 'auto' = 'auto';
      if (file.type.startsWith('image/')) {
        resourceType = 'image';
      } else if (file.type.startsWith('video/')) {
        resourceType = 'video';
      }

      // Get upload signature from server
      const uploadConfig = await this.getUploadSignature(folder, resourceType);

      // Create form data
      const formData = new FormData();
      formData.append('file', file);
      formData.append('signature', uploadConfig.signature);
      formData.append('timestamp', uploadConfig.timestamp.toString());
      formData.append('api_key', uploadConfig.apiKey);
      formData.append('folder', uploadConfig.folder);

      // Create XMLHttpRequest for progress tracking
      const xhr = new XMLHttpRequest();

      return new Promise<UploadResult>((resolve, reject) => {
        // Track upload progress
        xhr.upload.addEventListener('progress', event => {
          if (event.lengthComputable && onProgress) {
            const progress = (event.loaded / event.total) * 100;
            onProgress({
              bytesTransferred: event.loaded,
              totalBytes: event.total,
              progress,
              state: 'running',
            });
          }
        });

        // Handle upload completion
        xhr.addEventListener('load', () => {
          if (xhr.status === 200) {
            try {
              const result = JSON.parse(xhr.responseText);

              if (onProgress) {
                onProgress({
                  bytesTransferred: file.size,
                  totalBytes: file.size,
                  progress: 100,
                  state: 'success',
                });
              }

              resolve({
                url: result.url,
                secureUrl: result.secure_url,
                publicId: result.public_id,
                assetId: result.asset_id,
                width: result.width,
                height: result.height,
                format: result.format,
                resourceType: result.resource_type,
                bytes: result.bytes,
              });
            } catch (error) {
              reject(new Error('Failed to parse upload response'));
            }
          } else {
            reject(new Error(`Upload failed with status: ${xhr.status}`));
          }
        });

        // Handle upload errors
        xhr.addEventListener('error', () => {
          if (onProgress) {
            onProgress({
              bytesTransferred: 0,
              totalBytes: file.size,
              progress: 0,
              state: 'error',
            });
          }
          reject(new Error('Upload failed'));
        });

        // Start upload
        xhr.open(
          'POST',
          `https://api.cloudinary.com/v1_1/${this.cloudName}/${resourceType}/upload`
        );
        xhr.send(formData);
      });
    } catch (error) {
      logger.error('Upload error:', error);
      throw error;
    }
  }

  /**
   * Simple upload without progress tracking
   */
  public async upload(
    file: File,
    folder: string,
    validation?: FileValidation
  ): Promise<UploadResult> {
    return this.uploadWithProgress(file, folder, undefined, validation);
  }

  /**
   * Upload multiple files
   */
  public async uploadMultiple(
    files: File[],
    folder: string,
    validation?: FileValidation,
    onProgress?: (fileIndex: number, progress: UploadProgress) => void
  ): Promise<UploadResult[]> {
    const results: UploadResult[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        const result = await this.uploadWithProgress(
          file,
          folder,
          progress => onProgress?.(i, progress),
          validation
        );
        results.push(result);
      } catch (error) {
        logger.error(`Error uploading file ${i}:`, error);
        throw error;
      }
    }

    return results;
  }

  /**
   * Delete file from Cloudinary
   */
  public async deleteFile(publicId: string): Promise<void> {
    try {
      const response = await fetch('/api/cloudinary/delete', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ publicId }),
      });

      if (!response.ok) {
        throw new Error('Failed to delete file');
      }
    } catch (error) {
      logger.error('Delete error:', error);
      throw error;
    }
  }

  /**
   * Generate optimized image URL with transformations
   */
  public getOptimizedUrl(
    publicId: string,
    transformations?: {
      width?: number;
      height?: number;
      crop?: 'fill' | 'fit' | 'scale' | 'crop' | 'thumb';
      quality?: 'auto' | number;
      format?: 'auto' | 'webp' | 'jpg' | 'png';
      gravity?: 'auto' | 'face' | 'center';
    }
  ): string {
    const baseUrl = `https://res.cloudinary.com/${this.cloudName}/image/upload`;

    if (!transformations) {
      return `${baseUrl}/${publicId}`;
    }

    const params: string[] = [];

    if (transformations.width) params.push(`w_${transformations.width}`);
    if (transformations.height) params.push(`h_${transformations.height}`);
    if (transformations.crop) params.push(`c_${transformations.crop}`);
    if (transformations.quality) params.push(`q_${transformations.quality}`);
    if (transformations.format) params.push(`f_${transformations.format}`);
    if (transformations.gravity) params.push(`g_${transformations.gravity}`);

    const transformString = params.join(',');
    return `${baseUrl}/${transformString}/${publicId}`;
  }
}

// Pre-configured validation rules for common use cases
export const CLOUDINARY_VALIDATION_RULES = {
  AVATAR: {
    maxSize: 5 * 1024 * 1024, // 5MB
    allowedTypes: ['image/'] as const,
    maxWidth: 1024,
    maxHeight: 1024,
  },
  GAME_IMAGE: {
    maxSize: 10 * 1024 * 1024, // 10MB
    allowedTypes: ['image/'] as const,
    maxWidth: 2048,
    maxHeight: 2048,
  },
  PRODUCT_IMAGE: {
    maxSize: 10 * 1024 * 1024, // 10MB
    allowedTypes: ['image/'] as const,
    maxWidth: 2048,
    maxHeight: 2048,
  },
  COMPANY_LOGO: {
    maxSize: 5 * 1024 * 1024, // 5MB
    allowedTypes: ['image/'] as const,
    maxWidth: 512,
    maxHeight: 512,
  },
  BUSINESS_DOCUMENT: {
    maxSize: 20 * 1024 * 1024, // 20MB
    allowedTypes: [
      'application/pdf',
      'image/',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ] as const,
  },
  SHOP_BANNER: {
    maxSize: 15 * 1024 * 1024, // 15MB
    allowedTypes: ['image/'] as const,
    maxWidth: 1920,
    maxHeight: 1080,
  },
  SHOP_LOGO: {
    maxSize: 5 * 1024 * 1024, // 5MB
    allowedTypes: ['image/'] as const,
    maxWidth: 512,
    maxHeight: 512,
  },
} as const;

// Cloudinary folders for organization
export const CLOUDINARY_FOLDERS = {
  AVATARS: 'lottery-app/avatars',
  GAME_IMAGES: 'lottery-app/games',
  PRODUCT_IMAGES: 'lottery-app/products',
  COMPANY_LOGOS: 'lottery-app/companies',
  BUSINESS_DOCUMENTS: 'lottery-app/documents',
  SHOP_BANNERS: 'lottery-app/shops/banners',
  SHOP_LOGOS: 'lottery-app/shops/logos',
  TICKETS: 'lottery-app/tickets',
  RECEIPTS: 'lottery-app/receipts',
} as const;

// Singleton instance
export const cloudinaryService = CloudinaryService.getInstance();
