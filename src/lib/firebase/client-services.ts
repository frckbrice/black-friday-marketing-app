import {
  createUserWithEmailAndPassword,
  deleteUser,
  User as FirebaseUser,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updatePassword,
} from 'firebase/auth';
import { get, off, onValue, ref, set } from 'firebase/database';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type {
  GameCategory,
  LotteryGame,
  LotteryTicket,
  Payment,
  Product,
  Shop,
  User,
  UserRole,
  UserStatus,
  Winner,
} from '../../types';
import { ROLE_CONFIG } from '../constants';
import { auth, database, db } from './config';

// Default user preferences and settings
const DEFAULT_USER_PREFERENCES = {
  language: 'en',
  theme: 'system',
  notifications: true,
  emailUpdates: true,
  smsUpdates: false,
  timezone: 'UTC',
  currency: 'USD',
} as const;

const DEFAULT_NOTIFICATION_SETTINGS = {
  email: true,
  sms: false,
  push: true,
  inApp: true,
  marketing: false,
  gameUpdates: true,
  winnerAnnouncements: true,
} as const;

const DEFAULT_PRIVACY_SETTINGS = {
  profileVisibility: 'public',
  showEmail: false,
  showPhone: false,
  allowContact: true,
  dataSharing: true,
} as const;

const DEFAULT_SOCIAL_MEDIA = {
  facebook: undefined,
  twitter: undefined,
  instagram: undefined,
  linkedin: undefined,
  youtube: undefined,
} as const;

// Utility functions
const createTimestamp = () => serverTimestamp();
const createDateTimestamp = () => Date.now();

const createBaseUserData = (
  email: string,
  firstName: string,
  lastName: string,
  role: UserRole = 'USER',
  language?: string,
  currency?: string,
  phoneNumber?: string,
  additionalData: Partial<User> = {}
): Omit<User, 'id'> => ({
  email,
  firstName,
  lastName,
  ...(phoneNumber && { phoneNumber }),
  role,
  status: 'ACTIVE' as UserStatus,
  emailVerified: false,
  phoneVerified: false,
  createdAt: createDateTimestamp(),
  updatedAt: createDateTimestamp(),
  preferences: {
    ...DEFAULT_USER_PREFERENCES,
    language: language || DEFAULT_USER_PREFERENCES.language,
    currency: currency || DEFAULT_USER_PREFERENCES.currency,
  },
  notificationSettings: DEFAULT_NOTIFICATION_SETTINGS,
  privacySettings: DEFAULT_PRIVACY_SETTINGS,
  socialMedia: DEFAULT_SOCIAL_MEDIA,
  ...additionalData,
});

const createGoogleUserData = (user: FirebaseUser): Omit<User, 'id'> => ({
  email: user.email || '',
  firstName: user.displayName?.split(' ')[0] || 'User',
  lastName: user.displayName?.split(' ').slice(1).join(' ') || '',
  role: 'USER',
  status: 'ACTIVE' as UserStatus,
  emailVerified: user.emailVerified,
  phoneVerified: false,
  createdAt: createDateTimestamp(),
  updatedAt: createDateTimestamp(),
  preferences: DEFAULT_USER_PREFERENCES,
  notificationSettings: DEFAULT_NOTIFICATION_SETTINGS,
  privacySettings: DEFAULT_PRIVACY_SETTINGS,
  socialMedia: DEFAULT_SOCIAL_MEDIA,
});

const createBusinessProfile = (
  role: UserRole,
  firstName: string,
  lastName: string,
  email: string
) => {
  if (role !== 'VENDOR' && role !== 'ADMIN') return {};

  return {
    businessProfile: {
      companyName: '',
      businessType: 'individual' as const,
      taxId: '',
      address: {
        street: '',
        city: '',
        state: '',
        country: '',
        postalCode: '',
      },
      contactPerson: {
        name: `${firstName} ${lastName}`,
        email,
        phone: '',
      },
      paymentMethods: [],
      subscriptionStatus: 'active' as const,
      subscriptionPlan: ROLE_CONFIG[role].subscriptionTier as
        | 'free'
        | 'basic'
        | 'enterprise'
        | 'premium',
      maxGames: ROLE_CONFIG[role].maxGames,
      canCreateGames: ROLE_CONFIG[role].canCreateGames,
      canManageUsers: ROLE_CONFIG[role].canManageUsers,
      verificationStatus: 'pending' as const,
      documents: [],
    },
  };
};

const handleFirestoreError = (error: Error, operation: string) => {
  console.error(`Error in ${operation}:`, error);
  throw error instanceof Error ? error : new Error(String(error));
};

const createDocumentWithTimestamps = async <T>(
  collectionName: string,
  data: Omit<T, 'id'>,
  useServerTimestamp = true
): Promise<string> => {
  const timestamp = useServerTimestamp
    ? createTimestamp()
    : createDateTimestamp();
  const docRef = await addDoc(collection(db, collectionName), {
    ...data,
    createdAt: timestamp,
    updatedAt: timestamp,
  });
  return docRef.id;
};

const updateDocumentWithTimestamp = async <T>(
  collectionName: string,
  docId: string,
  data: Partial<T>,
  useServerTimestamp = true
): Promise<void> => {
  const timestamp = useServerTimestamp
    ? createTimestamp()
    : createDateTimestamp();
  await updateDoc(doc(db, collectionName, docId), {
    ...data,
    updatedAt: timestamp,
  });
};

const mapFirestoreDocs = <T>(querySnapshot: {
  docs: Array<{ id: string; data: () => any }>;
}): T[] => {
  return querySnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
  })) as T[];
};

// Authentication services
export const authService = {
  async register(
    email: string,
    password: string,
    firstName: string,
    lastName: string,
    role: UserRole = 'USER',
    language?: string,
    currency?: string,
    phoneNumber?: string
  ): Promise<any> {
    const userCredential = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );
    const user = userCredential.user;

    const userData = createBaseUserData(
      email,
      firstName,
      lastName,
      role,
      language,
      currency,
      phoneNumber,
      createBusinessProfile(role, firstName, lastName, email)
    );

    await setDoc(doc(db, 'users', user.uid), userData);
    return { ...userData, id: user.uid };
  },

  async login(email: string, password: string): Promise<FirebaseUser> {
    const userCredential = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );
    return userCredential.user;
  },

  async logout(): Promise<void> {
    await signOut(auth);
  },

  onAuthStateChange(callback: (user: FirebaseUser | null) => void) {
    return onAuthStateChanged(auth, callback);
  },

  async signInWithGoogle(): Promise<FirebaseUser> {
    const provider = new GoogleAuthProvider();
    provider.addScope('email');
    provider.addScope('profile');

    // Set custom parameters to improve compatibility
    provider.setCustomParameters({
      prompt: 'select_account',
      access_type: 'offline',
    });

    try {
      // Check if we're in a context that supports popups
      const supportsPopup =
        (typeof window !== 'undefined' &&
          window.location.protocol === 'https:') ||
        window.location.hostname === 'localhost';

      if (!supportsPopup) {
        // console.log(
        //   'Environment does not support popup, using redirect method'
        // );
        await signInWithRedirect(auth, provider);
        throw new Error('Redirecting to Google sign-in...');
      }

      // Try popup with timeout and better error handling
      const result = await Promise.race([
        signInWithPopup(auth, provider),
        new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error('Popup timeout')), 30000);
        }),
      ]);

      const user = result.user;

      // Check if user document exists in Firestore with better error handling
      try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));

        if (!userDoc.exists()) {
          const userData = createGoogleUserData(user);
          await setDoc(doc(db, 'users', user.uid), userData);
          // console.log('Created new user document for Google sign-in');
        }
      } catch (firestoreError) {
        console.warn(
          'Error handling user document, continuing with auth:',
          firestoreError
        );
        // Continue even if Firestore operations fail
      }

      return user;
    } catch (error: any) {
      console.error('Google sign-in error:', error);

      // Handle various popup-related errors
      if (
        error.code === 'auth/popup-blocked' ||
        error.code === 'auth/popup-closed-by-user' ||
        error.code === 'auth/cancelled-popup-request' ||
        error.message === 'Popup timeout' ||
        error.message?.includes('popup')
      ) {
        // console.log('Popup issue detected, falling back to redirect method');
        try {
          await signInWithRedirect(auth, provider);
          throw new Error('Redirecting to Google sign-in...');
        } catch (redirectError) {
          console.error('Redirect also failed:', redirectError);
          throw new Error(
            'Google sign-in is not available. Please try again or use email/password.'
          );
        }
      }

      // Handle network errors
      if (error.code === 'auth/network-request-failed') {
        throw new Error(
          'Network error. Please check your internet connection and try again.'
        );
      }

      // Handle other auth errors with user-friendly messages
      const userFriendlyMessage =
        getUserFriendlyAuthError(error.code) || error.message;
      throw new Error(userFriendlyMessage);
    }
  },

  async getRedirectResult(): Promise<FirebaseUser | null> {
    try {
      const result = await getRedirectResult(auth);
      if (result) {
        const user = result.user;

        // Check if user document exists in Firestore
        const userDoc = await getDoc(doc(db, 'users', user.uid));

        if (!userDoc.exists()) {
          const userData = createGoogleUserData(user);
          await setDoc(doc(db, 'users', user.uid), userData);
        }

        return user;
      }
      return null;
    } catch (error) {
      console.error('Error getting redirect result:', error);
      return null;
    }
  },

  async sendPasswordResetEmail(email: string): Promise<void> {
    return sendPasswordResetEmail(auth, email);
  },

  async updatePassword(newPassword: string): Promise<void> {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('No user is currently signed in');
    }
    return updatePassword(user, newPassword);
  },

  async deleteAccount(): Promise<void> {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('No user is currently signed in');
    }
    return deleteUser(user);
  },

  async sendPhoneVerificationCode(phoneNumber: string): Promise<void> {
    try {
      // Use server API for SMS sending via NOKASH SMS service
      const response = await fetch('/api/notifications/send-sms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phoneNumber,
          type: 'verification',
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send verification code');
      }

      const result = await response.json();
      if (!result.success) {
        throw new Error(result.error || 'Failed to send verification code');
      }
    } catch (error) {
      console.error('Error sending phone verification:', error);
      throw new Error('Failed to send verification code. Please try again.');
    }
  },

  async verifyPhoneCode(phoneNumber: string, code: string): Promise<void> {
    // Validate code format
    if (code.length !== 6 || !/^\d{6}$/.test(code)) {
      throw new Error('Please enter a valid 6-digit verification code');
    }

    try {
      // Use server API for code verification
      const response = await fetch('/api/auth/verify-phone', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phoneNumber,
          verificationCode: code,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to verify code');
      }

      const result = await response.json();
      if (!result.success) {
        throw new Error(result.error || 'Invalid verification code');
      }
    } catch (error) {
      console.error('Error verifying phone code:', error);
      throw new Error('Invalid verification code. Please try again.');
    }
  },
};

// Client-safe Firestore services (no server-side functionality)
export const firestoreService = {
  // User operations
  async getUser(userId: string): Promise<User | null> {
    const userDoc = await getDoc(doc(db, 'users', userId));
    if (userDoc.exists()) {
      return { id: userDoc.id, ...userDoc.data() } as User;
    }
    return null;
  },

  async updateUser(userId: string, data: Partial<User>): Promise<void> {
    await updateDocumentWithTimestamp('users', userId, data);
  },

  async updateUserFCMToken(userId: string, fcmToken: string): Promise<void> {
    await updateDoc(doc(db, 'users', userId), {
      fcmToken,
      updatedAt: createTimestamp(),
    });
  },

  async deleteUser(userId: string): Promise<void> {
    await deleteDoc(doc(db, 'users', userId));
  },

  async getUsers(): Promise<User[]> {
    const querySnapshot = await getDocs(
      query(collection(db, 'users'), orderBy('createdAt', 'desc'))
    );
    return mapFirestoreDocs<User>(querySnapshot);
  },

  async getUsersByRole(role: string): Promise<User[]> {
    const querySnapshot = await getDocs(
      query(
        collection(db, 'users'),
        where('role', '==', role),
        orderBy('createdAt', 'desc')
      )
    );
    return mapFirestoreDocs<User>(querySnapshot);
  },

  async createUser(userData: Omit<User, 'id'>): Promise<string> {
    return createDocumentWithTimestamps('users', userData);
  },

  // Category operations
  async getCategories(): Promise<GameCategory[]> {
    try {
      // console.log('Fetching categories from Firestore...');
      const querySnapshot = await getDocs(
        query(collection(db, 'categories'), orderBy('sortOrder', 'asc'))
      );
      // console.log('Categories query snapshot:', querySnapshot);
      // console.log('Categories docs count:', querySnapshot.docs.length);
      const categories = mapFirestoreDocs<GameCategory>(querySnapshot);
      // console.log('Mapped categories:', categories);
      // Get games count for each category
      const gamesSnapshot = await getDocs(collection(db, 'games'));
      const games = mapFirestoreDocs<any>(gamesSnapshot);

      // Add games count to each category
      const categoriesWithGamesCount = categories.map(category => ({
        ...category,
        gamesCount: games.filter(game => game.categoryId === category.id)
          .length,
      }));

      // // console.log('Final categories with games count:', categoriesWithGamesCount);
      // If no categories exist, create some default ones
      if (categoriesWithGamesCount.length === 0) {
        if (process.env.NODE_ENV === 'development') {
          // console.log('No categories found, creating default categories...');
        }
        const defaultCategories = [
          {
            name: 'Electronics',
            nameEn: 'Electronics',
            nameFr: 'Électronique',
            description: 'Electronic devices and gadgets',
            descriptionEn: 'Electronic devices and gadgets',
            descriptionFr: 'Appareils électroniques et gadgets',
            icon: '📱',
            color: '#3B82F6',
            isActive: true,
            sortOrder: 1,
            gamesCount: 0,
          },
          {
            name: 'Fashion',
            nameEn: 'Fashion',
            nameFr: 'Mode',
            description: 'Clothing and accessories',
            descriptionEn: 'Clothing and accessories',
            descriptionFr: 'Vêtements et accessoires',
            icon: '👗',
            color: '#EC4899',
            isActive: true,
            sortOrder: 2,
            gamesCount: 0,
          },
          {
            name: 'Home & Garden',
            nameEn: 'Home & Garden',
            nameFr: 'Maison et Jardin',
            description: 'Home improvement and garden supplies',
            descriptionEn: 'Home improvement and garden supplies',
            descriptionFr: 'Amélioration de la maison et fournitures de jardin',
            icon: '🏠',
            color: '#10B981',
            isActive: true,
            sortOrder: 3,
            gamesCount: 0,
          },
          {
            name: 'Sports',
            nameEn: 'Sports',
            nameFr: 'Sports',
            description: 'Sports equipment and fitness gear',
            descriptionEn: 'Sports equipment and fitness gear',
            descriptionFr: 'Équipement sportif et fitness',
            icon: '⚽',
            color: '#F59E0B',
            isActive: true,
            sortOrder: 4,
            gamesCount: 0,
          },
          {
            name: 'Books',
            nameEn: 'Books',
            nameFr: 'Livres',
            description: 'Books and educational materials',
            descriptionEn: 'Books and educational materials',
            descriptionFr: 'Livres et matériel éducatif',
            icon: '📚',
            color: '#8B5CF6',
            isActive: true,
            sortOrder: 5,
            gamesCount: 0,
          },
        ];

        // Create default categories in the database
        for (const category of defaultCategories) {
          try {
            // Remove gamesCount and add required timestamps
            const { gamesCount, ...categoryData } = category;
            await this.createCategory(categoryData);
            if (process.env.NODE_ENV === 'development') {
              // console.log(`Created default category: ${category.name}`);
            }
          } catch (createError) {
            console.error(
              `Failed to create category ${category.name}:`,
              createError
            );
          }
        }

        // Return the default categories with generated IDs
        return defaultCategories.map((cat, index) => ({
          ...cat,
          id: `default_cat_${index + 1}`,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        }));
      }

      return categoriesWithGamesCount;
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Error fetching categories:', error);
      }
      if (error instanceof Error) {
        if (process.env.NODE_ENV === 'development') {
          console.error('Error details:', {
            message: error.message,
            stack: error.stack,
          });
        }
      }
      // Return empty array instead of throwing to prevent breaking UI
      return [];
    }
  },

  async createCategory(
    category: Omit<GameCategory, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<string> {
    return createDocumentWithTimestamps(
      'categories',
      category as Omit<GameCategory, 'id'>
    );
  },

  async updateCategory(
    categoryId: string,
    data: Partial<GameCategory>
  ): Promise<void> {
    await updateDocumentWithTimestamp('categories', categoryId, data);
  },

  async deleteCategory(categoryId: string): Promise<void> {
    await deleteDoc(doc(db, 'categories', categoryId));
  },

  // Game operations
  async getGames(): Promise<LotteryGame[]> {
    const querySnapshot = await getDocs(
      query(
        collection(db, 'games'),
        where('status', 'in', ['ACTIVE', 'DRAFT']),
        orderBy('createdAt', 'desc')
      )
    );
    return mapFirestoreDocs<LotteryGame>(querySnapshot);
  },

  async getGame(gameId: string): Promise<LotteryGame | null> {
    const gameDoc = await getDoc(doc(db, 'games', gameId));
    if (gameDoc.exists()) {
      return { id: gameDoc.id, ...gameDoc.data() } as LotteryGame;
    }
    return null;
  },

  async createGame(game: Omit<LotteryGame, 'id'>): Promise<string> {
    return createDocumentWithTimestamps('games', game);
  },

  async updateGame(gameId: string, data: Partial<LotteryGame>): Promise<void> {
    await updateDocumentWithTimestamp('games', gameId, data);
  },

  async deleteGame(gameId: string): Promise<void> {
    await updateDoc(doc(db, 'games', gameId), {
      status: 'CANCELLED',
      updatedAt: createTimestamp(),
    });
  },

  // Ticket operations
  async getTickets(userId: string): Promise<LotteryTicket[]> {
    const querySnapshot = await getDocs(
      query(
        collection(db, 'tickets'),
        where('userId', '==', userId),
        orderBy('purchaseDate', 'desc')
      )
    );
    return mapFirestoreDocs<LotteryTicket>(querySnapshot);
  },

  async createTicket(ticket: Omit<LotteryTicket, 'id'>): Promise<string> {
    // First create the document to get Firebase auto-generated ID
    const docRef = doc(collection(db, 'tickets'));
    const firebaseId = docRef.id;

    // Import ticket utilities dynamically to avoid circular dependencies
    const { generateAllTicketNumbers } = await import(
      '@/lib/utils/ticket-utils'
    );
    const ticketNumbers = generateAllTicketNumbers(firebaseId);

    // Create the ticket with readable numbers using the actual Firebase ID
    const ticketWithNumbers = {
      ...ticket,
      ticketNumber: ticketNumbers.ticketNumber,
      alternativeNumbers: ticketNumbers.alternativeNumbers,
    };

    // Now save the document with the generated ID
    await setDoc(docRef, {
      ...ticketWithNumbers,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return firebaseId;
  },

  async updateTicket(
    ticketId: string,
    data: Partial<LotteryTicket>
  ): Promise<void> {
    await updateDocumentWithTimestamp('tickets', ticketId, data);
  },

  // Payment operations
  async getPayments(userId: string): Promise<Payment[]> {
    const querySnapshot = await getDocs(
      query(
        collection(db, 'payments'),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      )
    );
    return mapFirestoreDocs<Payment>(querySnapshot);
  },

  async createPayment(payment: Omit<Payment, 'id'>): Promise<string> {
    return createDocumentWithTimestamps('payments', payment);
  },

  async updatePayment(
    paymentId: string,
    data: Partial<Payment>
  ): Promise<void> {
    await updateDocumentWithTimestamp('payments', paymentId, data);
  },

  // Winner operations
  async getWinners(gameId?: string): Promise<Winner[]> {
    let q = query(collection(db, 'winners'), orderBy('createdAt', 'desc'));

    if (gameId) {
      q = query(q, where('gameId', '==', gameId));
    }

    const querySnapshot = await getDocs(q);
    return mapFirestoreDocs<Winner>(querySnapshot);
  },

  async createWinner(winner: Omit<Winner, 'id'>): Promise<string> {
    return createDocumentWithTimestamps('winners', winner);
  },

  async updateWinner(winnerId: string, data: Partial<Winner>): Promise<void> {
    await updateDocumentWithTimestamp('winners', winnerId, data);
  },

  // Notification management
  async createNotification(notification: Record<string, any>): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, 'notifications'), {
        ...notification,
        createdAt: createTimestamp(),
        read: false,
      });
      return docRef.id;
    } catch (error) {
      handleFirestoreError(error as Error, 'creating notification');
      throw error; // Re-throw after handling
    }
  },

  async getNotifications(): Promise<any[]> {
    try {
      const querySnapshot = await getDocs(
        query(collection(db, 'notifications'), orderBy('createdAt', 'desc'))
      );
      return mapFirestoreDocs<any>(querySnapshot);
    } catch (error) {
      console.error('Error fetching notifications:', error);
      return [];
    }
  },

  async getUserNotifications(
    userId: string,
    limitCount: number = 50
  ): Promise<any[]> {
    try {
      const querySnapshot = await getDocs(
        query(
          collection(db, 'notifications'),
          where('userId', '==', userId),
          orderBy('createdAt', 'desc'),
          limit(limitCount)
        )
      );
      return mapFirestoreDocs<any>(querySnapshot);
    } catch (error) {
      console.error('Error fetching user notifications:', error);
      return [];
    }
  },

  async getUnreadNotificationsCount(userId: string): Promise<number> {
    try {
      const querySnapshot = await getDocs(
        query(
          collection(db, 'notifications'),
          where('userId', '==', userId),
          where('read', '==', false)
        )
      );
      return querySnapshot.size;
    } catch (error) {
      console.error('Error fetching unread notifications count:', error);
      return 0;
    }
  },

  async updateNotification(
    id: string,
    updates: Record<string, any>
  ): Promise<void> {
    try {
      await updateDoc(doc(db, 'notifications', id), {
        ...updates,
        updatedAt: createTimestamp(),
      });
    } catch (error) {
      console.error('Error updating notification:', error);
      throw error;
    }
  },

  async deleteNotification(id: string): Promise<void> {
    try {
      await deleteDoc(doc(db, 'notifications', id));
    } catch (error) {
      console.error('Error deleting notification:', error);
      throw error;
    }
  },

  // Admin statistics methods
  async getAllTickets(): Promise<LotteryTicket[]> {
    try {
      const querySnapshot = await getDocs(collection(db, 'tickets'));
      return mapFirestoreDocs<LotteryTicket>(querySnapshot);
    } catch (error) {
      console.warn('Error fetching all tickets:', error);
      return [];
    }
  },

  async getAllPayments(): Promise<Payment[]> {
    try {
      const querySnapshot = await getDocs(collection(db, 'payments'));
      return mapFirestoreDocs<Payment>(querySnapshot);
    } catch (error) {
      console.warn('Error fetching all payments:', error);
      return [];
    }
  },

  // App Settings management
  async getAppSettings(): Promise<any> {
    try {
      const settingsDoc = await getDoc(doc(db, 'settings', 'app'));
      if (settingsDoc.exists()) {
        return settingsDoc.data();
      } else {
        // Return default settings if none exist
        const defaultSettings = {
          general: {
            siteName: 'Lottery App',
            siteDescription: 'Win big with our exciting lottery games',
            contactEmail: 'admin@lotteryapp.com',
            supportPhone: '+1234567890',
            maintenanceMode: false,
            allowRegistration: true,
            emailVerificationRequired: true,
          },
          game: {
            defaultTicketPrice: 5,
            maxTicketsPerUser: 100,
            drawTimeHour: 20,
            drawTimeMinute: 0,
            maxGameDuration: 30,
            minGameDuration: 1,
            autoDrawEnabled: true,
          },
          payment: {
            enabledMethods: ['nokash', 'card'],
            minimumDeposit: 10,
            maximumDeposit: 1000,
            transactionFee: 0.05,
            baseCurrency: 'USD',
            enableCurrencyExchange: true,
          },
          notification: {
            emailNotifications: true,
            pushNotifications: true,
            smsNotifications: false,
            marketingEmails: false,
            winnerNotifications: true,
            gameReminders: true,
          },
          security: {
            maxLoginAttempts: 5,
            accountLockoutDuration: 300,
            passwordMinLength: 8,
            requireUppercase: true,
            requireNumbers: true,
            requireSpecialChars: false,
            sessionTimeout: 1800,
            twoFactorAuth: false,
          },
          appearance: {
            primaryColor: '#FF5722',
            secondaryColor: '#FF9800',
            darkMode: true,
            customCss: '',
            logoUrl: '',
            faviconUrl: '',
          },
          analytics: {
            googleAnalyticsId: '',
            enableAnalytics: true,
            trackUserBehavior: true,
            enableHeatmaps: false,
            dataRetentionDays: 365,
          },
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        // Save default settings to database
        await setDoc(doc(db, 'settings', 'app'), defaultSettings);
        return defaultSettings;
      }
    } catch (error) {
      console.error('Error fetching app settings:', error);
      throw error;
    }
  },

  async updateAppSettings(settings: Record<string, any>): Promise<void> {
    try {
      await setDoc(
        doc(db, 'settings', 'app'),
        {
          ...settings,
          updatedAt: Date.now(),
        },
        { merge: true }
      );
    } catch (error) {
      console.error('Error updating app settings:', error);
      throw error;
    }
  },

  // Marketplace operations
  async getShops(params?: { limit?: number; status?: string }): Promise<any[]> {
    try {
      let q = query(collection(db, 'shops'), orderBy('createdAt', 'desc'));

      if (params?.status) {
        q = query(q, where('status', '==', params.status));
      }

      if (params?.limit) {
        q = query(q, limit(params.limit));
      }

      const querySnapshot = await getDocs(q);
      return mapFirestoreDocs(querySnapshot);
    } catch (error) {
      console.error('Error fetching shops:', error);
      return [];
    }
  },

  async getShop(shopId: string): Promise<any | null> {
    try {
      const docRef = doc(db, 'shops', shopId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() };
      }
      return null;
    } catch (error) {
      console.error('Error fetching shop:', error);
      return null;
    }
  },

  async createShop(shopData: Record<string, unknown>): Promise<string> {
    return createDocumentWithTimestamps('shops', shopData);
  },

  async updateShop(
    shopId: string,
    data: Record<string, unknown>
  ): Promise<void> {
    await updateDocumentWithTimestamp('shops', shopId, data);
  },

  async deleteShop(shopId: string): Promise<void> {
    await deleteDoc(doc(db, 'shops', shopId));
  },

  // Get top shops for games page
  async getTopShops(limitCount: number = 6): Promise<Shop[]> {
    try {
      const querySnapshot = await getDocs(
        query(
          collection(db, 'shops'),
          where('status', '==', 'active'),
          orderBy('rating', 'desc'),
          orderBy('followersCount', 'desc'),
          limit(limitCount)
        )
      );
      return mapFirestoreDocs<Shop>(querySnapshot);
    } catch (error) {
      console.error('Error fetching top shops:', error);
      // Fallback to regular shops if orderBy fails
      const querySnapshot = await getDocs(
        query(
          collection(db, 'shops'),
          where('status', '==', 'active'),
          limit(limitCount)
        )
      );
      return mapFirestoreDocs<Shop>(querySnapshot);
    }
  },

  // Get featured products for games page
  async getFeaturedProducts(limitCount: number = 8): Promise<Product[]> {
    try {
      const querySnapshot = await getDocs(
        query(
          collection(db, 'products'),
          where('isFeatured', '==', true),
          where('isAvailable', '==', true),
          orderBy('createdAt', 'desc'),
          limit(limitCount)
        )
      );
      const featured = mapFirestoreDocs<Product>(querySnapshot);

      // If not enough featured products, add some regular products
      if (featured.length < limitCount) {
        const regularQuery = await getDocs(
          query(
            collection(db, 'products'),
            where('isAvailable', '==', true),
            orderBy('createdAt', 'desc'),
            limit(limitCount)
          )
        );
        const regular = mapFirestoreDocs<Product>(regularQuery);

        // Combine and remove duplicates
        const combined = [...featured];
        regular.forEach((product: Product) => {
          if (!combined.find((p: Product) => p.id === product.id)) {
            combined.push(product);
          }
        });

        return combined.slice(0, limitCount);
      }

      return featured;
    } catch (error) {
      console.error('Error fetching featured products:', error);
      // Fallback to regular products
      const querySnapshot = await getDocs(
        query(
          collection(db, 'products'),
          where('isAvailable', '==', true),
          limit(limitCount)
        )
      );
      return mapFirestoreDocs<Product>(querySnapshot);
    }
  },

  // Get recommended products (simple version for now)
  async getRecommendedProducts(
    userId?: string,
    limitCount: number = 6
  ): Promise<Product[]> {
    try {
      // For now, return trending or new products
      const querySnapshot = await getDocs(
        query(
          collection(db, 'products'),
          where('isAvailable', '==', true),
          orderBy('viewCount', 'desc'),
          limit(limitCount)
        )
      );
      const trending = mapFirestoreDocs<Product>(querySnapshot);

      if (trending.length < limitCount) {
        // Add new products if not enough trending
        const newQuery = await getDocs(
          query(
            collection(db, 'products'),
            where('isAvailable', '==', true),
            orderBy('createdAt', 'desc'),
            limit(limitCount)
          )
        );
        const newProducts = mapFirestoreDocs<Product>(newQuery);

        const combined = [...trending];
        newProducts.forEach((product: Product) => {
          if (!combined.find((p: Product) => p.id === product.id)) {
            combined.push(product);
          }
        });

        return combined.slice(0, limitCount);
      }

      return trending;
    } catch (error) {
      console.error('Error fetching recommended products:', error);
      // Fallback to regular products
      const querySnapshot = await getDocs(
        query(
          collection(db, 'products'),
          where('isAvailable', '==', true),
          limit(limitCount)
        )
      );
      return mapFirestoreDocs<Product>(querySnapshot);
    }
  },

  async getProducts(params?: {
    limit?: number;
    shopId?: string;
    categoryId?: string;
  }): Promise<any[]> {
    try {
      let q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));

      if (params?.shopId) {
        q = query(q, where('shopId', '==', params.shopId));
      }

      if (params?.categoryId) {
        q = query(q, where('categoryId', '==', params.categoryId));
      }

      if (params?.limit) {
        q = query(q, limit(params.limit));
      }

      const querySnapshot = await getDocs(q);
      return mapFirestoreDocs(querySnapshot);
    } catch (error) {
      console.error('Error fetching products:', error);
      return [];
    }
  },

  async getOrders(params?: {
    limit?: number;
    userId?: string;
    shopId?: string;
  }): Promise<any[]> {
    try {
      let q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));

      if (params?.userId) {
        q = query(q, where('userId', '==', params.userId));
      }

      if (params?.shopId) {
        q = query(q, where('shopId', '==', params.shopId));
      }

      if (params?.limit) {
        q = query(q, limit(params.limit));
      }

      const querySnapshot = await getDocs(q);
      return mapFirestoreDocs(querySnapshot);
    } catch (error) {
      console.error('Error fetching orders:', error);
      return [];
    }
  },

  async createOrder(orderData: any): Promise<string> {
    return createDocumentWithTimestamps('orders', orderData);
  },

  async updateOrder(orderId: string, data: any): Promise<void> {
    await updateDocumentWithTimestamp('orders', orderId, data);
  },

  // Vendor application methods (client-safe versions)
  async submitVendorApplication(application: any): Promise<string> {
    try {
      const applicationData = {
        ...application,
        submittedAt: createDateTimestamp(),
        status: 'PENDING' as const,
      };

      const docRef = await addDoc(
        collection(db, 'vendorApplications'),
        applicationData
      );
      return docRef.id;
    } catch (error) {
      handleFirestoreError(error as Error, 'submitting vendor application');
      throw error;
    }
  },

  async getVendorApplication(userId: string): Promise<any | null> {
    try {
      const q = query(
        collection(db, 'vendorApplications'),
        where('userId', '==', userId),
        orderBy('submittedAt', 'desc'),
        limit(1)
      );

      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        return querySnapshot.docs[0].data();
      }
      return null;
    } catch (error) {
      console.error('Error getting vendor application:', error);
      return null;
    }
  },

  async getVendorApplicationById(applicationId: string): Promise<any | null> {
    try {
      const docRef = doc(db, 'vendorApplications', applicationId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() };
      }
      return null;
    } catch (error) {
      console.error('Error getting vendor application by ID:', error);
      return null;
    }
  },

  async getAllVendorApplications(): Promise<any[]> {
    try {
      const q = query(
        collection(db, 'vendorApplications'),
        orderBy('submittedAt', 'desc')
      );

      const querySnapshot = await getDocs(q);
      return mapFirestoreDocs(querySnapshot);
    } catch (error) {
      console.error('Error getting all vendor applications:', error);
      return [];
    }
  },

  async approveVendorApplication(
    applicationId: string,
    adminId: string
  ): Promise<void> {
    try {
      await updateDoc(doc(db, 'vendorApplications', applicationId), {
        status: 'APPROVED',
        reviewedAt: createDateTimestamp(),
        reviewedBy: adminId,
      });

      const applicationDoc = await getDoc(
        doc(db, 'vendorApplications', applicationId)
      );
      if (applicationDoc.exists()) {
        const applicationData = applicationDoc.data();

        await updateDoc(doc(db, 'users', applicationData.userId), {
          role: 'VENDOR',
          updatedAt: createTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error as Error, 'approving vendor application');
      throw error;
    }
  },

  async rejectVendorApplication(
    applicationId: string,
    adminId: string,
    rejectionReason: string
  ): Promise<void> {
    try {
      await updateDoc(doc(db, 'vendorApplications', applicationId), {
        status: 'REJECTED',
        reviewedAt: createDateTimestamp(),
        reviewedBy: adminId,
        rejectionReason,
      });
    } catch (error) {
      handleFirestoreError(error as Error, 'rejecting vendor application');
      throw error;
    }
  },

  async updateVendorApplication(
    applicationId: string,
    data: any
  ): Promise<void> {
    try {
      await updateDocumentWithTimestamp(
        'vendorApplications',
        applicationId,
        data
      );
    } catch (error) {
      handleFirestoreError(error as Error, 'updating vendor application');
      throw error;
    }
  },

  async deleteVendorApplication(applicationId: string): Promise<void> {
    try {
      await deleteDoc(doc(db, 'vendorApplications', applicationId));
    } catch (error) {
      handleFirestoreError(error as Error, 'deleting vendor application');
      throw error;
    }
  },

  // Product service

  async getProduct(productId: string): Promise<any | null> {
    try {
      const docRef = doc(db, 'products', productId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return {
          id: docSnap.id,
          ...docSnap.data(),
        };
      }
      return null;
    } catch (error) {
      handleFirestoreError(error as Error, 'getting product');
      throw error; // Re-throw after handling
    }
  },

  async createProduct(data: Record<string, unknown>): Promise<string> {
    try {
      return createDocumentWithTimestamps('products', data, false);
    } catch (error) {
      handleFirestoreError(error as Error, 'creating product');
      throw error; // Re-throw after handling
    }
  },

  async updateProduct(
    productId: string,
    data: Record<string, unknown>
  ): Promise<void> {
    try {
      await updateDocumentWithTimestamp('products', productId, data, false);
    } catch (error) {
      handleFirestoreError(error as Error, 'updating product');
      throw error; // Re-throw after handling
    }
  },

  async deleteProduct(productId: string): Promise<void> {
    try {
      await deleteDoc(doc(db, 'products', productId));
    } catch (error) {
      handleFirestoreError(error as Error, 'deleting product');
      throw error; // Re-throw after handling
    }
  },
};

// Product service
export const productService = {
  async createProduct(data: Record<string, unknown>): Promise<string> {
    try {
      return createDocumentWithTimestamps('products', data, false);
    } catch (error) {
      handleFirestoreError(error as Error, 'creating product');
      throw error;
    }
  },

  async updateProduct(
    productId: string,
    data: Record<string, unknown>
  ): Promise<void> {
    try {
      await updateDocumentWithTimestamp('products', productId, data, false);
    } catch (error) {
      handleFirestoreError(error as Error, 'updating product');
      throw error;
    }
  },

  async deleteProduct(productId: string): Promise<void> {
    try {
      await deleteDoc(doc(db, 'products', productId));
    } catch (error) {
      handleFirestoreError(error as Error, 'deleting product');
      throw error;
    }
  },

  async getProduct(productId: string): Promise<any | null> {
    try {
      const docRef = doc(db, 'products', productId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return {
          id: docSnap.id,
          ...docSnap.data(),
        };
      }
      return null;
    } catch (error) {
      handleFirestoreError(error as Error, 'getting product');
      throw error;
    }
  },
};

// Realtime Database services
export const realtimeService = {
  // Game counter operations
  async getGameCounter(gameId: string) {
    if (!database) {
      console.warn('Realtime Database not available');
      return null;
    }
    const counterRef = ref(database, `gameCounters/${gameId}`);
    const snapshot = await get(counterRef);
    return snapshot.val();
  },

  async updateGameCounter(gameId: string, data: Record<string, unknown>) {
    if (!database) {
      console.warn('Realtime Database not available');
      return;
    }
    const counterRef = ref(database, `gameCounters/${gameId}`);
    await set(counterRef, {
      ...data,
      lastUpdate: createDateTimestamp(),
    });
  },

  onGameCounterChange(
    gameId: string,
    callback: (data: Record<string, unknown> | null) => void
  ) {
    if (!database) {
      console.warn('Realtime Database not available');
      return;
    }
    const counterRef = ref(database, `gameCounters/${gameId}`);
    onValue(counterRef, snapshot => {
      callback(snapshot.val());
    });
  },

  offGameCounterChange(gameId: string) {
    if (!database) {
      console.warn('Realtime Database not available');
      return;
    }
    const counterRef = ref(database, `gameCounters/${gameId}`);
    off(counterRef);
  },

  // User presence operations
  async setUserPresence(userId: string, status: 'online' | 'offline') {
    if (!database) {
      console.warn('Realtime Database not available');
      return;
    }
    const presenceRef = ref(database, `presence/${userId}`);
    await set(presenceRef, {
      status,
      lastSeen: createDateTimestamp(),
    });
  },

  onUserPresenceChange(userId: string, callback: (data: any) => void) {
    if (!database) {
      console.warn('Realtime Database not available');
      return;
    }
    const presenceRef = ref(database, `presence/${userId}`);
    onValue(presenceRef, snapshot => {
      callback(snapshot.val());
    });
  },

  offUserPresenceChange(userId: string) {
    if (!database) {
      console.warn('Realtime Database not available');
      return;
    }
    const presenceRef = ref(database, `presence/${userId}`);
    off(presenceRef);
  },

  // Newsletter subscription methods
  async addNewsletterSubscription(subscriptionData: {
    email: string;
    subscribedAt: string;
    isActive: boolean;
    source: string;
    preferences: {
      jackpotUpdates: boolean;
      exclusiveOffers: boolean;
      gameNotifications: boolean;
    };
  }) {
    try {
      const docRef = await addDoc(collection(db, 'newsletter_subscriptions'), {
        ...subscriptionData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return docRef.id;
    } catch (error) {
      console.error('Error adding newsletter subscription:', error);
      throw error;
    }
  },

  async getNewsletterSubscription(email: string) {
    try {
      const q = query(
        collection(db, 'newsletter_subscriptions'),
        where('email', '==', email),
        where('isActive', '==', true)
      );
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        return null;
      }

      const doc = querySnapshot.docs[0];
      return {
        id: doc.id,
        ...doc.data(),
      };
    } catch (error) {
      console.error('Error getting newsletter subscription:', error);
      throw error;
    }
  },

  async updateNewsletterSubscription(email: string, updates: any) {
    try {
      const subscription = await this.getNewsletterSubscription(email);
      if (!subscription) {
        throw new Error('Subscription not found');
      }

      await updateDoc(doc(db, 'newsletter_subscriptions', subscription.id), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error('Error updating newsletter subscription:', error);
      throw error;
    }
  },

  async unsubscribeFromNewsletter(email: string) {
    try {
      await this.updateNewsletterSubscription(email, { isActive: false });
    } catch (error) {
      console.error('Error unsubscribing from newsletter:', error);
      throw error;
    }
  },
};

/**
 * Convert Firebase Auth error codes to user-friendly messages
 */
function getUserFriendlyAuthError(errorCode: string): string | null {
  const errorMessages: Record<string, string> = {
    'auth/cancelled-popup-request': 'Sign-in was cancelled. Please try again.',
    'auth/popup-blocked':
      'Popup was blocked by your browser. Please allow popups or try email/password.',
    'auth/popup-closed-by-user': 'Sign-in popup was closed. Please try again.',
    'auth/network-request-failed':
      'Network error. Please check your internet connection.',
    'auth/too-many-requests':
      'Too many failed attempts. Please try again later.',
    'auth/user-disabled': 'This account has been disabled.',
    'auth/user-not-found': 'No account found with this email.',
    'auth/wrong-password': 'Incorrect password.',
    'auth/email-already-in-use': 'An account with this email already exists.',
    'auth/weak-password':
      'Password is too weak. Please use at least 6 characters.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/operation-not-allowed': 'This sign-in method is not enabled.',
  };

  return errorMessages[errorCode] || null;
}
