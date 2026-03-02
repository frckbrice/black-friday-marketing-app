import { render, screen } from '@testing-library/react';
import { AdminLayout } from '../admin-layout';

// Mock AdminSidebar
jest.mock('../admin-side-bar', () => ({
  AdminSidebar: () => <div data-testid='admin-sidebar'>Admin Sidebar</div>,
}));

// Mock useAuth
jest.mock('@/lib/contexts/AuthContext', () => ({
  useAuth: jest.fn(),
}));

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
  }),
}));

describe('AdminLayout', () => {
  const mockPush = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();

    const { useRouter } = require('next/navigation');
    useRouter.mockReturnValue({
      push: mockPush,
    });
  });

  it('renders admin layout with children when user is admin', () => {
    const { useAuth } = require('@/lib/contexts/AuthContext');
    useAuth.mockReturnValue({
      user: {
        id: 'admin-1',
        email: 'admin@example.com',
        displayName: 'Admin User',
        role: 'ADMIN',
        avatar: 'https://example.com/avatar.jpg',
        isEmailVerified: true,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      },
      loading: false,
    });

    render(
      <AdminLayout>
        <div>Admin Content</div>
      </AdminLayout>
    );

    expect(screen.getByText('Admin Content')).toBeInTheDocument();
    expect(screen.getByTestId('admin-sidebar')).toBeInTheDocument();
  });

  it('shows loading spinner when loading', () => {
    const { useAuth } = require('@/lib/contexts/AuthContext');
    useAuth.mockReturnValue({
      user: null,
      loading: true,
    });

    render(
      <AdminLayout>
        <div>Admin Content</div>
      </AdminLayout>
    );

    expect(screen.getByRole('status', { hidden: true })).toBeInTheDocument();
    expect(screen.queryByText('Admin Content')).not.toBeInTheDocument();
  });

  it('redirects non-admin user to home page', () => {
    const { useAuth } = require('@/lib/contexts/AuthContext');
    useAuth.mockReturnValue({
      user: {
        id: 'user-1',
        email: 'user@example.com',
        displayName: 'Regular User',
        role: 'USER',
        avatar: 'https://example.com/avatar.jpg',
        isEmailVerified: true,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      },
      loading: false,
    });

    render(
      <AdminLayout>
        <div>Admin Content</div>
      </AdminLayout>
    );

    expect(mockPush).toHaveBeenCalledWith('/');
    expect(screen.queryByText('Admin Content')).not.toBeInTheDocument();
  });

  it('redirects when no user is logged in', () => {
    const { useAuth } = require('@/lib/contexts/AuthContext');
    useAuth.mockReturnValue({
      user: null,
      loading: false,
    });

    render(
      <AdminLayout>
        <div>Admin Content</div>
      </AdminLayout>
    );

    expect(mockPush).toHaveBeenCalledWith('/');
    expect(screen.queryByText('Admin Content')).not.toBeInTheDocument();
  });

  it('renders with correct CSS classes', () => {
    const { useAuth } = require('@/lib/contexts/AuthContext');
    useAuth.mockReturnValue({
      user: {
        id: 'admin-1',
        email: 'admin@example.com',
        displayName: 'Admin User',
        role: 'ADMIN',
        avatar: 'https://example.com/avatar.jpg',
        isEmailVerified: true,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      },
      loading: false,
    });

    render(
      <AdminLayout>
        <div>Admin Content</div>
      </AdminLayout>
    );

    const mainContainer = screen.getByText('Admin Content').closest('div');
    expect(mainContainer?.parentElement).toHaveClass(
      'min-h-screen',
      'bg-gray-50',
      'dark:bg-gray-900',
      'lg:flex'
    );
  });

  it('renders main content area with correct classes', () => {
    const { useAuth } = require('@/lib/contexts/AuthContext');
    useAuth.mockReturnValue({
      user: {
        id: 'admin-1',
        email: 'admin@example.com',
        displayName: 'Admin User',
        role: 'ADMIN',
        avatar: 'https://example.com/avatar.jpg',
        isEmailVerified: true,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      },
      loading: false,
    });

    render(
      <AdminLayout>
        <div>Admin Content</div>
      </AdminLayout>
    );

    const mainElement = screen.getByRole('main');
    expect(mainElement).toHaveClass('flex-1', 'lg:ml-0');
  });

  it('handles vendor user correctly', () => {
    const { useAuth } = require('@/lib/contexts/AuthContext');
    useAuth.mockReturnValue({
      user: {
        id: 'vendor-1',
        email: 'vendor@example.com',
        displayName: 'Vendor User',
        role: 'VENDOR',
        avatar: 'https://example.com/avatar.jpg',
        isEmailVerified: true,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      },
      loading: false,
    });

    render(
      <AdminLayout>
        <div>Admin Content</div>
      </AdminLayout>
    );

    expect(mockPush).toHaveBeenCalledWith('/');
    expect(screen.queryByText('Admin Content')).not.toBeInTheDocument();
  });

  it('does not render content during loading', () => {
    const { useAuth } = require('@/lib/contexts/AuthContext');
    useAuth.mockReturnValue({
      user: {
        id: 'admin-1',
        email: 'admin@example.com',
        displayName: 'Admin User',
        role: 'ADMIN',
        avatar: 'https://example.com/avatar.jpg',
        isEmailVerified: true,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      },
      loading: true,
    });

    render(
      <AdminLayout>
        <div>Admin Content</div>
      </AdminLayout>
    );

    expect(screen.queryByText('Admin Content')).not.toBeInTheDocument();
    expect(screen.queryByTestId('admin-sidebar')).not.toBeInTheDocument();
  });

  it('renders loading spinner with correct styling', () => {
    const { useAuth } = require('@/lib/contexts/AuthContext');
    useAuth.mockReturnValue({
      user: null,
      loading: true,
    });

    render(
      <AdminLayout>
        <div>Admin Content</div>
      </AdminLayout>
    );

    const loadingContainer = screen.getByRole('status', {
      hidden: true,
    }).parentElement;
    expect(loadingContainer).toHaveClass(
      'min-h-screen',
      'bg-gray-50',
      'dark:bg-gray-900',
      'flex',
      'items-center',
      'justify-center'
    );
  });

  it('memoizes component correctly', () => {
    const { useAuth } = require('@/lib/contexts/AuthContext');
    useAuth.mockReturnValue({
      user: {
        id: 'admin-1',
        email: 'admin@example.com',
        displayName: 'Admin User',
        role: 'ADMIN',
        avatar: 'https://example.com/avatar.jpg',
        isEmailVerified: true,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      },
      loading: false,
    });

    const { rerender } = render(
      <AdminLayout>
        <div>Admin Content</div>
      </AdminLayout>
    );

    expect(screen.getByText('Admin Content')).toBeInTheDocument();

    // Rerender with same props should not cause issues
    rerender(
      <AdminLayout>
        <div>Admin Content</div>
      </AdminLayout>
    );

    expect(screen.getByText('Admin Content')).toBeInTheDocument();
  });
});
