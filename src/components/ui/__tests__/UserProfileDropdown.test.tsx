import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { UserProfileDropdown } from '../UserProfileDropdown';
import type { User } from '@/types';

// Mock next/navigation
const mockPush = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

// Mock useAuth - use variables so we can override per test (matches AuthContextType)
const mockLogout = jest.fn();
let mockAuthUser: User | null = null;

jest.mock('@/lib/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: mockAuthUser,
    firebaseUser: null,
    loading: false,
    logout: mockLogout,
  }),
}));

// Mock react-i18next
const mockT = jest.fn((key: string) => {
  const translations: Record<string, string> = {
    'navigation.games': 'Games',
    'navigation.profile': 'Profile',
    'navigation.dashboard': 'Dashboard',
    'navigation.admin': 'Admin',
    'navigation.winners': 'Winners',
    'navigation.logout': 'Logout',
    'auth.logoutSuccess': 'Logged out',
    'auth.logoutError': 'Logout failed',
    'auth.loggingOut': 'Logging out...',
  };
  return translations[key] || key;
});

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: mockT,
  }),
}));

// Mock toast
jest.mock('sonner', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

// Mock Avatar components
jest.mock('@/components/ui/avatar', () => ({
  Avatar: ({
    children,
    className,
  }: {
    children: React.ReactNode;
    className?: string;
  }) => (
    <div className={className} data-testid='avatar'>
      {children}
    </div>
  ),
  AvatarFallback: ({
    children,
    className,
  }: {
    children: React.ReactNode;
    className?: string;
  }) => (
    <div className={className} data-testid='avatar-fallback'>
      {children}
    </div>
  ),
}));

// Mock DropdownMenu components (Radix UI renders content in portal - mock renders inline)
jest.mock('@/components/ui/dropdown-menu', () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => (
    <div data-testid='dropdown-menu'>{children}</div>
  ),
  DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => (
    <div data-testid='dropdown-trigger'>{children}</div>
  ),
  DropdownMenuContent: ({
    children,
    className,
    align,
  }: {
    children: React.ReactNode;
    className?: string;
    align?: string;
  }) => (
    <div
      data-testid='dropdown-content'
      className={className}
      data-align={align}
    >
      {children}
    </div>
  ),
  DropdownMenuLabel: ({
    children,
    className,
  }: {
    children: React.ReactNode;
    className?: string;
  }) => (
    <div data-testid='dropdown-label' className={className}>
      {children}
    </div>
  ),
  DropdownMenuItem: ({
    children,
    onClick,
    className,
  }: {
    children: React.ReactNode;
    onClick?: () => void;
    className?: string;
  }) => (
    <button data-testid='dropdown-item' onClick={onClick} className={className}>
      {children}
    </button>
  ),
  DropdownMenuSeparator: () => <hr data-testid='dropdown-separator' />,
}));

/** Creates a User mock matching @/types User for dropdown tests. */
const createMockUser = (role: 'USER' | 'VENDOR' | 'ADMIN'): User => ({
  id: 'user123',
  firstName: 'John',
  lastName: 'Doe',
  email: 'john.doe@example.com',
  role,
  status: 'ACTIVE',
  emailVerified: true,
  phoneVerified: false,
  createdAt: Date.now(),
  updatedAt: Date.now(),
});

describe('UserProfileDropdown', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAuthUser = null;
  });

  describe('Rendering', () => {
    it('renders nothing when user is not authenticated', () => {
      render(<UserProfileDropdown />);

      expect(screen.queryByTestId('dropdown-menu')).not.toBeInTheDocument();
    });

    it('renders user profile dropdown when authenticated', () => {
      mockAuthUser = createMockUser('USER');

      render(<UserProfileDropdown />);

      expect(screen.getByTestId('dropdown-menu')).toBeInTheDocument();
      expect(screen.getByTestId('dropdown-trigger')).toBeInTheDocument();
    });

    it('displays user avatar with initials', () => {
      mockAuthUser = createMockUser('USER');

      render(<UserProfileDropdown />);

      const avatar = screen.getByTestId('avatar');
      const avatarFallback = screen.getByTestId('avatar-fallback');

      expect(avatar).toBeInTheDocument();
      expect(avatarFallback).toBeInTheDocument();
      expect(avatarFallback).toHaveTextContent('JD');
      expect(avatarFallback).toHaveClass(
        'bg-orange-500',
        'text-white',
        'text-base',
        'font-semibold'
      );
    });

    it('shows user information in dropdown label', () => {
      mockAuthUser = createMockUser('USER');

      render(<UserProfileDropdown />);

      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.getByText('john.doe@example.com')).toBeInTheDocument();
      expect(screen.getByText('USER')).toBeInTheDocument();
    });
  });

  describe('Role-based Navigation', () => {
    describe('USER Role', () => {
      it('shows games and profile options for regular users', () => {
        mockAuthUser = createMockUser('USER');

        render(<UserProfileDropdown />);

        expect(screen.getByText('Games')).toBeInTheDocument();
        expect(screen.getByText('Profile')).toBeInTheDocument();
        expect(screen.getByText('Logout')).toBeInTheDocument();
      });

      it('navigates to games page when games option is clicked', () => {
        mockAuthUser = createMockUser('USER');

        render(<UserProfileDropdown />);

        const gamesButton = screen.getByText('Games').closest('button');
        fireEvent.click(gamesButton!);

        expect(mockPush).toHaveBeenCalledWith('/games');
      });

      it('navigates to profile page when profile option is clicked', () => {
        mockAuthUser = createMockUser('USER');

        render(<UserProfileDropdown />);

        const profileButton = screen.getByText('Profile').closest('button');
        fireEvent.click(profileButton!);

        expect(mockPush).toHaveBeenCalledWith('/profile');
      });
    });

    describe('VENDOR Role', () => {
      it('shows profile option for vendors (dashboard commented out)', () => {
        mockAuthUser = createMockUser('VENDOR');

        render(<UserProfileDropdown />);

        expect(screen.getByText('Profile')).toBeInTheDocument();
        expect(screen.getByText('Logout')).toBeInTheDocument();
      });

      it('navigates to profile page when profile option is clicked', () => {
        mockAuthUser = createMockUser('VENDOR');

        render(<UserProfileDropdown />);

        const profileButton = screen.getByText('Profile').closest('button');
        fireEvent.click(profileButton!);

        expect(mockPush).toHaveBeenCalledWith('/profile');
      });
    });

    describe('ADMIN Role', () => {
      it('shows profile and admin options for admins', () => {
        mockAuthUser = createMockUser('ADMIN');

        render(<UserProfileDropdown />);

        expect(screen.getByText('Profile')).toBeInTheDocument();
        expect(screen.getByText('Admin')).toBeInTheDocument();
        expect(screen.getByText('Logout')).toBeInTheDocument();
      });

      it('navigates to admin page when admin option is clicked', () => {
        mockAuthUser = createMockUser('ADMIN');

        render(<UserProfileDropdown />);

        const adminButton = screen.getByText('Admin').closest('button');
        fireEvent.click(adminButton!);

        expect(mockPush).toHaveBeenCalledWith('/admin');
      });

      it('navigates to profile page when profile option is clicked', () => {
        mockAuthUser = createMockUser('ADMIN');

        render(<UserProfileDropdown />);

        const profileButton = screen.getByText('Profile').closest('button');
        fireEvent.click(profileButton!);

        expect(mockPush).toHaveBeenCalledWith('/profile');
      });
    });
  });

  describe('Common Navigation', () => {
    it('shows logout option for all users', () => {
      mockAuthUser = createMockUser('USER');

      render(<UserProfileDropdown />);

      expect(screen.getByText('Logout')).toBeInTheDocument();
    });

    it('calls logout function when logout option is clicked', async () => {
      mockAuthUser = createMockUser('USER');

      render(<UserProfileDropdown />);

      const logoutButton = screen.getByText('Logout').closest('button');
      fireEvent.click(logoutButton!);

      await waitFor(() => {
        expect(mockLogout).toHaveBeenCalled();
      });
    });
  });

  describe('Initials Generation', () => {
    it('generates correct initials from first and last name', () => {
      mockAuthUser = createMockUser('USER');

      render(<UserProfileDropdown />);

      expect(screen.getByText('JD')).toBeInTheDocument();
    });

    it('handles single character names', () => {
      mockAuthUser = {
        ...createMockUser('USER'),
        firstName: 'A',
        lastName: 'B',
      };

      render(<UserProfileDropdown />);

      expect(screen.getByText('AB')).toBeInTheDocument();
    });

    it('handles empty names gracefully', () => {
      mockAuthUser = {
        ...createMockUser('USER'),
        firstName: '',
        lastName: '',
      };

      render(<UserProfileDropdown />);

      const fallback = screen.getByTestId('avatar-fallback');
      expect(fallback).toHaveTextContent('');
    });
  });

  describe('Styling and Layout', () => {
    it('applies correct styling to avatar button', () => {
      mockAuthUser = createMockUser('USER');

      render(<UserProfileDropdown />);

      const triggerButton = screen
        .getByTestId('dropdown-trigger')
        .querySelector('button');
      expect(triggerButton).toHaveClass(
        'flex',
        'items-center',
        'space-x-2',
        'rounded-full',
        'p-2',
        'hover:bg-gray-100',
        'dark:hover:bg-gray-700',
        'transition-colors'
      );
    });

    it('applies correct styling to dropdown content', () => {
      mockAuthUser = createMockUser('USER');

      render(<UserProfileDropdown />);

      const dropdownContent = screen.getByTestId('dropdown-content');
      expect(dropdownContent).toHaveClass('w-64');
      expect(dropdownContent).toHaveAttribute('data-align', 'end');
    });

    it('applies correct styling to logout button', () => {
      mockAuthUser = createMockUser('USER');

      render(<UserProfileDropdown />);

      const logoutButton = screen.getByText('Logout').closest('button');
      expect(logoutButton).toHaveClass('text-red-600', 'dark:text-red-400');
    });
  });

  describe('Icons', () => {
    it('displays correct icons for each menu item', () => {
      mockAuthUser = createMockUser('USER');

      render(<UserProfileDropdown />);

      const gamepadIcon = document.querySelector(
        'svg[class*="lucide-gamepad-2"]'
      );
      const userIcon = document.querySelector('svg[class*="lucide-user"]');
      const logoutIcon = document.querySelector('svg[class*="lucide-log-out"]');

      expect(gamepadIcon).toBeInTheDocument();
      expect(userIcon).toBeInTheDocument();
      expect(logoutIcon).toBeInTheDocument();
    });

    it('displays admin icons for admin users', () => {
      mockAuthUser = createMockUser('ADMIN');

      render(<UserProfileDropdown />);

      const settingsIcon = document.querySelector(
        'svg[class*="lucide-settings"]'
      );

      expect(settingsIcon).toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    it('handles logout errors gracefully', async () => {
      mockAuthUser = createMockUser('USER');
      mockLogout.mockRejectedValueOnce(new Error('Logout failed'));

      const consoleSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => {});

      render(<UserProfileDropdown />);

      const logoutButton = screen.getByText('Logout').closest('button');
      fireEvent.click(logoutButton!);

      await waitFor(() => {
        expect(mockLogout).toHaveBeenCalled();
      });

      consoleSpy.mockRestore();
    });
  });

  describe('Accessibility', () => {
    it('has proper button structure', () => {
      mockAuthUser = createMockUser('USER');

      render(<UserProfileDropdown />);

      const triggerButton = screen
        .getByTestId('dropdown-trigger')
        .querySelector('button');
      expect(triggerButton).toBeInTheDocument();
    });

    it('has proper dropdown structure', () => {
      mockAuthUser = createMockUser('USER');

      render(<UserProfileDropdown />);

      expect(screen.getByTestId('dropdown-menu')).toBeInTheDocument();
      expect(screen.getByTestId('dropdown-content')).toBeInTheDocument();
      expect(screen.getByTestId('dropdown-label')).toBeInTheDocument();
    });
  });
});
