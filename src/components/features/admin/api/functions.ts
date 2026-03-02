// Import utilities from centralized location
import {
  debounce,
  deepClone,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNumber,
  generateId,
  generateRandomString,
  getTimeAgo,
  isEmpty,
  isNullOrUndefined,
  isValidEmail,
  isValidPhoneNumber,
  removeDuplicates,
  sortBy,
  throttle,
  toTitleCase,
} from '@/lib/utils/index';

/**
 * Format duration in minutes to human-readable format
 */
export const formatDuration = (minutes: number): string => {
  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    if (remainingMinutes === 0) {
      return `${hours}h`;
    }
    return `${hours}h ${remainingMinutes}m`;
  }
  return `${minutes}m`;
};

/**
 * Calculate growth percentage between two values
 */
export const calculateGrowth = (current: number, previous: number): number => {
  if (previous === 0) return current > 0 ? 100 : 0;
  return ((current - previous) / previous) * 100;
};

/**
 * Validate file type
 */
export const isValidFileType = (
  file: File,
  allowedTypes: string[]
): boolean => {
  return allowedTypes.includes(file.type);
};

/**
 * Validate file size
 */
export const isValidFileSize = (file: File, maxSizeInMB: number): boolean => {
  const maxSizeInBytes = maxSizeInMB * 1024 * 1024;
  return file.size <= maxSizeInBytes;
};

/**
 * Generate report filename with timestamp
 */
export const generateReportFilename = (
  type: string,
  format: string
): string => {
  const timestamp = new Date().toISOString().slice(0, 10);
  return `${type}-report-${timestamp}.${format.toLowerCase()}`;
};

/**
 * Create and download blob as file
 */
export const downloadBlob = (blob: Blob, filename: string): void => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

/**
 * Convert array to CSV format
 */
export const arrayToCSV = (data: any[]): string => {
  if (data.length === 0) return '';

  const headers = Object.keys(data[0]);
  const csvHeaders = headers.join(',');

  const csvRows = data.map(row =>
    headers
      .map(header => {
        const value = row[header];
        // Escape quotes and wrap in quotes if contains comma
        const stringValue = String(value || '');
        if (stringValue.includes(',') || stringValue.includes('"')) {
          return `"${stringValue.replace(/"/g, '""')}"`;
        }
        return stringValue;
      })
      .join(',')
  );

  return [csvHeaders, ...csvRows].join('\n');
};

/**
 * Export data as CSV file
 */
export const exportAsCSV = (data: any[], filename: string): void => {
  const csv = arrayToCSV(data);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  downloadBlob(blob, filename);
};

/**
 * Export data as JSON file
 */
export const exportAsJSON = (data: any, filename: string): void => {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  downloadBlob(blob, filename);
};

/**
 * Validate admin permissions
 */
export const hasAdminPermission = (
  userRole: string,
  requiredPermission: string
): boolean => {
  // Admin has all permissions
  if (userRole === 'ADMIN') return true;

  // Add specific permission checks here
  return false;
};

/**
 * Get status color for badges
 */
export const getStatusColor = (status: string): string => {
  const statusColors: Record<string, string> = {
    ACTIVE: 'bg-green-100 text-green-800',
    INACTIVE: 'bg-gray-100 text-gray-800',
    PENDING: 'bg-yellow-100 text-yellow-800',
    REJECTED: 'bg-red-100 text-red-800',
    APPROVED: 'bg-blue-100 text-blue-800',
    COMPLETED: 'bg-purple-100 text-purple-800',
  };

  return statusColors[status] || 'bg-gray-100 text-gray-800';
};

/**
 * Format table data for display
 */
export const formatTableData = (data: any[]): any[] => {
  return data.map(item => ({
    ...item,
    createdAt: item.createdAt ? formatDate(item.createdAt) : '-',
    updatedAt: item.updatedAt ? formatDate(item.updatedAt) : '-',
  }));
};

/**
 * Paginate array data
 */
export const paginateArray = <T>(
  array: T[],
  page: number,
  pageSize: number
): T[] => {
  const startIndex = (page - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  return array.slice(startIndex, endIndex);
};

/**
 * Calculate pagination info
 */
export const getPaginationInfo = (
  totalItems: number,
  page: number,
  pageSize: number
) => {
  const totalPages = Math.ceil(totalItems / pageSize);
  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);

  return {
    totalPages,
    startItem,
    endItem,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
};

/**
 * Get status icon for vendor applications
 */
export const getStatusIcon = (status: string): string => {
  switch (status) {
    case 'PENDING':
      return '⏳';
    case 'APPROVED':
      return '✅';
    case 'REJECTED':
      return '❌';
    case 'SUSPENDED':
      return '⏸️';
    default:
      return '❓';
  }
};

/**
 * Get status badge classes
 */
export const getStatusBadgeClasses = (status: string): string => {
  switch (status) {
    case 'PENDING':
      return 'bg-yellow-100 text-yellow-800';
    case 'APPROVED':
      return 'bg-green-100 text-green-800';
    case 'REJECTED':
      return 'bg-red-100 text-red-800';
    case 'SUSPENDED':
      return 'bg-orange-100 text-orange-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

/**
 * Get status badge text
 */
export const getStatusBadgeText = (status: string): string => {
  switch (status) {
    case 'PENDING':
      return 'Pending';
    case 'APPROVED':
      return 'Approved';
    case 'REJECTED':
      return 'Rejected';
    case 'SUSPENDED':
      return 'Suspended';
    default:
      return 'Unknown';
  }
};

// Re-export commonly used utilities for backward compatibility
export {
  debounce,
  deepClone,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNumber,
  generateId,
  generateRandomString,
  getTimeAgo,
  isEmpty,
  isNullOrUndefined,
  isValidEmail,
  isValidPhoneNumber,
  removeDuplicates,
  sortBy,
  throttle,
  toTitleCase,
};
