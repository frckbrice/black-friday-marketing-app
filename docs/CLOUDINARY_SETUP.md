# Cloudinary Setup for File Uploads

This application uses Cloudinary as the primary file upload service with Firebase Storage as a fallback.

## Required Environment Variables

Add these environment variables to your `.env.local` file:

```env
# Cloudinary Configuration
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your_cloud_name_here
NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=lottery-app
```

## How to Get Cloudinary Credentials

1. **Sign up for Cloudinary** (free tier available):
   - Go to https://cloudinary.com/
   - Create a free account

2. **Get your Cloud Name**:
   - After login, go to Dashboard
   - Copy the "Cloud name" value
   - Add it to `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`

3. **Create Upload Preset**:
   - Go to Settings > Upload
   - Click "Add upload preset"
   - Name it `lottery-app`
   - Set signing mode to "Unsigned"
   - Configure folder structure and restrictions as needed
   - Save the preset

## Features Using Cloudinary

### Vendor Application Feature

- **Company logos**: Uploaded to `vendor-applications/logos/` folder
- **Business documents**: Uploaded to `vendor-applications/documents/` folder
- **File limits**: 5MB for logos, 10MB for documents
- **Supported formats**:
  - Logos: JPG, PNG, WebP, GIF
  - Documents: PDF, JPG, PNG, WebP, Word docs

### Profile Feature

- **User avatars**: Uploaded to `user-avatars/` folder
- **File limits**: 5MB maximum
- **Supported formats**: JPG, PNG, WebP, GIF

## Upload Process

1. **Primary**: Cloudinary upload (fast, reliable)
2. **Fallback**: Firebase Storage (if Cloudinary fails)
3. **Error handling**: User-friendly messages for all failure cases

## Benefits of This Approach

- **Reliability**: Two-tier fallback system ensures uploads always work
- **Performance**: Cloudinary's global CDN for fast image delivery
- **Cost-effective**: Free tier covers most development needs
- **Easy migration**: Can switch between services without code changes

## Development vs Production

- **Development**: Both Cloudinary and Firebase work
- **Production**: Primarily uses Cloudinary for better performance
- **Testing**: Mock uploads available in test environment

## Folder Structure in Cloudinary

```
lottery-app/
├── vendor-applications/
│   ├── logos/
│   └── documents/
└── user-avatars/
```

## Security Notes

- Upload presets should be "unsigned" for client-side uploads
- File type validation happens on both client and server
- File size limits enforced to prevent abuse
- Folder structure keeps files organized by feature
