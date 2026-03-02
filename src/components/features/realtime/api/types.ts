import { Timestamp } from '@/types';
import { AlertCircle, Bell, Star, Trophy } from 'lucide-react';

// Live Notification Types
export interface LiveNotification {
  id: string;
  userId: string;
  type: 'game_update' | 'new_message' | 'winner_announcement' | 'system_alert';
  title: string;
  message: string;
  data?: unknown;
  timestamp: number;
  priority: 'low' | 'medium' | 'high';
  read: boolean;
}

// Notification Icons Mapping
export const NOTIFICATION_ICONS = {
  game_update: Star,
  new_message: Bell,
  winner_announcement: Trophy,
  system_alert: AlertCircle,
} as const;

// Priority Colors Mapping
export const PRIORITY_COLORS = {
  low: 'text-blue-600 bg-blue-100 dark:bg-blue-900/20',
  medium: 'text-orange-600 bg-orange-100 dark:bg-orange-900/20',
  high: 'text-red-600 bg-red-100 dark:bg-red-900/20',
} as const;

// Realtime Connection Types
export interface RealtimeConnection {
  id: string;
  userId: string;
  status: 'connected' | 'disconnected' | 'connecting' | 'error';
  lastSeen: Timestamp;
  deviceInfo: {
    userAgent: string;
    platform: string;
    appVersion: string;
  };
}

// Realtime Event Types
export interface RealtimeEvent {
  id: string;
  type: string;
  data: unknown;
  timestamp: Timestamp;
  source: 'server' | 'client';
  targetUsers?: string[];
}

// Notification Settings
export interface NotificationSettings {
  userId: string;
  gameUpdates: boolean;
  messages: boolean;
  winnerAnnouncements: boolean;
  systemAlerts: boolean;
  emailNotifications: boolean;
  pushNotifications: boolean;
  inAppNotifications: boolean;
  quietHours: {
    enabled: boolean;
    startTime: string; // HH:mm format
    endTime: string; // HH:mm format
  };
}

// Winner Announcement Types
export interface WinnerAnnouncement {
  id: string;
  gameId: string;
  winnerId: string;
  prize: string;
  prizeValue: number;
  timestamp: number;
}

// System Status Types
export interface SystemStatus {
  online: boolean;
  maintenanceMode: boolean;
  version: string;
  lastUpdate: number;
}

// User Presence Types
export interface UserPresence {
  userId: string;
  status: 'online' | 'offline';
  lastSeen: number;
  device?: string;
}

// Game Counter Types
export interface GameCounter {
  gameId: string;
  participants: number;
  maxParticipants: number;
  status: 'active' | 'inactive' | 'completed';
  winners: string[];
  prizesClaimed: number;
  totalPrizeValue: number;
  lastUpdate: number;
}

// Realtime Service Response
export interface RealtimeServiceResponse {
  success: boolean;
  data?: unknown;
  error?: string;
  message?: string;
}
