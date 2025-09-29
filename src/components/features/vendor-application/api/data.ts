// Vendor application configurations and mock data

// File upload configurations for Cloudinary
export const CLOUDINARY_CONFIG = {
  cloudName: process.env.NEXT_PUBLIC_CLOUDINARY_NAME || 'dmlcp00jo',
  uploadPreset:
    process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || 'lottery-app',
  folders: {
    logos: 'vendor-applications/logos',
    documents: 'vendor-applications/documents',
    certificates: 'vendor-applications/certificates',
  },
  limits: {
    logoMaxSize: 5 * 1024 * 1024, // 5MB
    documentMaxSize: 10 * 1024 * 1024, // 10MB
  },
  allowedTypes: {
    logos: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
    documents: [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/webp',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ],
  },
} as const;

// Application status configurations
export const APPLICATION_STATUS = {
  PENDING: {
    id: 'PENDING',
    label: 'Under Review',
    description: 'Your application is being reviewed by our team',
    color: 'orange',
    icon: '⏳',
    nextSteps: ['Wait for admin review', 'Check email for updates'],
  },
  UNDER_REVIEW: {
    id: 'UNDER_REVIEW',
    label: 'Under Review',
    description: 'Your application is currently being reviewed',
    color: 'blue',
    icon: '👀',
    nextSteps: [
      'Wait for review completion',
      'Prepare additional documents if needed',
    ],
  },
  APPROVED: {
    id: 'APPROVED',
    label: 'Approved',
    description: 'Congratulations! Your vendor application has been approved',
    color: 'green',
    icon: '✅',
    nextSteps: [
      'Access vendor dashboard',
      'Create your first game',
      'Set up your shop',
    ],
  },
  REJECTED: {
    id: 'REJECTED',
    label: 'Rejected',
    description: 'Your application was not approved at this time',
    color: 'red',
    icon: '❌',
    nextSteps: [
      'Review rejection reason',
      'Address issues',
      'Reapply when ready',
    ],
  },
} as const;

// Product category configurations for vendor applications
export const PRODUCT_CATEGORIES = {
  ELECTRONICS: {
    id: 'electronics',
    name: 'Electronics',
    description: 'Phones, computers, gadgets, and electronic devices',
    icon: '📱',
    color: '#3B82F6',
    examples: [
      'Smartphones',
      'Laptops',
      'Tablets',
      'Headphones',
      'Gaming consoles',
    ],
  },
  FASHION: {
    id: 'fashion',
    name: 'Fashion & Clothing',
    description: 'Clothing, shoes, accessories, and fashion items',
    icon: '👕',
    color: '#EC4899',
    examples: ['Clothing', 'Shoes', 'Bags', 'Jewelry', 'Watches'],
  },
  HOME_GARDEN: {
    id: 'home_garden',
    name: 'Home & Garden',
    description: 'Home appliances, furniture, and garden items',
    icon: '🏠',
    color: '#10B981',
    examples: ['Furniture', 'Kitchen appliances', 'Home decor', 'Garden tools'],
  },
  BEAUTY_HEALTH: {
    id: 'beauty_health',
    name: 'Beauty & Health',
    description: 'Cosmetics, skincare, health, and wellness products',
    icon: '💄',
    color: '#F59E0B',
    examples: ['Cosmetics', 'Skincare', 'Supplements', 'Fitness equipment'],
  },
  SPORTS_OUTDOORS: {
    id: 'sports_outdoors',
    name: 'Sports & Outdoors',
    description: 'Sports equipment, outdoor gear, and fitness items',
    icon: '⚽',
    color: '#06B6D4',
    examples: ['Sports equipment', 'Camping gear', 'Fitness accessories'],
  },
  BOOKS_MEDIA: {
    id: 'books_media',
    name: 'Books & Media',
    description: 'Books, music, movies, and educational materials',
    icon: '📚',
    color: '#8B5CF6',
    examples: ['Books', 'Educational materials', 'Music', 'Movies'],
  },
  AUTOMOTIVE: {
    id: 'automotive',
    name: 'Automotive',
    description: 'Car accessories, parts, and automotive products',
    icon: '🚗',
    color: '#EF4444',
    examples: ['Car accessories', 'Auto parts', 'Car care products'],
  },
  OTHER: {
    id: 'other',
    name: 'Other',
    description: 'Other products not listed in specific categories',
    icon: '📦',
    color: '#6B7280',
    examples: ['Unique products', 'Specialty items', 'Miscellaneous'],
  },
} as const;

// Application review timeline
export const REVIEW_TIMELINE = {
  SUBMISSION: {
    step: 1,
    title: 'Application Submitted',
    description: 'Your application has been received',
    estimatedTime: 'Immediate',
  },
  INITIAL_REVIEW: {
    step: 2,
    title: 'Initial Review',
    description: 'Basic information and documents are being reviewed',
    estimatedTime: '1-2 business days',
  },
  VERIFICATION: {
    step: 3,
    title: 'Document Verification',
    description: 'Business documents and credentials are being verified',
    estimatedTime: '2-3 business days',
  },
  FINAL_REVIEW: {
    step: 4,
    title: 'Final Review',
    description: 'Final assessment by senior review team',
    estimatedTime: '1-2 business days',
  },
  DECISION: {
    step: 5,
    title: 'Decision',
    description: 'Application decision communicated',
    estimatedTime: 'Same day',
  },
} as const;

// Mock vendor applications for development
export const MOCK_VENDOR_APPLICATIONS = [
  {
    id: 'app_1',
    userId: 'user_1',
    userEmail: 'vendor@example.com',
    userName: 'Jane Smith',
    companyName: 'Smith Electronics',
    businessRegistrationNumber: 'BE123456789',
    companyWebsite: 'https://smithelectronics.com',
    contactEmail: 'contact@smithelectronics.com',
    contactPhone: '+237123456789',
    companyLogoUrl: 'https://res.cloudinary.com/demo/image/upload/sample.jpg',
    businessCertificateUrl:
      'https://res.cloudinary.com/demo/raw/upload/sample.pdf',
    productCategory: 'electronics',
    description:
      'We specialize in high-quality electronics including smartphones, laptops, and accessories.',
    status: 'APPROVED',
    submittedAt: Date.now() - 7 * 24 * 60 * 60 * 1000, // 7 days ago
    reviewedAt: Date.now() - 5 * 24 * 60 * 60 * 1000, // 5 days ago
    reviewedBy: 'admin_1',
    updatedAt: Date.now() - 5 * 24 * 60 * 60 * 1000,
  },
  {
    id: 'app_2',
    userId: 'user_2',
    userEmail: 'fashion@example.com',
    userName: 'Marie Dubois',
    companyName: 'Fashion Hub',
    businessRegistrationNumber: 'FH987654321',
    companyWebsite: 'https://fashionhub.cm',
    contactEmail: 'info@fashionhub.cm',
    contactPhone: '+237987654321',
    companyLogoUrl: null,
    businessCertificateUrl: null,
    productCategory: 'fashion',
    description:
      'Premium fashion store offering the latest trends in clothing and accessories.',
    status: 'PENDING',
    submittedAt: Date.now() - 2 * 24 * 60 * 60 * 1000, // 2 days ago
    reviewedAt: null,
    reviewedBy: null,
    updatedAt: Date.now() - 2 * 24 * 60 * 60 * 1000,
  },
] as const;

// Utility functions
export const getApplicationStatusInfo = (status: string) => {
  return (
    APPLICATION_STATUS[status as keyof typeof APPLICATION_STATUS] ||
    APPLICATION_STATUS.PENDING
  );
};

export const getProductCategoryInfo = (categoryId: string) => {
  return (
    PRODUCT_CATEGORIES[categoryId as keyof typeof PRODUCT_CATEGORIES] ||
    PRODUCT_CATEGORIES.OTHER
  );
};

export const getReviewTimelineProgress = (status: string): number => {
  switch (status) {
    case 'PENDING':
      return 20;
    case 'UNDER_REVIEW':
      return 60;
    case 'APPROVED':
    case 'REJECTED':
      return 100;
    default:
      return 0;
  }
};

export const getEstimatedReviewTime = (status: string): string => {
  switch (status) {
    case 'PENDING':
      return '2-5 business days';
    case 'UNDER_REVIEW':
      return '1-3 business days';
    case 'APPROVED':
    case 'REJECTED':
      return 'Completed';
    default:
      return 'Unknown';
  }
};

export const validateFileType = (
  file: File,
  type: 'logo' | 'document'
): boolean => {
  const allowedTypes =
    type === 'logo'
      ? CLOUDINARY_CONFIG.allowedTypes.logos
      : CLOUDINARY_CONFIG.allowedTypes.documents;

  return (allowedTypes as readonly string[]).includes(file.type);
};

export const validateFileSize = (
  file: File,
  type: 'logo' | 'document'
): boolean => {
  const maxSize =
    type === 'logo'
      ? CLOUDINARY_CONFIG.limits.logoMaxSize
      : CLOUDINARY_CONFIG.limits.documentMaxSize;

  return file.size <= maxSize;
};

export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};
