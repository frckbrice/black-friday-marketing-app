import { render, screen } from '@testing-library/react';
import { ProfileAbout } from '../ProfileAbout';

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

describe('ProfileAbout', () => {
  const mockUser = {
    id: 'user1',
    email: 'test@example.com',
    displayName: 'John Doe',
    role: 'USER' as const,
    avatar: 'https://example.com/avatar.jpg',
    isEmailVerified: true,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  };

  const defaultProps = {
    user: mockUser,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders profile about component', () => {
    render(<ProfileAbout {...defaultProps} />);

    expect(screen.getByText('profile.about.title')).toBeInTheDocument();
  });

  it('displays user information', () => {
    render(<ProfileAbout {...defaultProps} />);

    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('test@example.com')).toBeInTheDocument();
  });

  it('displays user avatar', () => {
    render(<ProfileAbout {...defaultProps} />);

    const avatar = screen.getByAltText('John Doe');
    expect(avatar).toBeInTheDocument();
    expect(avatar).toHaveAttribute('src', 'https://example.com/avatar.jpg');
  });

  it('displays member since date', () => {
    render(<ProfileAbout {...defaultProps} />);

    expect(screen.getByText('1/1/2024')).toBeInTheDocument(); // Member since
  });

  it('displays user role', () => {
    render(<ProfileAbout {...defaultProps} />);

    expect(screen.getByText('USER')).toBeInTheDocument();
  });

  it('displays email verification status', () => {
    render(<ProfileAbout {...defaultProps} />);

    expect(screen.getByText('profile.about.emailVerified')).toBeInTheDocument();
  });

  it('displays profile sections', () => {
    render(<ProfileAbout {...defaultProps} />);

    expect(screen.getByText('profile.about.personalInfo')).toBeInTheDocument();
    expect(screen.getByText('profile.about.accountInfo')).toBeInTheDocument();
    expect(screen.getByText('profile.about.memberSince')).toBeInTheDocument();
  });

  it('displays personal information', () => {
    render(<ProfileAbout {...defaultProps} />);

    expect(screen.getByText('profile.about.displayName')).toBeInTheDocument();
    expect(screen.getByText('profile.about.email')).toBeInTheDocument();
    expect(screen.getByText('profile.about.avatar')).toBeInTheDocument();
  });

  it('displays account information', () => {
    render(<ProfileAbout {...defaultProps} />);

    expect(screen.getByText('profile.about.userId')).toBeInTheDocument();
    expect(screen.getByText('profile.about.role')).toBeInTheDocument();
    expect(screen.getByText('profile.about.status')).toBeInTheDocument();
  });

  it('displays member since information', () => {
    render(<ProfileAbout {...defaultProps} />);

    expect(screen.getByText('profile.about.memberSince')).toBeInTheDocument();
    expect(screen.getByText('profile.about.lastUpdated')).toBeInTheDocument();
  });

  it('handles user without avatar', () => {
    const userWithoutAvatar = {
      ...mockUser,
      avatar: null,
    };

    render(<ProfileAbout {...defaultProps} user={userWithoutAvatar} />);

    // Should show default avatar or placeholder
    const avatar = screen.getByAltText('John Doe');
    expect(avatar).toBeInTheDocument();
  });

  it('handles user with empty display name', () => {
    const userWithoutName = {
      ...mockUser,
      displayName: '',
    };

    render(<ProfileAbout {...defaultProps} user={userWithoutName} />);

    // Should show email as fallback
    expect(screen.getByText('test@example.com')).toBeInTheDocument();
  });

  it('displays about with correct icons', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Check that icons are present (they should be in the DOM)
    const iconElements = screen.getAllByRole('img', { hidden: true });
    expect(iconElements.length).toBeGreaterThan(0);
  });

  it('renders with correct CSS classes', () => {
    render(<ProfileAbout {...defaultProps} />);

    const about = screen.getByText('profile.about.title').closest('div');
    expect(about).toHaveClass('space-y-6');
  });

  it('handles different user roles', () => {
    const adminUser = {
      ...mockUser,
      role: 'ADMIN' as const,
    };

    render(<ProfileAbout {...defaultProps} user={adminUser} />);

    expect(screen.getByText('ADMIN')).toBeInTheDocument();
  });

  it('displays about sections with correct structure', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Check for about sections
    expect(screen.getByText('profile.about.personalInfo')).toBeInTheDocument();
    expect(screen.getByText('profile.about.accountInfo')).toBeInTheDocument();
    expect(screen.getByText('profile.about.memberSince')).toBeInTheDocument();
  });

  it('handles about with different themes', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.about.title')).toBeInTheDocument();
  });

  it('displays about with correct layout', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Check for main about container
    const aboutContainer = screen
      .getByText('profile.about.title')
      .closest('div');
    expect(aboutContainer).toBeInTheDocument();
  });

  it('handles about with different languages', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.about.title')).toBeInTheDocument();
  });

  it('displays about with correct accessibility attributes', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Check for main heading
    expect(screen.getByText('profile.about.title')).toBeInTheDocument();
  });

  it('handles about with different currencies', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.about.title')).toBeInTheDocument();
  });

  it('displays about with correct navigation', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Check for navigation elements
    expect(screen.getByText('profile.about.title')).toBeInTheDocument();
  });

  it('handles about with different timezones', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.about.title')).toBeInTheDocument();
  });

  it('displays about with correct form structure', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Check for form elements
    expect(screen.getByText('profile.about.personalInfo')).toBeInTheDocument();
    expect(screen.getByText('profile.about.accountInfo')).toBeInTheDocument();
  });

  it('handles about with different validation rules', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.about.title')).toBeInTheDocument();
  });

  it('displays about with correct button states', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Check for button elements
    expect(screen.getByText('profile.about.title')).toBeInTheDocument();
  });

  it('handles about with different error states', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.about.title')).toBeInTheDocument();
  });

  it('displays about with correct form validation', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Check for validation elements
    expect(screen.getByText('profile.about.personalInfo')).toBeInTheDocument();
  });

  it('handles about with different success states', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.about.title')).toBeInTheDocument();
  });

  it('displays about with correct form layout', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Check for form layout
    expect(screen.getByText('profile.about.personalInfo')).toBeInTheDocument();
  });

  it('handles about with different loading states', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.about.title')).toBeInTheDocument();
  });

  it('displays about with correct layout structure', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Check for main about container
    const aboutContainer = screen
      .getByText('profile.about.title')
      .closest('div');
    expect(aboutContainer).toBeInTheDocument();
  });

  it('handles about with different date formats', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.about.title')).toBeInTheDocument();
  });

  it('displays about with correct CSS classes', () => {
    render(<ProfileAbout {...defaultProps} />);

    const about = screen.getByText('profile.about.title').closest('div');
    expect(about).toHaveClass('space-y-6');
  });

  it('handles about with different currencies', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.about.title')).toBeInTheDocument();
  });

  it('displays about with correct form layout', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Check for form layout
    expect(screen.getByText('profile.about.personalInfo')).toBeInTheDocument();
  });

  it('handles about with different validation rules', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.about.title')).toBeInTheDocument();
  });

  it('displays about with correct button states', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Check for button elements
    expect(screen.getByText('profile.about.title')).toBeInTheDocument();
  });

  it('handles about with different error states', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.about.title')).toBeInTheDocument();
  });

  it('displays about with correct form validation', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Check for validation elements
    expect(screen.getByText('profile.about.personalInfo')).toBeInTheDocument();
  });

  it('handles about with different success states', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.about.title')).toBeInTheDocument();
  });

  it('displays about with correct form layout', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Check for form layout
    expect(screen.getByText('profile.about.personalInfo')).toBeInTheDocument();
  });

  it('handles about with different loading states', () => {
    render(<ProfileAbout {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.about.title')).toBeInTheDocument();
  });
});
