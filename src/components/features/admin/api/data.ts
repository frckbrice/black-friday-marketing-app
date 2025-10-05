import {
  BarChart3,
  Bell,
  Building2,
  DollarSign,
  FileText,
  Gamepad2,
  Package,
  QrCode,
  Settings,
  Shield,
  ShoppingBag,
  Tag,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import { NavItem, Permission } from './types';

// Mock data removed - production ready
// All data now fetched from Firebase/API

// admin permissions
export const ADMIN_PERMISSIONS = [
  {
    id: 'USERS',
    label: 'User Management',
    description: 'Manage user accounts and profiles',
  },
  {
    id: 'GAMES',
    label: 'Game Management',
    description: 'Create and manage lottery games',
  },
  {
    id: 'VENDORS',
    label: 'Vendor Management',
    description: 'Manage vendor applications and accounts',
  },
  {
    id: 'ANALYTICS',
    label: 'Analytics',
    description: 'View reports and analytics',
  },
  {
    id: 'SETTINGS',
    label: 'System Settings',
    description: 'Configure system settings',
  },
  {
    id: 'PAYMENTS',
    label: 'Payment Management',
    description: 'Handle payment transactions',
  },
];

//   analytics data
export const COLORS = [
  '#f97316',
  '#ef4444',
  '#10b981',
  '#3b82f6',
  '#8b5cf6',
  '#f59e0b',
  '#06b6d4',
];

// Marketplace analytics colors
export const MARKETPLACE_COLORS = [
  '#FF6B6B',
  '#4ECDC4',
  '#45B7D1',
  '#96CEB4',
  '#FFEAA7',
  '#DDA0DD',
  '#98D8C8',
  '#F7DC6F',
];

// Currency options for game creation
export const CURRENCY_OPTIONS = [
  { value: 'XAF', label: 'XAF - CFA Franc (FCFA)' },
  { value: 'USD', label: 'USD - US Dollar' },
  { value: 'EUR', label: 'EUR - Euro' },
  { value: 'GBP', label: 'GBP - British Pound' },
  { value: 'CAD', label: 'CAD - Canadian Dollar' },
  { value: 'AUD', label: 'AUD - Australian Dollar' },
  { value: 'XOF', label: 'XOF - West African Franc' },
] as const;

// Report templates with icons (requires React import in consuming components)
export const REPORT_TEMPLATES = [
  {
    id: 'financial-summary',
    name: 'Financial Summary',
    description:
      'Complete financial overview including revenue, transactions, and trends',
    type: 'FINANCIAL' as const,
    defaultFormat: 'PDF' as const,
    iconName: 'BarChart3',
    iconColor: 'text-green-500',
    parameters: [
      {
        name: 'startDate',
        label: 'Start Date',
        type: 'date' as const,
        required: true,
      },
      {
        name: 'endDate',
        label: 'End Date',
        type: 'date' as const,
        required: true,
      },
      {
        name: 'includeVendors',
        label: 'Include Vendor Breakdown',
        type: 'boolean' as const,
        required: false,
      },
    ],
  },
  {
    id: 'user-analytics',
    name: 'User Analytics',
    description: 'Detailed user behavior and engagement statistics',
    type: 'USERS' as const,
    defaultFormat: 'XLSX' as const,
    iconName: 'Users',
    iconColor: 'text-blue-500',
    parameters: [
      {
        name: 'period',
        label: 'Period',
        type: 'select' as const,
        required: true,
        options: [
          { value: '7d', label: '7 days' },
          { value: '30d', label: '30 days' },
          { value: '90d', label: '90 days' },
          { value: '1y', label: '1 year' },
        ],
      },
      {
        name: 'segmentation',
        label: 'User Segmentation',
        type: 'boolean' as const,
        required: false,
      },
    ],
  },
  {
    id: 'game-performance',
    name: 'Game Performance',
    description: 'Game statistics, popularity, and revenue analysis',
    type: 'GAMES' as const,
    defaultFormat: 'PDF' as const,
    iconName: 'Gamepad2',
    iconColor: 'text-purple-500',
    parameters: [
      {
        name: 'gameIds',
        label: 'Specific Games',
        type: 'multiselect' as const,
        required: false,
      },
      {
        name: 'includeInactive',
        label: 'Include Inactive Games',
        type: 'boolean' as const,
        required: false,
      },
    ],
  },
  {
    id: 'vendor-report',
    name: 'Vendor Report',
    description: 'Vendor performance and commission details',
    type: 'VENDORS' as const,
    defaultFormat: 'XLSX' as const,
    iconName: 'Building2',
    iconColor: 'text-orange-500',
    parameters: [
      {
        name: 'vendorId',
        label: 'Vendor',
        type: 'select' as const,
        required: false,
      },
      {
        name: 'commissionDetails',
        label: 'Include Commission Details',
        type: 'boolean' as const,
        required: false,
      },
    ],
  },
];

// Mock user analytics data for development
export const MOCK_USER_BEHAVIOR_DATA = [
  {
    date: '2025-01-01',
    newUsers: 45,
    activeUsers: 320,
    gameParticipants: 180,
    conversionRate: 56.25,
    avgSessionDuration: 12.5,
  },
  {
    date: '2025-01-02',
    newUsers: 52,
    activeUsers: 340,
    gameParticipants: 195,
    conversionRate: 57.35,
    avgSessionDuration: 13.2,
  },
  {
    date: '2025-01-03',
    newUsers: 38,
    activeUsers: 385,
    gameParticipants: 220,
    conversionRate: 57.14,
    avgSessionDuration: 14.1,
  },
  {
    date: '2025-01-04',
    newUsers: 41,
    activeUsers: 362,
    gameParticipants: 205,
    conversionRate: 56.63,
    avgSessionDuration: 13.8,
  },
  {
    date: '2025-01-05',
    newUsers: 47,
    activeUsers: 398,
    gameParticipants: 235,
    conversionRate: 59.05,
    avgSessionDuration: 15.2,
  },
  {
    date: '2025-01-06',
    newUsers: 55,
    activeUsers: 420,
    gameParticipants: 255,
    conversionRate: 60.71,
    avgSessionDuration: 16.1,
  },
  {
    date: '2025-01-07',
    newUsers: 49,
    activeUsers: 435,
    gameParticipants: 268,
    conversionRate: 61.61,
    avgSessionDuration: 16.8,
  },
];

export const MOCK_USER_METRICS = {
  totalUsers: 2847,
  activeUsers: 1623,
  newUsers: 327,
  gameParticipants: 1558,
  conversionRate: 57.8,
  avgSessionDuration: 14.5,
  retentionRate: 68.2,
  userGrowth: 12.8,
};

export const MOCK_USER_SEGMENTS = [
  {
    name: 'High Value Players',
    count: 285,
    percentage: 18.2,
    color: '#f97316',
  },
  {
    name: 'Regular Players',
    count: 624,
    percentage: 39.8,
    color: '#10b981',
  },
  {
    name: 'Casual Players',
    count: 456,
    percentage: 29.1,
    color: '#3b82f6',
  },
  {
    name: 'New Users',
    count: 203,
    percentage: 12.9,
    color: '#8b5cf6',
  },
];

// Mock notifications removed - production ready
// All notifications now fetched from Firebase/API

// admin roles data
export const DEFAULT_PERMISSIONS: Permission[] = [
  // User Management
  {
    id: 'users.read',
    name: 'View Users',
    description: 'View user profiles and lists',
    category: 'User Management',
  },
  {
    id: 'users.create',
    name: 'Create Users',
    description: 'Create new user accounts',
    category: 'User Management',
  },
  {
    id: 'users.update',
    name: 'Update Users',
    description: 'Edit user profiles and settings',
    category: 'User Management',
  },
  {
    id: 'users.delete',
    name: 'Delete Users',
    description: 'Delete or deactivate user accounts',
    category: 'User Management',
  },
  {
    id: 'users.ban',
    name: 'Ban Users',
    description: 'Ban or suspend user accounts',
    category: 'User Management',
  },

  // Game Management
  {
    id: 'games.read',
    name: 'View Games',
    description: 'View game details and lists',
    category: 'Game Management',
  },
  {
    id: 'games.create',
    name: 'Create Games',
    description: 'Create new lottery games',
    category: 'Game Management',
  },
  {
    id: 'games.update',
    name: 'Update Games',
    description: 'Edit game settings and details',
    category: 'Game Management',
  },
  {
    id: 'games.delete',
    name: 'Delete Games',
    description: 'Delete or archive games',
    category: 'Game Management',
  },
  {
    id: 'games.publish',
    name: 'Publish Games',
    description: 'Publish games and make them active',
    category: 'Game Management',
  },
  {
    id: 'games.moderate',
    name: 'Moderate Games',
    description: 'Approve or reject vendor games',
    category: 'Game Management',
  },

  // Financial
  {
    id: 'payments.read',
    name: 'View Payments',
    description: 'View payment transactions',
    category: 'Financial',
  },
  {
    id: 'payments.refund',
    name: 'Process Refunds',
    description: 'Issue refunds and adjustments',
    category: 'Financial',
  },
  {
    id: 'reports.financial',
    name: 'Financial Reports',
    description: 'Access financial reports and analytics',
    category: 'Financial',
  },

  // Content Management
  {
    id: 'categories.manage',
    name: 'Manage Categories',
    description: 'Create and edit game categories',
    category: 'Content Management',
  },
  {
    id: 'winners.manage',
    name: 'Manage Winners',
    description: 'Manage winner announcements',
    category: 'Content Management',
  },
  {
    id: 'notifications.send',
    name: 'Send Notifications',
    description: 'Send system notifications',
    category: 'Content Management',
  },

  // System Administration
  {
    id: 'settings.read',
    name: 'View Settings',
    description: 'View system settings',
    category: 'System Administration',
  },
  {
    id: 'settings.update',
    name: 'Update Settings',
    description: 'Modify system configuration',
    category: 'System Administration',
  },
  {
    id: 'roles.manage',
    name: 'Manage Roles',
    description: 'Create and edit user roles',
    category: 'System Administration',
  },
  {
    id: 'analytics.read',
    name: 'View Analytics',
    description: 'Access system analytics and reports',
    category: 'System Administration',
  },
];

export const SYSTEM_ROLES = [
  {
    id: 'USER',
    name: 'USER',
    displayName: 'User',
    description: 'Standard user with basic permissions',
    permissions: ['games.read'],
    isSystem: true,
    isActive: true,
  },
  {
    id: 'VENDOR',
    name: 'VENDOR',
    displayName: 'Vendor',
    description: 'Vendor with game creation permissions',
    permissions: ['games.read', 'games.create', 'games.update'],
    isSystem: true,
    isActive: true,
  },
  {
    id: 'ADMIN',
    name: 'ADMIN',
    displayName: 'Administrator',
    description: 'Full administrative access',
    permissions: DEFAULT_PERMISSIONS.map(p => p.id),
    isSystem: true,
    isActive: true,
  },
];

export const DEFAULT_NAV_ITEMS: NavItem[] = [
  {
    title: 'Overview',
    href: '/admin',
    icon: BarChart3,
  },
  {
    title: 'Games',
    href: '/admin/games',
    icon: Gamepad2,
    children: [
      { title: 'All Games', href: '/admin/games', icon: Gamepad2 },
      { title: 'Create Game', href: '/admin/create-game', icon: Gamepad2 },
      { title: 'Categories', href: '/admin/categories', icon: Tag },
      { title: 'Winners', href: '/admin/winners', icon: Trophy },
    ],
  },
  {
    title: 'Users',
    href: '/admin/users',
    icon: Users,
    children: [
      { title: 'All Users', href: '/admin/users', icon: Users },
      { title: 'Vendors', href: '/admin/vendors', icon: ShoppingBag },
      { title: 'Admins', href: '/admin/admins', icon: Shield },
      { title: 'Roles', href: '/admin/roles', icon: Shield },
    ],
  },
  {
    title: 'Marketplace',
    href: '/admin/marketplace',
    icon: ShoppingBag,
    children: [
      { title: 'Overview', href: '/admin/marketplace', icon: TrendingUp },
      { title: 'Shops', href: '/admin/shops', icon: Building2 },
      { title: 'Products', href: '/admin/products', icon: Package },
    ],
  },
  {
    title: 'Vendor Applications',
    href: '/admin/vendor-applications',
    icon: Building2,
  },
  {
    title: 'Analytics',
    href: '/admin/analytics',
    icon: TrendingUp,
    children: [
      { title: 'Overview', href: '/admin/analytics', icon: TrendingUp },
      { title: 'Revenue', href: '/admin/analytics/revenue', icon: DollarSign },
      { title: 'User Behavior', href: '/admin/analytics/users', icon: Users },
    ],
  },
  {
    title: 'QR Scan Events',
    href: '/admin/scan-events',
    icon: QrCode,
  },
  {
    title: 'Reports',
    href: '/admin/reports',
    icon: FileText,
  },
  {
    title: 'Settings',
    href: '/admin/settings',
    icon: Settings,
    children: [
      { title: 'General', href: '/admin/settings', icon: Settings },
      { title: 'Notifications', href: '/admin/notifications', icon: Bell },
    ],
  },
];
