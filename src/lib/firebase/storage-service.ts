import {
  deleteObject,
  FullMetadata,
  getDownloadURL,
  getMetadata,
  ref,
  uploadBytes,
  uploadBytesResumable,
} from 'firebase/storage';
import { storage, auth } from './config';
import { logger } from '@/lib/utils/logger';

export interface UploadProgress {
  bytesTransferred: number;
  totalBytes: number;
  progress: number;
  state: 'running' | 'paused' | 'success' | 'canceled' | 'error';
}

export interface UploadResult {
  url: string;
  path: string;
  metadata: FullMetadata;
}

export interface FileValidation {
  maxSize?: number; // in bytes
  allowedTypes?: readonly string[];
  maxWidth?: number; // for images
  maxHeight?: number; // for images
}

export class FirebaseStorageService {
  private static instance: FirebaseStorageService;

  public static getInstance(): FirebaseStorageService {
    if (!FirebaseStorageService.instance) {
      FirebaseStorageService.instance = new FirebaseStorageService();
    }
    return FirebaseStorageService.instance;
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
   * Generate a safe file path for Firebase Storage
   */
  private generateFilePath(
    directory: string,
    fileName: string,
    userId?: string
  ): string {
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(2, 15);
    const sanitizedFileName = fileName
      .replace(/[^a-zA-Z0-9.-]/g, '_')
      .toLowerCase();

    if (userId) {
      return `${directory}/${userId}/${timestamp}_${randomId}_${sanitizedFileName}`;
    }
    return `${directory}/${timestamp}_${randomId}_${sanitizedFileName}`;
  }

  /**
   * Upload file with progress tracking (with CORS fallback)
   */
  public uploadWithProgress(
    file: File,
    directory: string,
    onProgress?: (progress: UploadProgress) => void,
    userId?: string,
    validation?: FileValidation
  ): Promise<UploadResult> {
    return new Promise((resolve, reject) => {
      const executeUpload = async () => {
        try {
          // Validate file
          if (validation) {
            await this.validateFile(file, validation);
          }

          const filePath = this.generateFilePath(directory, file.name, userId);
          const storageRef = ref(storage, filePath);

          try {
            // Try client-side upload with progress tracking
            const uploadTask = uploadBytesResumable(storageRef, file);

            uploadTask.on(
              'state_changed',
              snapshot => {
                const progress =
                  (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                const progressData: UploadProgress = {
                  bytesTransferred: snapshot.bytesTransferred,
                  totalBytes: snapshot.totalBytes,
                  progress,
                  state: snapshot.state as UploadProgress['state'],
                };

                if (onProgress) {
                  onProgress(progressData);
                }
              },
              async clientError => {
                logger.warn(
                  'Client-side upload with progress failed, trying server-side:',
                  clientError
                );

                try {
                  // Fallback to server-side upload
                  if (onProgress) {
                    onProgress({
                      bytesTransferred: 0,
                      totalBytes: file.size,
                      progress: 0,
                      state: 'running',
                    });
                  }

                  const result = await this.uploadViaAPI(
                    file,
                    directory,
                    userId
                  );

                  if (onProgress) {
                    onProgress({
                      bytesTransferred: file.size,
                      totalBytes: file.size,
                      progress: 100,
                      state: 'success',
                    });
                  }

                  resolve(result);
                } catch (serverError) {
                  reject(serverError);
                }
              },
              async () => {
                try {
                  const url = await getDownloadURL(uploadTask.snapshot.ref);
                  const metadata = await getMetadata(uploadTask.snapshot.ref);

                  resolve({
                    url,
                    path: filePath,
                    metadata,
                  });
                } catch (error) {
                  reject(error);
                }
              }
            );
          } catch (clientError) {
            logger.warn(
              'Client-side upload initialization failed, trying server-side:',
              clientError
            );

            // Fallback to server-side upload
            try {
              if (onProgress) {
                onProgress({
                  bytesTransferred: 0,
                  totalBytes: file.size,
                  progress: 0,
                  state: 'running',
                });
              }

              const result = await this.uploadViaAPI(file, directory, userId);

              if (onProgress) {
                onProgress({
                  bytesTransferred: file.size,
                  totalBytes: file.size,
                  progress: 100,
                  state: 'success',
                });
              }

              resolve(result);
            } catch (serverError) {
              reject(serverError);
            }
          }
        } catch (error) {
          reject(error);
        }
      };

      executeUpload().catch(reject);
    });
  }

  /**
   * Server-side upload via API route (handles CORS issues)
   */
  private async uploadViaAPI(
    file: File,
    directory: string,
    userId?: string
  ): Promise<UploadResult> {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User must be authenticated for server-side upload');
    }

    const idToken = await user.getIdToken();

    const formData = new FormData();
    formData.append('file', file);
    formData.append('directory', directory);
    if (userId) {
      formData.append('userId', userId);
    }

    const response = await fetch('/api/upload', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Server upload failed');
    }

    const result = await response.json();

    return {
      url: result.url,
      path: result.path,
      metadata: result.metadata as FullMetadata,
    };
  }

  /**
   * Simple upload without progress tracking (with CORS fallback)
   */
  public async upload(
    file: File,
    directory: string,
    userId?: string,
    validation?: FileValidation
  ): Promise<UploadResult> {
    try {
      // Validate file
      if (validation) {
        await this.validateFile(file, validation);
      }

      const filePath = this.generateFilePath(directory, file.name, userId);
      const storageRef = ref(storage, filePath);

      try {
        // Try client-side upload first
        const snapshot = await uploadBytes(storageRef, file);
        const url = await getDownloadURL(snapshot.ref);
        const metadata = await getMetadata(snapshot.ref);

        return {
          url,
          path: filePath,
          metadata,
        };
      } catch (clientError) {
        logger.warn(
          'Client-side upload failed, trying server-side:',
          clientError
        );

        // Fallback to server-side upload
        return await this.uploadViaAPI(file, directory, userId);
      }
    } catch (error) {
      logger.error('Upload error:', error);
      throw error;
    }
  }

  /**
   * Delete file from storage
   */
  public async deleteFile(filePath: string): Promise<void> {
    try {
      const storageRef = ref(storage, filePath);
      await deleteObject(storageRef);
    } catch (error) {
      logger.error('Delete error:', error);
      throw error;
    }
  }

  /**
   * Upload multiple files
   */
  public async uploadMultiple(
    files: File[],
    directory: string,
    userId?: string,
    validation?: FileValidation,
    onProgress?: (fileIndex: number, progress: UploadProgress) => void
  ): Promise<UploadResult[]> {
    const results: UploadResult[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        const result = await this.uploadWithProgress(
          file,
          directory,
          progress => onProgress?.(i, progress),
          userId,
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
   * Get file metadata
   */
  public async getFileMetadata(filePath: string): Promise<FullMetadata> {
    try {
      const storageRef = ref(storage, filePath);
      return await getMetadata(storageRef);
    } catch (error) {
      logger.error('Get metadata error:', error);
      throw error;
    }
  }

  /**
   * Check if file exists
   */
  public async fileExists(filePath: string): Promise<boolean> {
    try {
      const storageRef = ref(storage, filePath);
      await getMetadata(storageRef);
      return true;
    } catch (error) {
      return false;
    }
  }
}

// Pre-configured validation rules for common use cases
export const VALIDATION_RULES = {
  AVATAR: {
    maxSize: 5 * 1024 * 1024, // 5MB
    allowedTypes: ['image/'],
    maxWidth: 1024,
    maxHeight: 1024,
  },
  GAME_IMAGE: {
    maxSize: 10 * 1024 * 1024, // 10MB
    allowedTypes: ['image/'],
    maxWidth: 2048,
    maxHeight: 2048,
  },
  PRODUCT_IMAGE: {
    maxSize: 10 * 1024 * 1024, // 10MB
    allowedTypes: ['image/'],
    maxWidth: 2048,
    maxHeight: 2048,
  },
  COMPANY_LOGO: {
    maxSize: 5 * 1024 * 1024, // 5MB
    allowedTypes: ['image/'],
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
    ],
  },
  SHOP_BANNER: {
    maxSize: 15 * 1024 * 1024, // 15MB
    allowedTypes: ['image/'],
    maxWidth: 1920,
    maxHeight: 1080,
  },
} as const;

// Storage directories
export const STORAGE_DIRECTORIES = {
  AVATARS: 'avatars',
  GAME_IMAGES: 'games/images',
  PRODUCT_IMAGES: 'products/images',
  COMPANY_LOGOS: 'companies/logos',
  BUSINESS_DOCUMENTS: 'companies/documents',
  SHOP_BANNERS: 'shops/banners',
  SHOP_LOGOS: 'shops/logos',
  TICKETS: 'tickets',
  RECEIPTS: 'receipts',
} as const;

// Singleton instance
export const storageService = FirebaseStorageService.getInstance();
