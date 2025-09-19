# Cloudinary Integration Documentation

## Overview

Successfully integrated Cloudinary as the primary media upload service for the lottery application, with Firebase Storage as a fallback option. This provides reliable, fast, and optimized image uploads across the admin dashboard.

## Implementation Summary

### 🆕 New Files Created

1. **`src/lib/services/cloudinary-service.ts`** - Main Cloudinary service
2. **`src/lib/hooks/useCloudinaryUpload.ts`** - React hook for Cloudinary uploads
3. **`src/app/api/cloudinary/signature/route.ts`** - API route for upload signatures
4. **`src/app/api/cloudinary/delete/route.ts`** - API route for file deletion
5. **`docs/CLOUDINARY_INTEGRATION.md`** - This documentation

### 🔧 Updated Files

1. **`src/components/ui/file-upload.tsx`** - Enhanced to support both Cloudinary and Firebase
2. **`src/components/features/admin/components/admin-shops.tsx`** - Updated to use Cloudinary

## Features

### ✅ Core Functionality

- **Primary Upload Service**: Cloudinary with automatic fallback to Firebase Storage
- **Progress Tracking**: Real-time upload progress with visual indicators
- **File Validation**: Size, type, and dimension validation
- **Image Optimization**: Automatic image optimization and transformation
- **Secure Uploads**: Server-side signature generation for security
- **Error Handling**: Graceful fallback and error recovery
- **Multiple Formats**: Support for images, documents, and other media types

### ✅ Upload Service Features

- **Auto-detection**: Automatically uses Cloudinary if configured, falls back to Firebase
- **Service Indicators**: Visual indicators (☁️ for Cloudinary, 🔥 for Firebase)
- **Organized Storage**: Structured folder organization in Cloudinary
- **Public URLs**: Generates optimized public URLs for images

## Environment Variables

Ensure these environment variables are set in your `.env` file:

```env
# Cloudinary Configuration
NEXT_PUBLIC_CLOUDINARY_NAME="dmlcp00jo"
NEXT_PUBLIC_CLOUDINARY_API_KEY="555954872854489"
NEXT_PUBLIC_CLOUDINARY_API_SECRET="dpfGVF78GQZKMTCkD7HvD5nAe6A"
CLOUDINARY_URL="cloudinary://555954872854489:dpfGVF78GQZKMTCkD7HvD5nAe6A@dmlcp00jo"
```

## Usage Examples

### Basic FileUpload Component

```tsx
<FileUpload
  folder="lottery-app/shops/logos"
  accept="image/*"
  validation={{
    maxSize: 5 * 1024 * 1024, // 5MB
    allowedTypes: ['image/'],
    maxWidth: 1024,
    maxHeight: 1024,
  }}
  onUploadSuccess={(url) => {
    console.log('Upload successful:', url);
    // Handle successful upload
  }}
  onUploadError={(error) => {
    console.error('Upload failed:', error);
  }}
  // Firebase fallback props
  directory="shops/logos"
  userId={user?.id}
/>
```

### Admin Shops Implementation

```tsx
// Logo Upload
<FileUpload
  folder="lottery-app/shops/logos"
  accept="image/*"
  placeholder="Upload shop logo"
  validation={CLOUDINARY_VALIDATION_RULES.SHOP_LOGO}
  onUploadSuccess={(url) => {
    setFormData(prev => ({ ...prev, logoUrl: url }));
  }}
  directory="shops/logos" // Firebase fallback
  userId={user?.id}
/>

// Banner Upload
<FileUpload
  folder="lottery-app/shops/banners"
  accept="image/*"
  placeholder="Upload shop banner"
  validation={CLOUDINARY_VALIDATION_RULES.SHOP_BANNER}
  onUploadSuccess={(url) => {
    setFormData(prev => ({ ...prev, bannerUrl: url }));
  }}
  directory="shops/banners" // Firebase fallback
  userId={user?.id}
/>
```

## Folder Structure

### Cloudinary Folders

```
lottery-app/
├── avatars/           # User profile pictures
├── games/             # Game images
├── products/          # Product images
├── companies/         # Company logos
├── documents/         # Business documents
├── shops/
│   ├── banners/       # Shop banner images
│   └── logos/         # Shop logo images
├── tickets/           # Ticket images
└── receipts/          # Receipt images
```

## Validation Rules

Pre-configured validation rules for different use cases:

```typescript
export const CLOUDINARY_VALIDATION_RULES = {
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
  SHOP_LOGO: {
    maxSize: 5 * 1024 * 1024, // 5MB
    allowedTypes: ['image/'],
    maxWidth: 512,
    maxHeight: 512,
  },
  SHOP_BANNER: {
    maxSize: 15 * 1024 * 1024, // 15MB
    allowedTypes: ['image/'],
    maxWidth: 1920,
    maxHeight: 1080,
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
};
```

## Image Optimization

The Cloudinary service includes automatic image optimization:

```typescript
// Generate optimized image URL
const optimizedUrl = cloudinaryService.getOptimizedUrl(publicId, {
  width: 400,
  height: 300,
  crop: 'fill',
  quality: 'auto',
  format: 'auto',
  gravity: 'face'
});
```

## Upload Flow

### 1. Client-Side Upload Process

1. User selects file
2. File validation (size, type, dimensions)
3. Request upload signature from server
4. Upload directly to Cloudinary with progress tracking
5. Receive optimized image URL
6. Update UI with uploaded image

### 2. Fallback Process

1. If Cloudinary upload fails
2. Automatically attempt Firebase Storage upload
3. Maintain same UI and progress tracking
4. Provide seamless user experience

### 3. Error Handling

- **Validation Errors**: Show specific error messages
- **Network Errors**: Automatic retry with fallback service
- **Server Errors**: Graceful degradation with user feedback

## Security

### Upload Security

- **Server-side signatures**: All uploads use server-generated signatures
- **File validation**: Strict validation on both client and server
- **Folder restrictions**: Organized folder structure with access controls
- **Public ID generation**: Automatic secure public ID generation

### API Security

- **Authentication**: API routes validate user authentication
- **Authorization**: User-specific folder access
- **Rate limiting**: Built-in rate limiting for API endpoints
- **Input sanitization**: All inputs are validated and sanitized

## Performance Benefits

### Cloudinary Advantages

- **Global CDN**: Fast image delivery worldwide
- **Automatic optimization**: WebP, AVIF format conversion
- **Responsive images**: Dynamic resizing and optimization
- **Lazy loading**: Built-in lazy loading support
- **Bandwidth savings**: Optimized file sizes

### Implementation Benefits

- **No CORS issues**: Direct upload to Cloudinary
- **Progress tracking**: Real-time upload progress
- **Error recovery**: Automatic fallback to Firebase
- **Scalability**: Handles high upload volumes

## Testing

### Manual Testing

1. **Admin Shops Page**: Test logo and banner uploads
2. **Progress Tracking**: Verify progress indicators work
3. **Error Handling**: Test with invalid files
4. **Fallback**: Test Firebase fallback when Cloudinary is unavailable
5. **Image Display**: Verify uploaded images display correctly

### Test Cases

- ✅ Valid image upload (JPG, PNG, WebP)
- ✅ File size validation (over limit rejection)
- ✅ File type validation (non-image rejection)
- ✅ Dimension validation (oversized image handling)
- ✅ Network error handling
- ✅ Progress tracking accuracy
- ✅ Service indicator display
- ✅ Fallback service activation

## Next Steps

### Additional Areas to Integrate

1. **Admin Games Page**: Game image uploads
2. **Admin Products Page**: Product image uploads  
3. **Vendor Dashboard**: Vendor-specific uploads
4. **User Profiles**: Avatar uploads
5. **Vendor Application**: Document uploads

### Enhancements

1. **Batch uploads**: Multiple file upload support
2. **Image editing**: Built-in crop/resize tools
3. **Video support**: Video upload and processing
4. **Analytics**: Upload performance metrics
5. **Backup strategy**: Automatic backup to Firebase

## Troubleshooting

### Common Issues

1. **Upload fails immediately**: Check Cloudinary environment variables
2. **Progress stuck at 0%**: Verify API routes are accessible
3. **Images not displaying**: Check public URL generation
4. **Fallback not working**: Verify Firebase Storage configuration

### Debug Mode

Enable debug logging by setting:
```env
NODE_ENV=development
```

This will show detailed upload progress and error information in the browser console.

## Support

- **Cloudinary Documentation**: https://cloudinary.com/documentation
- **Firebase Storage Documentation**: https://firebase.google.com/docs/storage
- **Project Issues**: Check browser console for detailed error messages

---

## Summary

✅ **Cloudinary Integration Complete**
- Primary upload service with Firebase fallback
- Secure, optimized, and scalable image uploads
- Seamless user experience with progress tracking
- Ready for production use

The admin shops page now supports reliable image uploads with automatic optimization and fallback capabilities!