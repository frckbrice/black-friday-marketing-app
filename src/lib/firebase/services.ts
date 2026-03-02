import { logger } from '@/lib/utils/logger';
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
  DocumentSnapshot,
  endBefore,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type {
  GameCategory,
  LotteryGame,
  LotteryTicket,
  Payment,
  User,
  UserRole,
  UserStatus,
  VendorApplication,
  Winner,
} from '../../types';
import { ROLE_CONFIG } from '../constants';
import { auth, database, db, isOfflineError } from './config';

// Default user preferences and settings
const DEFAULT_USER_PREFERENCES = {
  language: 'en',
  theme: 'system',
  notifications: true,
  emailUpdates: true,
  smsUpdates: false,
  timezone: 'UTC',
  currency: 'XAF',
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

const handleFirestoreError = (error: unknown, operation: string) => {
  logger.error(`Error in ${operation}:`, error);

  // Check if it's an offline error and handle gracefully
  if (isOfflineError(error as Error | { code?: string; message?: string })) {
    logger.database(`⚠️ Offline error in ${operation}, using cached data`);
    // Don't throw for offline errors, let the calling code handle it
    return;
  }

  throw error;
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

const softDeleteDocument = async (
  collectionName: string,
  docId: string,
  statusField: string,
  statusValue: string
): Promise<void> => {
  await updateDocumentWithTimestamp(collectionName, docId, {
    [statusField]: statusValue,
  } as any);
};

const mapFirestoreDocs = <T>(querySnapshot: any): T[] => {
  return querySnapshot.docs.map((doc: any) => ({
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

    try {
      // Try popup first
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      // Check if user document exists in Firestore
      const userDoc = await getDoc(doc(db, 'users', user.uid));

      if (!userDoc.exists()) {
        const userData = createGoogleUserData(user);
        await setDoc(doc(db, 'users', user.uid), userData);
      }

      return user;
    } catch (error: any) {
      // If popup is blocked, fall back to redirect
      if (
        (error as any).code === 'auth/popup-blocked' ||
        (error as any).code === 'auth/popup-closed-by-user'
      ) {
        // logger.log('Popup blocked, falling back to redirect method');
        await signInWithRedirect(auth, provider);
        // Note: User will be redirected away from the page
        // The result will be handled when they return
        throw new Error('Redirecting to Google sign-in...');
      }
      throw error;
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
      logger.error('Error getting redirect result:', error);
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

  async sendPhoneVerificationCode(phoneNumber: string): Promise<string> {
    try {
      // Use Firebase phone authentication
      const formattedPhone = phoneNumber.startsWith('+')
        ? phoneNumber
        : `+237${phoneNumber}`;

      // Send SMS via API endpoint
      const response = await fetch('/api/notifications/send-sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phoneNumber: formattedPhone,
          message:
            'Your verification code is: ${code}. This code expires in 5 minutes.',
          type: 'verification',
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send verification code');
      }

      const result = await response.json();
      return result.verificationId || 'mock-verification-id';
    } catch (error) {
      logger.error('Error sending phone verification:', error);
      // Fallback to simulation for development
      logger.log(`Sending verification code to ${phoneNumber}`);
      await new Promise(resolve => setTimeout(resolve, 1000));
      return 'mock-verification-id';
    }
  },

  async verifyPhoneCode(phoneNumber: string, code: string): Promise<boolean> {
    try {
      // In production, verify with Firebase or external service
      // For now, simulate verification (accept any 6-digit code)
      if (code.length === 6 && /^\d+$/.test(code)) {
        return true;
      }
      return false;
    } catch (error) {
      logger.error('Error verifying phone code:', error);
      return false;
    }
  },
};

// Firestore services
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
      const querySnapshot = await getDocs(
        query(collection(db, 'categories'), orderBy('sortOrder', 'asc'))
      );
      const categories = mapFirestoreDocs<GameCategory>(querySnapshot);

      // Get games count for each category
      const gamesSnapshot = await getDocs(collection(db, 'games'));
      const games = mapFirestoreDocs<any>(gamesSnapshot);

      // Add games count to each category
      const categoriesWithGamesCount = categories.map(category => ({
        ...category,
        gamesCount: games.filter(game => game.categoryId === category.id)
          .length,
      }));

      return categoriesWithGamesCount;
    } catch (error) {
      handleFirestoreError(error, 'fetching categories');
      // Return empty array for offline errors to prevent breaking UI
      if (
        isOfflineError(error as Error | { code?: string; message?: string })
      ) {
        return [];
      }
      throw error;
    }
  },

  async createCategory(category: Omit<GameCategory, 'id'>): Promise<string> {
    return createDocumentWithTimestamps('categories', category);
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
    try {
      const querySnapshot = await getDocs(
        query(
          collection(db, 'games'),
          where('status', 'in', ['ACTIVE', 'DRAFT']),
          orderBy('createdAt', 'desc')
        )
      );
      return mapFirestoreDocs<LotteryGame>(querySnapshot);
    } catch (error) {
      handleFirestoreError(error, 'fetching games');
      // Return empty array for offline errors to prevent breaking UI
      if (
        isOfflineError(error as Error | { code?: string; message?: string })
      ) {
        return [];
      }
      throw error;
    }
  },

  async getGame(gameId: string): Promise<LotteryGame | null> {
    try {
      const gameDoc = await getDoc(doc(db, 'games', gameId));
      if (gameDoc.exists()) {
        return { id: gameDoc.id, ...gameDoc.data() } as LotteryGame;
      }
      return null;
    } catch (error) {
      handleFirestoreError(error, 'fetching game');
      // Return null for offline errors to prevent breaking UI
      if (
        isOfflineError(error as Error | { code?: string; message?: string })
      ) {
        return null;
      }
      throw error;
    }
  },

  async createGame(game: Omit<LotteryGame, 'id'>): Promise<string> {
    const gameId = await createDocumentWithTimestamps('games', game);

    // Initialize real-time counter for the new game
    try {
      await realtimeService.initializeGameCounter(
        gameId,
        game.maxParticipants || 1000
      );
    } catch (error) {
      logger.error('Failed to initialize game counter:', {
        gameId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      // Don't fail game creation if counter initialization fails
    }

    return gameId;
  },

  async updateGame(gameId: string, data: Partial<LotteryGame>): Promise<void> {
    await updateDocumentWithTimestamp('games', gameId, data);
  },

  async deleteGame(gameId: string): Promise<void> {
    await softDeleteDocument('games', gameId, 'status', 'CANCELLED');
  },

  async getGamesByVendor(vendorId: string): Promise<LotteryGame[]> {
    const querySnapshot = await getDocs(
      query(
        collection(db, 'games'),
        where('createdBy', '==', vendorId),
        orderBy('createdAt', 'desc')
      )
    );
    return mapFirestoreDocs<LotteryGame>(querySnapshot);
  },

  // Ticket operations
  async getTickets(userId: string): Promise<LotteryTicket[]> {
    try {
      const querySnapshot = await getDocs(
        query(
          collection(db, 'tickets'),
          where('userId', '==', userId),
          orderBy('purchaseDate', 'desc')
        )
      );
      return mapFirestoreDocs<LotteryTicket>(querySnapshot);
    } catch (error) {
      handleFirestoreError(error, 'fetching tickets');
      // Return empty array for offline errors to prevent breaking UI
      if (
        isOfflineError(error as Error | { code?: string; message?: string })
      ) {
        return [];
      }
      throw error;
    }
  },

  async createTicket(ticket: Omit<LotteryTicket, 'id'>): Promise<string> {
    return createDocumentWithTimestamps('tickets', ticket);
  },

  async createTickets(tickets: Omit<LotteryTicket, 'id'>[]): Promise<void> {
    const batch = writeBatch(db);

    tickets.forEach(ticket => {
      const ticketRef = doc(collection(db, 'tickets'));
      batch.set(ticketRef, {
        ...ticket,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
  },

  async updateGameParticipants(
    gameId: string,
    increment: number
  ): Promise<void> {
    const gameRef = doc(db, 'games', gameId);
    await updateDoc(gameRef, {
      currentParticipants: increment,
      updatedAt: serverTimestamp(),
    });
  },

  async updateTicket(
    ticketId: string,
    data: Partial<LotteryTicket>
  ): Promise<void> {
    await updateDocumentWithTimestamp('tickets', ticketId, data);
  },

  // Payment operations
  async getPayments(userId: string): Promise<Payment[]> {
    try {
      const querySnapshot = await getDocs(
        query(
          collection(db, 'payments'),
          where('userId', '==', userId),
          orderBy('createdAt', 'desc')
        )
      );
      return mapFirestoreDocs<Payment>(querySnapshot);
    } catch (error) {
      handleFirestoreError(error, 'fetching payments');
      // Return empty array for offline errors to prevent breaking UI
      if (
        isOfflineError(error as Error | { code?: string; message?: string })
      ) {
        return [];
      }
      throw error;
    }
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
    try {
      let q = query(collection(db, 'winners'), orderBy('createdAt', 'desc'));

      if (gameId) {
        q = query(q, where('gameId', '==', gameId));
      }

      const querySnapshot = await getDocs(q);
      return mapFirestoreDocs<Winner>(querySnapshot);
    } catch (error) {
      handleFirestoreError(error, 'fetching winners');
      // Return empty array for offline errors to prevent breaking UI
      if (
        isOfflineError(error as Error | { code?: string; message?: string })
      ) {
        return [];
      }
      throw error;
    }
  },

  async createWinner(winner: Omit<Winner, 'id'>): Promise<string> {
    return createDocumentWithTimestamps('winners', winner);
  },

  async updateWinner(winnerId: string, data: Partial<Winner>): Promise<void> {
    await updateDocumentWithTimestamp('winners', winnerId, data);
  },

  // Vendor application management
  async submitVendorApplication(
    application: Omit<VendorApplication, 'id' | 'submittedAt' | 'status'>
  ): Promise<string> {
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
      handleFirestoreError(error, 'submitting vendor application');
      throw error; // Re-throw after handling
    }
  },

  async getVendorApplication(
    userId: string
  ): Promise<VendorApplication | null> {
    try {
      const q = query(
        collection(db, 'vendorApplications'),
        where('userId', '==', userId),
        orderBy('submittedAt', 'desc'),
        limit(1)
      );

      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        return querySnapshot.docs[0].data() as VendorApplication;
      }
      return null;
    } catch (error) {
      handleFirestoreError(error, 'getting vendor application');
      // Return null for offline errors to prevent breaking UI
      if (
        isOfflineError(error as Error | { code?: string; message?: string })
      ) {
        return null;
      }
      throw error;
    }
  },

  async getAllVendorApplications(): Promise<VendorApplication[]> {
    try {
      const q = query(
        collection(db, 'vendorApplications'),
        orderBy('submittedAt', 'desc')
      );

      const querySnapshot = await getDocs(q);
      return mapFirestoreDocs<VendorApplication>(querySnapshot);
    } catch (error) {
      handleFirestoreError(error, 'getting all vendor applications');
      // Return empty array for offline errors to prevent breaking UI
      if (
        isOfflineError(error as Error | { code?: string; message?: string })
      ) {
        return [];
      }
      throw error;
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

        await setDoc(
          doc(db, 'users', applicationData.userId, 'businessProfile', 'main'),
          {
            companyName: applicationData.companyName,
            companyWebsite: applicationData.companyWebsite,
            companyLogoUrl: applicationData.companyLogoUrl,
            description: applicationData.description,
            productCategory: applicationData.productCategory,
            businessRegistrationNumber:
              applicationData.businessRegistrationNumber,
            contactEmail: applicationData.contactEmail,
            contactPhone: applicationData.contactPhone,
            createdAt: createTimestamp(),
            updatedAt: createTimestamp(),
          }
        );

        // Get user data to send notification
        const userDoc = await getDoc(doc(db, 'users', applicationData.userId));
        if (userDoc.exists()) {
          const userData = userDoc.data();

          // Import notification service dynamically to avoid circular dependencies
          const { notificationService } = await import(
            '@/lib/services/notificationService'
          );

          // Send notification with user email
          await notificationService.sendVendorApplicationNotification(
            applicationData.userId,
            userData.email,
            'APPROVED',
            applicationData.companyName
          );
        }
      }
    } catch (error) {
      handleFirestoreError(error, 'approving vendor application');
      throw error; // Re-throw after handling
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

      // Get application data to send notification
      const applicationDoc = await getDoc(
        doc(db, 'vendorApplications', applicationId)
      );
      if (applicationDoc.exists()) {
        const applicationData = applicationDoc.data();

        // Get user data to send notification
        const userDoc = await getDoc(doc(db, 'users', applicationData.userId));
        if (userDoc.exists()) {
          const userData = userDoc.data();

          // Import notification service dynamically to avoid circular dependencies
          const { notificationService } = await import(
            '@/lib/services/notificationService'
          );

          // Send notification with user email
          await notificationService.sendVendorApplicationNotification(
            applicationData.userId,
            userData.email,
            'REJECTED',
            applicationData.companyName,
            rejectionReason
          );
        }
      }
    } catch (error) {
      handleFirestoreError(error, 'rejecting vendor application');
      throw error; // Re-throw after handling
    }
  },

  // Notification management
  async createNotification(notification: unknown): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, 'notifications'), {
        ...(typeof notification === 'object' && notification !== null
          ? notification
          : {}),
        createdAt: createTimestamp(),
        read: false,
      });
      return docRef.id;
    } catch (error) {
      handleFirestoreError(error, 'creating notification');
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
      handleFirestoreError(error, 'fetching notifications');
      // Return empty array for offline errors to prevent breaking UI
      if (
        isOfflineError(error as Error | { code?: string; message?: string })
      ) {
        return [];
      }
      throw error;
    }
  },

  async updateNotification(id: string, updates: unknown): Promise<void> {
    try {
      await updateDoc(doc(db, 'notifications', id), {
        ...(typeof updates === 'object' && updates !== null ? updates : {}),
        updatedAt: createTimestamp(),
      });
    } catch (error) {
      logger.error('Error updating notification:', error);
      throw error;
    }
  },

  async deleteNotification(id: string): Promise<void> {
    try {
      await deleteDoc(doc(db, 'notifications', id));
    } catch (error) {
      logger.error('Error deleting notification:', error);
      throw error;
    }
  },

  // Admin statistics methods
  async getAllTickets(): Promise<LotteryTicket[]> {
    try {
      const querySnapshot = await getDocs(collection(db, 'tickets'));
      return mapFirestoreDocs<LotteryTicket>(querySnapshot);
    } catch (error) {
      handleFirestoreError(error, 'fetching all tickets');
      // Return empty array for offline errors to prevent breaking UI
      if (
        isOfflineError(error as Error | { code?: string; message?: string })
      ) {
        return [];
      }
      throw error;
    }
  },

  async getAllPayments(): Promise<Payment[]> {
    try {
      const querySnapshot = await getDocs(collection(db, 'payments'));
      return mapFirestoreDocs<Payment>(querySnapshot);
    } catch (error) {
      handleFirestoreError(error, 'fetching all payments');
      // Return empty array for offline errors to prevent breaking UI
      if (
        isOfflineError(error as Error | { code?: string; message?: string })
      ) {
        return [];
      }
      throw error;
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
            siteName: 'Marketing App',
            siteDescription: 'Win big with our exciting games',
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
      logger.error('Error fetching app settings:', error);
      throw error;
    }
  },

  async updateAppSettings(settings: unknown): Promise<void> {
    try {
      await setDoc(
        doc(db, 'settings', 'app'),
        {
          ...(typeof settings === 'object' && settings !== null
            ? settings
            : {}),
          updatedAt: Date.now(),
        },
        { merge: true }
      );
    } catch (error) {
      logger.error('Error updating app settings:', error);
      throw error;
    }
  },

  // Marketplace operations
  async getShops(params?: {
    limit?: number;
    status?: string;
    ownerId?: string;
    category?: string;
    categories?: string[];
    isActive?: boolean;
    featured?: boolean;
    startAfter?: DocumentSnapshot;
    endBefore?: DocumentSnapshot;
  }): Promise<{
    shops: any[];
    lastDoc?: DocumentSnapshot;
    firstDoc?: DocumentSnapshot;
  }> {
    try {
      let q = query(collection(db, 'shops'), orderBy('createdAt', 'desc'));

      // Apply filters in order for optimal Firestore indexing
      if (params?.status) {
        q = query(q, where('status', '==', params.status));
      }
      if (params?.ownerId) {
        q = query(q, where('ownerId', '==', params.ownerId));
      }
      if (params?.category) {
        q = query(q, where('category', '==', params.category));
      }
      if (
        params?.categories &&
        params.categories.length > 0 &&
        params.categories.length <= 10
      ) {
        q = query(q, where('category', 'in', params.categories));
      }
      if (typeof params?.isActive === 'boolean') {
        q = query(q, where('isActive', '==', params.isActive));
      }
      if (typeof params?.featured === 'boolean') {
        q = query(q, where('featured', '==', params.featured));
      }

      // Apply pagination cursors
      if (params?.startAfter) {
        q = query(q, startAfter(params.startAfter));
      }
      if (params?.endBefore) {
        q = query(q, endBefore(params.endBefore));
      }

      // Apply limit last
      if (params?.limit) {
        q = query(q, limit(params.limit));
      }

      const querySnapshot = await getDocs(q);
      const shops = mapFirestoreDocs(querySnapshot);

      // Get first and last document snapshots for pagination
      const lastDoc =
        querySnapshot.docs.length > 0
          ? querySnapshot.docs[querySnapshot.docs.length - 1]
          : undefined;
      const firstDoc =
        querySnapshot.docs.length > 0 ? querySnapshot.docs[0] : undefined;

      return { shops, lastDoc, firstDoc };
    } catch (error) {
      handleFirestoreError(error, 'fetching shops');
      // Return empty array for offline errors to prevent breaking UI
      if (
        isOfflineError(error as Error | { code?: string; message?: string })
      ) {
        return { shops: [] };
      }
      throw error;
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
      handleFirestoreError(error, 'fetching shop');
      // Return null for offline errors to prevent breaking UI
      if (
        isOfflineError(error as Error | { code?: string; message?: string })
      ) {
        return null;
      }
      throw error;
    }
  },

  async createShop(shopData: unknown): Promise<string> {
    return createDocumentWithTimestamps('shops', shopData as any);
  },

  async updateShop(shopId: string, data: unknown): Promise<void> {
    await updateDocumentWithTimestamp('shops', shopId, data as any);
  },

  async getProducts(params?: {
    limit?: number;
    shopId?: string;
    shopIds?: string[];
    categoryId?: string;
    categoryIds?: string[];
    status?: string;
    isActive?: boolean;
    featured?: boolean;
    priceMin?: number;
    priceMax?: number;
    hasLottery?: boolean;
    tags?: string[];
    sortBy?: 'createdAt' | 'price' | 'name' | 'rating' | 'popularity';
    sortOrder?: 'asc' | 'desc';
  }): Promise<any[]> {
    try {
      // Determine sort field and order
      const sortField = params?.sortBy || 'createdAt';
      const sortDirection = params?.sortOrder || 'desc';

      let q = query(
        collection(db, 'products'),
        orderBy(sortField, sortDirection)
      );

      // Apply filters in order for optimal Firestore indexing
      if (params?.shopId) {
        q = query(q, where('shopId', '==', params.shopId));
      }
      if (
        params?.shopIds &&
        params.shopIds.length > 0 &&
        params.shopIds.length <= 10
      ) {
        q = query(q, where('shopId', 'in', params.shopIds));
      }
      if (params?.categoryId) {
        q = query(q, where('categoryId', '==', params.categoryId));
      }
      if (
        params?.categoryIds &&
        params.categoryIds.length > 0 &&
        params.categoryIds.length <= 10
      ) {
        q = query(q, where('categoryId', 'in', params.categoryIds));
      }
      if (params?.status) {
        q = query(q, where('status', '==', params.status));
      }
      if (typeof params?.isActive === 'boolean') {
        q = query(q, where('isActive', '==', params.isActive));
      }
      if (typeof params?.featured === 'boolean') {
        q = query(q, where('featured', '==', params.featured));
      }
      if (typeof params?.hasLottery === 'boolean') {
        q = query(q, where('hasLottery', '==', params.hasLottery));
      }
      // Note: tags filtering requires array-contains-any
      if (params?.tags && params.tags.length > 0 && params.tags.length <= 10) {
        q = query(q, where('tags', 'array-contains-any', params.tags));
      }

      // Apply limit last
      if (params?.limit) {
        q = query(q, limit(params.limit));
      }

      const querySnapshot = await getDocs(q);
      const products = mapFirestoreDocs(querySnapshot);

      // Apply client-side price filtering if needed (for complex range queries)
      let filteredProducts = products;
      if (params?.priceMin !== undefined || params?.priceMax !== undefined) {
        filteredProducts = products.filter((product: any) => {
          const price = product.price || 0;
          if (params.priceMin !== undefined && price < params.priceMin)
            return false;
          if (params.priceMax !== undefined && price > params.priceMax)
            return false;
          return true;
        });
      }

      return filteredProducts;
    } catch (error) {
      handleFirestoreError(error, 'fetching products');
      // Return empty array for offline errors to prevent breaking UI
      if (
        isOfflineError(error as Error | { code?: string; message?: string })
      ) {
        return [];
      }
      throw error;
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
      handleFirestoreError(error, 'fetching orders');
      // Return empty array for offline errors to prevent breaking UI
      if (
        isOfflineError(error as Error | { code?: string; message?: string })
      ) {
        return [];
      }
      throw error;
    }
  },

  async createOrder(orderData: unknown): Promise<string> {
    return createDocumentWithTimestamps('orders', orderData as any);
  },

  async updateOrder(orderId: string, data: unknown): Promise<void> {
    await updateDocumentWithTimestamp('orders', orderId, data as any);
  },

  async getVendorApplications(params?: {
    status?: string;
    limit?: number;
  }): Promise<VendorApplication[]> {
    try {
      let q = query(
        collection(db, 'vendorApplications'),
        orderBy('createdAt', 'desc')
      );

      if (params?.status) {
        q = query(q, where('status', '==', params.status));
      }

      if (params?.limit) {
        q = query(q, limit(params.limit));
      }

      const querySnapshot = await getDocs(q);
      return mapFirestoreDocs<VendorApplication>(querySnapshot);
    } catch (error) {
      handleFirestoreError(error, 'fetching vendor applications');
      // Return empty array for offline errors to prevent breaking UI
      if (
        isOfflineError(error as Error | { code?: string; message?: string })
      ) {
        return [];
      }
      throw error;
    }
  },

  async updateVendorApplicationStatus(
    applicationId: string,
    status: string,
    adminId: string
  ): Promise<void> {
    await updateDocumentWithTimestamp('vendorApplications', applicationId, {
      status,
      reviewedBy: adminId,
      reviewedAt: serverTimestamp(),
    });
  },

  async createDocumentWithTimestamps(
    collection: string,
    data: unknown
  ): Promise<string> {
    return createDocumentWithTimestamps(collection, data as any);
  },
};

// Realtime Database services
export const realtimeService = {
  // Game counter operations
  async getGameCounter(gameId: string) {
    if (!database) {
      logger.warn('Realtime Database not available');
      return null;
    }
    const counterRef = ref(database, `gameCounters/${gameId}`);
    const snapshot = await get(counterRef);
    return snapshot.val();
  },

  async updateGameCounter(gameId: string, data: unknown) {
    if (!database) {
      logger.warn('Realtime Database not available');
      return;
    }
    const counterRef = ref(database, `gameCounters/${gameId}`);
    await set(counterRef, {
      ...(typeof data === 'object' && data !== null ? data : {}),
      lastUpdate: createDateTimestamp(),
    });
  },

  async initializeGameCounter(gameId: string, maxParticipants: number) {
    if (!database) {
      logger.warn('Realtime Database not available');
      return;
    }
    const counterRef = ref(database, `gameCounters/${gameId}`);
    await set(counterRef, {
      gameId,
      participants: 0,
      maxParticipants,
      status: 'active',
      winners: [],
      prizesClaimed: 0,
      totalPrizeValue: 0,
      lastUpdate: createDateTimestamp(),
    });
  },

  onGameCounterChange(gameId: string, callback: (data: unknown) => void) {
    if (!database) {
      logger.warn('Realtime Database not available');
      return;
    }
    const counterRef = ref(database, `gameCounters/${gameId}`);
    onValue(counterRef, snapshot => {
      callback(snapshot.val());
    });
  },

  offGameCounterChange(gameId: string) {
    if (!database) {
      logger.warn('Realtime Database not available');
      return;
    }
    const counterRef = ref(database, `gameCounters/${gameId}`);
    off(counterRef);
  },

  // User presence operations
  async setUserPresence(userId: string, status: 'online' | 'offline') {
    if (!database) {
      logger.warn('Realtime Database not available');
      return;
    }
    const presenceRef = ref(database, `presence/${userId}`);
    await set(presenceRef, {
      status,
      lastSeen: createDateTimestamp(),
    });
  },

  onUserPresenceChange(userId: string, callback: (data: unknown) => void) {
    if (!database) {
      logger.warn('Realtime Database not available');
      return;
    }
    const presenceRef = ref(database, `presence/${userId}`);
    onValue(presenceRef, snapshot => {
      callback(snapshot.val());
    });
  },

  offUserPresenceChange(userId: string) {
    if (!database) {
      logger.warn('Realtime Database not available');
      return;
    }
    const presenceRef = ref(database, `presence/${userId}`);
    off(presenceRef);
  },
};

// Product service
export const productService = {
  async getProducts(): Promise<any[]> {
    try {
      const querySnapshot = await getDocs(collection(db, 'products'));
      return mapFirestoreDocs(querySnapshot);
    } catch (error) {
      handleFirestoreError(error, 'getting products');
      // Return empty array for offline errors to prevent breaking UI
      if (
        isOfflineError(error as Error | { code?: string; message?: string })
      ) {
        return [];
      }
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
      handleFirestoreError(error, 'getting product');
      // Return null for offline errors to prevent breaking UI
      if (
        isOfflineError(error as Error | { code?: string; message?: string })
      ) {
        return null;
      }
      throw error;
    }
  },

  async createProduct(data: unknown): Promise<string> {
    try {
      return createDocumentWithTimestamps('products', data as any, false);
    } catch (error) {
      handleFirestoreError(error, 'creating product');
      throw error; // Re-throw after handling
    }
  },

  async updateProduct(productId: string, data: unknown): Promise<void> {
    try {
      await updateDocumentWithTimestamp(
        'products',
        productId,
        data as any,
        false
      );
    } catch (error) {
      handleFirestoreError(error, 'updating product');
      throw error; // Re-throw after handling
    }
  },

  async deleteProduct(productId: string): Promise<void> {
    try {
      await deleteDoc(doc(db, 'products', productId));
    } catch (error) {
      handleFirestoreError(error, 'deleting product');
      throw error; // Re-throw after handling
    }
  },
};
