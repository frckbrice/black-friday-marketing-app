import { render, screen } from '@testing-library/react';
import { EnhancedProfilePage } from '../EnhancedProfilePage';

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

// Mock useAuth
jest.mock('@/lib/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 'user1',
      email: 'test@example.com',
      displayName: 'John Doe',
      role: 'USER',
      avatar: 'https://example.com/avatar.jpg',
      isEmailVerified: true,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
    loading: false,
  }),
}));

// Mock API hooks
jest.mock('@/hooks/useApi', () => ({
  useUserGames: () => ({
    data: [],
    isLoading: false,
  }),
  useUserTickets: () => ({
    data: [],
    isLoading: false,
  }),
  useVendorApplication: () => ({
    data: null,
    isLoading: false,
  }),
}));

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    back: jest.fn(),
  }),
}));

// Mock next-themes
jest.mock('next-themes', () => ({
  useTheme: () => ({
    theme: 'light',
    setTheme: jest.fn(),
  }),
}));

describe('EnhancedProfilePage', () => {
  it('renders enhanced profile page', () => {
    render(<EnhancedProfilePage />);

    expect(screen.getByText('Profile')).toBeInTheDocument();
  });

  it('displays user information', () => {
    render(<EnhancedProfilePage />);

    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('test@example.com')).toBeInTheDocument();
  });

  it('renders profile tabs', () => {
    render(<EnhancedProfilePage />);

    expect(screen.getByText('Overview')).toBeInTheDocument();
    expect(screen.getByText('Games')).toBeInTheDocument();
    expect(screen.getByText('Tickets')).toBeInTheDocument();
  });
});
