import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { VendorLayout } from '../../vendor-layout';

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
      id: 'vendor-1',
      email: 'vendor@example.com',
      displayName: 'Test Vendor',
      role: 'VENDOR',
      avatar: 'https://example.com/avatar.jpg',
      isEmailVerified: true,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
    loading: false,
    logout: jest.fn(),
  }),
}));

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    back: jest.fn(),
  }),
  usePathname: () => '/vendor-dashboard',
}));

// Mock next-themes
jest.mock('next-themes', () => ({
  useTheme: () => ({
    theme: 'light',
    setTheme: jest.fn(),
  }),
}));

// Mock Next.js Link
jest.mock('next/link', () => {
  const MockLink = ({
    children,
    href,
  }: {
    children: React.ReactNode;
    href: string;
  }) => <a href={href}>{children}</a>;
  MockLink.displayName = 'MockLink';
  return MockLink;
});

describe('VendorLayout', () => {
  const renderWithChildren = (
    children: React.ReactNode = <div>Test Content</div>
  ) => {
    return render(<VendorLayout>{children}</VendorLayout>);
  };

  it('renders vendor layout with children', () => {
    renderWithChildren(<div>Test Content</div>);

    expect(screen.getByText('Test Content')).toBeInTheDocument();
  });

  it('displays navigation menu', () => {
    renderWithChildren();

    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('My Games')).toBeInTheDocument();
    expect(screen.getByText('Analytics')).toBeInTheDocument();
    expect(screen.getByText('Create Game')).toBeInTheDocument();
  });

  it('displays user information', () => {
    renderWithChildren();

    expect(screen.getByText('Test Vendor')).toBeInTheDocument();
    expect(screen.getByText('vendor@example.com')).toBeInTheDocument();
  });

  it('displays mobile menu toggle', () => {
    renderWithChildren();

    const menuButton = screen.getByRole('button', { name: /menu/i });
    expect(menuButton).toBeInTheDocument();
  });

  it('handles mobile menu toggle', async () => {
    const user = userEvent.setup();
    renderWithChildren();

    const menuButton = screen.getByRole('button', { name: /menu/i });
    await user.click(menuButton);

    // Menu should be visible
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });

  it('displays theme toggle', () => {
    renderWithChildren();

    const themeButton = screen.getByRole('button', { name: /theme/i });
    expect(themeButton).toBeInTheDocument();
  });

  it('handles theme toggle', async () => {
    const user = userEvent.setup();
    const mockSetTheme = jest.fn();

    jest.doMock('next-themes', () => ({
      useTheme: () => ({
        theme: 'light',
        setTheme: mockSetTheme,
      }),
    }));

    renderWithChildren();

    const themeButton = screen.getByRole('button', { name: /theme/i });
    await user.click(themeButton);

    // Should toggle theme
    expect(mockSetTheme).toHaveBeenCalled();
  });

  it('displays user dropdown menu', () => {
    renderWithChildren();

    expect(screen.getByText('Test Vendor')).toBeInTheDocument();
  });

  it('handles logout', async () => {
    const user = userEvent.setup();
    const mockLogout = jest.fn();

    jest.doMock('@/lib/contexts/AuthContext', () => ({
      useAuth: () => ({
        user: {
          id: 'vendor-1',
          email: 'vendor@example.com',
          displayName: 'Test Vendor',
          role: 'VENDOR',
          avatar: 'https://example.com/avatar.jpg',
          isEmailVerified: true,
          createdAt: new Date('2024-01-01'),
          updatedAt: new Date('2024-01-01'),
        },
        loading: false,
        logout: mockLogout,
      }),
    }));

    renderWithChildren();

    // Find and click logout button
    const logoutButton = screen.getByText('vendor.layout.logout');
    await user.click(logoutButton);

    expect(mockLogout).toHaveBeenCalled();
  });

  it('highlights current navigation item', () => {
    renderWithChildren();

    // Dashboard should be highlighted as current page
    const dashboardLink = screen.getByText('Dashboard');
    expect(dashboardLink.closest('a')).toHaveAttribute(
      'href',
      '/vendor-dashboard'
    );
  });

  it('displays vendor badge', () => {
    renderWithChildren();

    expect(screen.getByText('vendor.layout.vendorBadge')).toBeInTheDocument();
  });

  it('displays sidebar with correct navigation items', () => {
    renderWithChildren();

    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('My Games')).toBeInTheDocument();
    expect(screen.getByText('Analytics')).toBeInTheDocument();
    expect(screen.getByText('Create Game')).toBeInTheDocument();
    expect(screen.getByText('Settings')).toBeInTheDocument();
  });

  it('handles navigation item clicks', async () => {
    const user = userEvent.setup();
    renderWithChildren();

    const gamesLink = screen.getByText('My Games');
    await user.click(gamesLink);

    // Should not throw error
    expect(gamesLink).toBeInTheDocument();
  });

  it('displays correct icons for navigation items', () => {
    renderWithChildren();

    // Check that icons are present (they should be in the DOM as SVG elements)
    const svgElements = screen.getAllByRole('img', { hidden: true });
    expect(svgElements.length).toBeGreaterThan(0);
  });

  it('handles responsive design', () => {
    renderWithChildren();

    // Check for responsive classes
    const sidebar = screen.getByText('Dashboard').closest('nav');
    expect(sidebar).toBeInTheDocument();
  });

  it('displays breadcrumbs', () => {
    renderWithChildren();

    expect(screen.getByText('vendor.layout.breadcrumbs')).toBeInTheDocument();
  });

  it('handles loading state', () => {
    jest.doMock('@/lib/contexts/AuthContext', () => ({
      useAuth: () => ({
        user: null,
        loading: true,
        logout: jest.fn(),
      }),
    }));

    renderWithChildren();

    // Should show loading state
    expect(screen.getByText('common.loading')).toBeInTheDocument();
  });

  it('handles unauthorized user', () => {
    jest.doMock('@/lib/contexts/AuthContext', () => ({
      useAuth: () => ({
        user: {
          id: 'user-1',
          email: 'user@example.com',
          displayName: 'Regular User',
          role: 'USER', // Not a vendor
          avatar: 'https://example.com/avatar.jpg',
          isEmailVerified: true,
          createdAt: new Date('2024-01-01'),
          updatedAt: new Date('2024-01-01'),
        },
        loading: false,
        logout: jest.fn(),
      }),
    }));

    renderWithChildren();

    // Should show unauthorized message
    expect(screen.getByText('vendor.layout.unauthorized')).toBeInTheDocument();
  });

  it('displays footer information', () => {
    renderWithChildren();

    expect(screen.getByText('vendor.layout.footer')).toBeInTheDocument();
  });

  it('handles dark mode correctly', () => {
    jest.doMock('next-themes', () => ({
      useTheme: () => ({
        theme: 'dark',
        setTheme: jest.fn(),
      }),
    }));

    renderWithChildren();

    // Should render without errors in dark mode
    expect(screen.getByText('Test Content')).toBeInTheDocument();
  });
});
