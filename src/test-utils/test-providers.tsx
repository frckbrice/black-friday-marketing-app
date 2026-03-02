import type { User } from '@/types';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import React from 'react';

/** Creates a User mock matching @/types User (required fields only for tests). */
export function createMockUser(overrides?: Partial<User>): User {
  return {
    id: 'test-user-1',
    email: 'test@example.com',
    firstName: 'Test',
    lastName: 'User',
    role: 'USER',
    status: 'ACTIVE',
    emailVerified: true,
    phoneVerified: false,
    avatar: 'https://example.com/avatar.jpg',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    ...overrides,
  };
}

// Mock user data (matches User type from @/types)
export const mockUser: User = createMockUser();

// Mock auth context value (matches AuthContextType from AuthContext.tsx)
export const mockAuthContext = {
  user: mockUser,
  firebaseUser: null,
  loading: false,
  login: jest.fn(),
  register: jest.fn(),
  logout: jest.fn(),
  signInWithGoogle: jest.fn(),
  sendPhoneVerificationCode: jest.fn(),
  verifyPhoneCode: jest.fn(),
  authenticateWithPhone: jest.fn(),
  sendPasswordResetEmail: jest.fn(),
  updatePassword: jest.fn(),
  updateProfile: jest.fn(),
  deleteAccount: jest.fn(),
};

// Mock QueryClient
export const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
      mutations: {
        retry: false,
      },
    },
  });

// Test wrapper component
interface TestWrapperProps {
  children: React.ReactNode;
  authContext?: Partial<typeof mockAuthContext>;
  queryClient?: QueryClient;
}

export const TestWrapper: React.FC<TestWrapperProps> = ({
  children,
  authContext = mockAuthContext,
  queryClient = createTestQueryClient(),
}) => {
  return (
    <QueryClientProvider client={queryClient}>
      <MockAuthProvider value={authContext}>{children}</MockAuthProvider>
    </QueryClientProvider>
  );
};

// Create a mock AuthContext
const MockAuthContext = React.createContext(mockAuthContext);

// Mock AuthProvider for testing
export const MockAuthProvider: React.FC<{
  children: React.ReactNode;
  value?: Partial<typeof mockAuthContext>;
}> = ({ children, value = mockAuthContext }) => {
  return (
    <MockAuthContext.Provider value={{ ...mockAuthContext, ...value }}>
      {children}
    </MockAuthContext.Provider>
  );
};

// Custom render function with providers
export const renderWithProviders = (
  ui: React.ReactElement,
  options?: {
    authContext?: Partial<typeof mockAuthContext>;
    queryClient?: QueryClient;
  }
) => {
  const { authContext, queryClient } = options || {};

  return render(ui, {
    wrapper: ({ children }) => (
      <TestWrapper authContext={authContext} queryClient={queryClient}>
        {children}
      </TestWrapper>
    ),
  });
};
