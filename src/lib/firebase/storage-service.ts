import {
  deleteObject,
  FullMetadata,
  getDownloadURL,
  getMetadata,
  ref,
  uploadBytes,
  uploadBytesResumable,
} from 'firebase/storage';
import { storage } from './config';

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
   * Upload file with progress tracking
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

          // Create upload task for progress tracking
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
            error => {
              console.error('Upload error:', error);
              reject(error);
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
        } catch (error) {
          reject(error);
        }
      };

      executeUpload().catch(reject);
    });
  }

  /**
   * Simple upload without progress tracking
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

      const snapshot = await uploadBytes(storageRef, file);
      const url = await getDownloadURL(snapshot.ref);
      const metadata = await getMetadata(snapshot.ref);

      return {
        url,
        path: filePath,
        metadata,
      };
    } catch (error) {
      console.error('Upload error:', error);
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
      console.error('Delete error:', error);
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
        console.error(`Error uploading file ${i}:`, error);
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
      console.error('Get metadata error:', error);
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
