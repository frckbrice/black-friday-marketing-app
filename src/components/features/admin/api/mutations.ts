import { useAuth } from '@/lib/contexts/AuthContext';
import { firestoreService } from '@/lib/firebase/client-services';
import { db } from '@/lib/firebase/config';
import { apiLogger } from '@/lib/utils/logger';
import { GameCategory, LotteryGame, Product, Shop } from '@/types';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  AdminUser,
  AppSettings,
  Notification,
  Report,
  Role,
  VendorData,
} from './types';

// Admin User Mutations
export const useCreateAdmin = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      adminData: Omit<AdminUser, 'id' | 'createdAt' | 'lastLogin'>
    ) => {
      try {
        const newAdmin = {
          ...adminData,
          createdAt: new Date(),
          lastLogin: undefined,
        };

        const docRef = await addDoc(collection(db, 'admins'), newAdmin);
        return { id: docRef.id, ...newAdmin };
      } catch (error) {
        apiLogger.error('Error creating admin:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });
};

export const useUpdateAdmin = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...updateData
    }: Partial<AdminUser> & { id: string }) => {
      try {
        await updateDoc(doc(db, 'admins', id), updateData);
        return { id, ...updateData };
      } catch (error) {
        apiLogger.error('Error updating admin:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });
};

export const useDeleteAdmin = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (adminId: string) => {
      try {
        await deleteDoc(doc(db, 'admins', adminId));
        return adminId;
      } catch (error) {
        apiLogger.error('Error deleting admin:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });
};

// Vendor Mutations
export const useUpdateVendor = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...updateData
    }: Partial<VendorData> & { id: string }) => {
      try {
        await updateDoc(doc(db, 'users', id), {
          ...updateData,
          updatedAt: Date.now(),
        });
        return { id, ...updateData };
      } catch (error) {
        apiLogger.error('Error updating vendor:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
    },
  });
};

export const useSuspendVendor = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason?: string }) => {
      try {
        await updateDoc(doc(db, 'users', id), {
          status: 'SUSPENDED',
          suspensionReason: reason,
          suspendedAt: Date.now(),
          updatedAt: Date.now(),
        });
        return id;
      } catch (error) {
        apiLogger.error('Error suspending vendor:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
    },
  });
};

export const useActivateVendor = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      try {
        await updateDoc(doc(db, 'users', id), {
          status: 'ACTIVE',
          suspensionReason: null,
          suspendedAt: null,
          updatedAt: Date.now(),
        });
        return id;
      } catch (error) {
        apiLogger.error('Error activating vendor:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
    },
  });
};

// Notification Mutations
export const useCreateNotification = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      notificationData: Omit<
        Notification,
        'id' | 'createdAt' | 'sentAt' | 'readCount' | 'totalRecipients'
      >
    ) => {
      try {
        const newNotification = {
          ...notificationData,
          createdAt: new Date(),
          readCount: 0,
          totalRecipients: 0,
        };

        const docRef = await addDoc(
          collection(db, 'notifications'),
          newNotification
        );
        return { id: docRef.id, ...newNotification };
      } catch (error) {
        apiLogger.error('Error creating notification:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
    },
  });
};

export const useSendNotification = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (notificationId: string) => {
      try {
        await updateDoc(doc(db, 'notifications', notificationId), {
          status: 'SENT',
          sentAt: new Date(),
        });

        // Send the notification through all channels
        try {
          // Get the notification data
          const notificationDoc = await getDoc(
            doc(db, 'notifications', notificationId)
          );
          const notification = notificationDoc.data();

          if (notification) {
            // Call the comprehensive notification API
            const response = await fetch('/api/admin/send-notification', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${typeof window !== 'undefined' ? localStorage.getItem('auth_token') : ''}`,
              },
              body: JSON.stringify({
                notificationId,
                title: notification.title,
                message: notification.message,
                targetAudience: notification.targetAudience,
                recipients: notification.recipients,
              }),
            });

            if (!response.ok) {
              const errorData = await response.json().catch(() => ({}));
              throw new Error(errorData.error || 'Failed to send notification');
            }

            const result = await response.json();
            // apiLogger.log('✅ Notification sent successfully:', result);
            // Update notification with final delivery stats
            await updateDoc(doc(db, 'notifications', notificationId), {
              finalDeliveryStats: result.stats,
              fullyProcessed: true,
            });
          }
        } catch (sendError) {
          apiLogger.error('❌ Failed to send notification:', sendError);

          // Update notification status to show sending failed
          await updateDoc(doc(db, 'notifications', notificationId), {
            status: 'FAILED',
            errorMessage:
              sendError instanceof Error
                ? sendError.message
                : String(sendError),
            failedAt: new Date(),
          }).catch(updateError => {
            apiLogger.error(
              'Failed to update notification status:',
              updateError
            );
          });

          // Re-throw error so the UI can show the failure
          throw sendError;
        }

        return notificationId;
      } catch (error) {
        apiLogger.error('Error sending notification:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
    },
  });
};

export const useDeleteNotification = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (notificationId: string) => {
      try {
        await deleteDoc(doc(db, 'notifications', notificationId));
        return notificationId;
      } catch (error) {
        apiLogger.error('Error deleting notification:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
    },
  });
};

// Role Mutations
export const useCreateRole = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      roleData: Omit<Role, 'id' | 'createdAt' | 'updatedAt' | 'userCount'>
    ) => {
      try {
        const newRole = {
          ...roleData,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          userCount: 0,
        };

        const docRef = await addDoc(collection(db, 'roles'), newRole);
        return { id: docRef.id, ...newRole };
      } catch (error) {
        apiLogger.error('Error creating role:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-roles'] });
    },
  });
};

export const useUpdateRole = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...updateData
    }: Partial<Role> & { id: string }) => {
      try {
        await updateDoc(doc(db, 'roles', id), {
          ...updateData,
          updatedAt: Date.now(),
        });
        return { id, ...updateData };
      } catch (error) {
        apiLogger.error('Error updating role:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-roles'] });
    },
  });
};

export const useDeleteRole = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (roleId: string) => {
      try {
        // Check if role is in use before deleting
        const usersWithRoleQuery = query(
          collection(db, 'users'),
          where('role', '==', roleId),
          limit(1)
        );
        const usersWithRole = await getDocs(usersWithRoleQuery);

        if (!usersWithRole.empty) {
          throw new Error(
            'Cannot delete role that is currently assigned to users'
          );
        }

        await deleteDoc(doc(db, 'roles', roleId));
        return roleId;
      } catch (error) {
        apiLogger.error('Error deleting role:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-roles'] });
    },
  });
};

// Settings Mutations
export const useUpdateAppSettings = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (settings: Partial<AppSettings>) => {
      try {
        const updatedSettings = {
          ...settings,
          updatedAt: Date.now(),
        };

        await setDoc(doc(db, 'settings', 'app'), updatedSettings, {
          merge: true,
        });

        return updatedSettings;
      } catch (error) {
        apiLogger.error('Error updating app settings:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['app-settings'] });
    },
  });
};

// Game Mutations
export const useCreateGameAdmin = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (gameData: Omit<LotteryGame, 'id'>) => {
      try {
        const newGame: Omit<LotteryGame, 'id'> = {
          ...gameData,
          category: {} as GameCategory, // Will be populated by the query
          currentParticipants: 0,
          totalTickets: 0,
          prizes: [],
          rules: [],
          isActive: true,
          participants: 0,
          tickets: [],
          totalTicketsSold: 0,
          viewCount: 0,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          status: 'ACTIVE', // Auto-approve admin-created games
        };

        const docRef = await addDoc(collection(db, 'games'), newGame);
        const createdGame = { id: docRef.id, ...newGame };

        // apiLogger.log('✅ Admin game created:', createdGame.id);
        return createdGame;
      } catch (error) {
        apiLogger.error('❌ Error creating game:', error);
        throw error;
      }
    },
    onSuccess: createdGame => {
      // Clear cache immediately for fresh data
      try {
        // Dynamic import to avoid require issues
        import('../../games/api/data')
          .then(({ invalidateGamesCache }) => {
            invalidateGamesCache();
          })
          .catch(error => {
            apiLogger.warn('⚠️ Could not clear games cache:', error);
            // Silently handle import errors
          });
      } catch (error) {
        apiLogger.warn('⚠️ Could not clear games cache:', error);
      }

      // Optimistic update for immediate UI feedback
      queryClient.setQueryData(['games'], (oldData: unknown) => {
        if (!oldData) return oldData;
        const typedOldData = oldData as {
          data?: LotteryGame[];
          total?: number;
        };
        return {
          ...oldData,
          data: [createdGame, ...(typedOldData.data || [])],
          total: (typedOldData.total || 0) + 1,
        };
      });

      // Invalidate all games-related queries
      queryClient.invalidateQueries({ queryKey: ['games'] });
      queryClient.invalidateQueries({ queryKey: ['featured-games'] });
      queryClient.invalidateQueries({ queryKey: ['game-stats'] });
      queryClient.invalidateQueries({ queryKey: ['categories-with-counts'] });
      queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
    },
  });
};

export const useApproveGame = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (gameId: string) => {
      try {
        await updateDoc(doc(db, 'games', gameId), {
          status: 'ACTIVE',
          approvedAt: Date.now(),
          updatedAt: Date.now(),
        });
        return gameId;
      } catch (error) {
        apiLogger.error('Error approving game:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['games'] });
    },
  });
};

export const useRejectGame = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      gameId,
      reason,
    }: {
      gameId: string;
      reason?: string;
    }) => {
      try {
        await updateDoc(doc(db, 'games', gameId), {
          status: 'REJECTED',
          rejectionReason: reason,
          rejectedAt: Date.now(),
          updatedAt: Date.now(),
        });
        return gameId;
      } catch (error) {
        apiLogger.error('Error rejecting game:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['games'] });
    },
  });
};

// ===== REPORTS MUTATIONS (moved from admin-reports.tsx) =====

export const useCreateReport = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      reportData: Omit<Report, 'id' | 'createdAt' | 'status'>
    ) => {
      try {
        const newReport: Report = {
          id: `report-${Date.now()}`,
          ...reportData,
          status: 'PENDING',
          createdAt: Date.now(),
        };

        // Production: Create report document in Firebase and trigger PDF generation
        try {
          const docRef = await addDoc(collection(db, 'reports'), newReport);
          const reportWithId = { ...newReport, id: docRef.id };

          // Trigger report generation in background for visually appealing reports
          setTimeout(async () => {
            try {
              await generateVisuallyAppealingReport(reportWithId);
            } catch (reportError) {
              apiLogger.error('Report generation failed:', reportError);
              // Update report status to indicate report generation failed
              await updateDoc(doc(db, 'reports', docRef.id), {
                status: 'FAILED',
                errorMessage: `${reportWithId.format} generation failed`,
              });
            }
          }, 1000);

          return reportWithId;
        } catch (firebaseError) {
          apiLogger.warn(
            'Firebase unavailable, using mock data:',
            firebaseError
          );
          // Fallback to mock report if Firebase is unavailable
          return newReport;
        }
      } catch (error) {
        apiLogger.error('Error creating report:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'reports'] });
    },
  });
};

// Helper function to generate visually appealing reports (PDF, CSV, XLSX)
const generateVisuallyAppealingReport = async (
  report: Report
): Promise<void> => {
  try {
    // Determine the report generator and appropriate branding
    const isAdminGenerated =
      report.parameters?.generatedBy === 'admin' ||
      !report.parameters?.vendorId;
    const isVendorGenerated =
      report.parameters?.generatedBy === 'vendor' ||
      !!report.parameters?.vendorId;

    // Call backend API to generate professional report with appropriate branding
    const response = await fetch('/api/admin/reports/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${typeof window !== 'undefined' ? localStorage.getItem('auth_token') : ''}`,
      },
      body: JSON.stringify({
        reportId: report.id,
        type: report.type,
        parameters: report.parameters,
        format: report.format, // PDF, CSV, or XLSX
        template: report.format === 'PDF' ? 'professional' : 'structured', // Use structured template for data formats
        branding: {
          // Use app brand logo if generated by admin
          // Use both company logo and app logo if generated by vendor
          useAppLogo: true,
          useCompanyLogo: isVendorGenerated,
          primaryBranding: isAdminGenerated ? 'app' : 'company',
          vendorId: report.parameters?.vendorId || null,
        },
        options: {
          // PDF-specific options
          ...(report.format === 'PDF' && {
            includeCharts: true,
            includeSummary: true,
            includeRecommendations: true,
            colorScheme: 'modern',
            layout: 'responsive',
          }),
          // CSV/XLSX-specific options
          ...(report.format !== 'PDF' && {
            includeMetadata: true,
            includeFilters: true,
            includeCalculations: true,
            formatDates: true,
            formatCurrency: true,
          }),
          headerStyle: isAdminGenerated ? 'admin' : 'vendor',
          footerText: isAdminGenerated
            ? 'Generated by Admin Dashboard'
            : 'Generated by Vendor Dashboard - Powered by BlackFriday  Marketing App',
          timestamp: new Date().toISOString(),
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`${report.format} generation API failed`);
    }

    const result = await response.json();

    // Update report with generated file URL
    if (result.downloadUrl) {
      await updateDoc(doc(db, 'reports', report.id), {
        status: 'COMPLETED',
        downloadUrl: result.downloadUrl,
        generatedAt: Date.now(),
        fileSize: result.fileSize || null,
        fileName:
          result.fileName || `${report.name}.${report.format.toLowerCase()}`,
      });
    }
  } catch (error) {
    apiLogger.error(
      `Failed to generate visually appealing ${report.format}:`,
      error
    );
    throw error;
  }
};

// ===== CORE ADMIN MUTATIONS (moved from useApi.ts) =====

// Category Mutations
export const useCreateCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (categoryData: Omit<GameCategory, 'id'>) => {
      try {
        if (firestoreService.createCategory) {
          return await firestoreService.createCategory(categoryData);
        }
        throw new Error('Category service not available');
      } catch (error) {
        apiLogger.error('Error creating category:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });
};

export const useUpdateCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...updateData
    }: Partial<GameCategory> & { id: string }) => {
      try {
        if (firestoreService.updateCategory) {
          return await firestoreService.updateCategory(id, updateData);
        }
        throw new Error('Category service not available');
      } catch (error) {
        apiLogger.error('Error updating category:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });
};

export const useDeleteCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (categoryId: string) => {
      try {
        if (firestoreService.deleteCategory) {
          return await firestoreService.deleteCategory(categoryId);
        }
        throw new Error('Category service not available');
      } catch (error) {
        apiLogger.error('Error deleting category:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });
};

// Shop Mutations
export const useCreateShop = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (shopData: Omit<Shop, 'id'>) => {
      try {
        if (firestoreService.createShop) {
          return await firestoreService.createShop(shopData);
        }
        throw new Error('Shop service not available');
      } catch (error) {
        apiLogger.error('Error creating shop:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shops'] });
    },
  });
};

export const useUpdateShop = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...updateData
    }: Partial<Shop> & { id: string }) => {
      try {
        if (firestoreService.updateShop) {
          return await firestoreService.updateShop(id, updateData);
        }
        throw new Error('Shop service not available');
      } catch (error) {
        apiLogger.error('Error updating shop:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shops'] });
    },
  });
};

export const useDeleteShop = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (shopId: string) => {
      try {
        if (firestoreService.deleteShop) {
          return await firestoreService.deleteShop(shopId);
        }
        throw new Error('Shop service not available');
      } catch (error) {
        apiLogger.error('Error deleting shop:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shops'] });
    },
  });
};

// Product Mutations
export const useCreateProduct = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (productData: Omit<Product, 'id'>) => {
      try {
        if (firestoreService.createProduct) {
          return await firestoreService.createProduct(productData);
        }
        throw new Error('Product service not available');
      } catch (error) {
        apiLogger.error('Error creating product:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['shops'] });
    },
  });
};

export const useUpdateProduct = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...updateData
    }: Partial<Product> & { id: string }) => {
      try {
        if (firestoreService.updateProduct) {
          return await firestoreService.updateProduct(id, updateData);
        }
        throw new Error('Product service not available');
      } catch (error) {
        apiLogger.error('Error updating product:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
};

export const useDeleteProduct = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (productId: string) => {
      try {
        if (firestoreService.deleteProduct) {
          return await firestoreService.deleteProduct(productId);
        }
        throw new Error('Product service not available');
      } catch (error) {
        apiLogger.error('Error deleting product:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
};

// Game Mutations (admin-specific ones)
export const useUpdateGame = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...updateData
    }: Partial<LotteryGame> & { id: string }) => {
      try {
        if (firestoreService.updateGame) {
          return await firestoreService.updateGame(id, updateData);
        }
        throw new Error('Game service not available');
      } catch (error) {
        apiLogger.error('Error updating game:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['games'] });
    },
  });
};

export const useDeleteGame = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (gameId: string) => {
      try {
        if (firestoreService.deleteGame) {
          return await firestoreService.deleteGame(gameId);
        }
        throw new Error('Game service not available');
      } catch (error) {
        apiLogger.error('Error deleting game:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['games'] });
    },
  });
};

// Vendor Application Mutations
export const useApproveVendorApplication = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (applicationId: string) => {
      try {
        if (!user?.id) {
          throw new Error('User not authenticated');
        }
        if (firestoreService.approveVendorApplication) {
          return await firestoreService.approveVendorApplication(
            applicationId,
            user.id
          );
        }
        throw new Error('Vendor application service not available');
      } catch (error) {
        apiLogger.error('Error approving vendor application:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendor-applications'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
};

export const useRejectVendorApplication = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({
      applicationId,
      reason,
    }: {
      applicationId: string;
      reason?: string;
    }) => {
      try {
        if (!user?.id) {
          throw new Error('User not authenticated');
        }
        if (firestoreService.rejectVendorApplication) {
          return await firestoreService.rejectVendorApplication(
            applicationId,
            user.id,
            reason || 'No reason provided'
          );
        }
        throw new Error('Vendor application service not available');
      } catch (error) {
        apiLogger.error('Error rejecting vendor application:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendor-applications'] });
    },
  });
};

// User Management Mutations
export const useCreateUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (userData: Omit<any, 'id'>) => {
      try {
        if (firestoreService.createUser) {
          return await firestoreService.createUser(userData);
        }
        throw new Error('User service not available');
      } catch (error) {
        apiLogger.error('Error creating user:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
};

export const useUpdateUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...updateData
    }: Partial<any> & { id: string }) => {
      try {
        if (firestoreService.updateUser) {
          return await firestoreService.updateUser(id, updateData);
        }
        throw new Error('User service not available');
      } catch (error) {
        apiLogger.error('Error updating user:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
};

export const useDeleteUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (userId: string) => {
      try {
        if (firestoreService.deleteUser) {
          return await firestoreService.deleteUser(userId);
        }
        throw new Error('User service not available');
      } catch (error) {
        apiLogger.error('Error deleting user:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
};

export const useUpdateUserStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      status,
    }: {
      userId: string;
      status: string;
    }) => {
      try {
        if (firestoreService.updateUser) {
          return await firestoreService.updateUser(userId, {
            status: status as any,
          });
        }
        throw new Error('User service not available');
      } catch (error) {
        apiLogger.error('Error updating user status:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
};
