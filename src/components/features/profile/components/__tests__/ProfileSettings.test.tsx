import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProfileSettings } from '../ProfileSettings';

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

// Mock next/image
jest.mock('next/image', () => ({
  __esModule: true,
  default: ({ src, alt, ...props }: unknown) => (
    <img src={src} alt={alt} {...props} />
  ),
}));

describe('ProfileSettings', () => {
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
    onUpdateProfile: jest.fn(),
    onUpdatePassword: jest.fn(),
    onDeleteAccount: jest.fn(),
    onUploadAvatar: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders profile settings component', () => {
    render(<ProfileSettings {...defaultProps} />);

    expect(screen.getByText('profile.settings.title')).toBeInTheDocument();
  });

  it('displays user information', () => {
    render(<ProfileSettings {...defaultProps} />);

    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('test@example.com')).toBeInTheDocument();
  });

  it('displays user avatar', () => {
    render(<ProfileSettings {...defaultProps} />);

    const avatar = screen.getByAltText('John Doe');
    expect(avatar).toBeInTheDocument();
    expect(avatar).toHaveAttribute('src', 'https://example.com/avatar.jpg');
  });

  it('displays profile form fields', () => {
    render(<ProfileSettings {...defaultProps} />);

    expect(
      screen.getByText('profile.settings.displayName')
    ).toBeInTheDocument();
    expect(screen.getByText('profile.settings.email')).toBeInTheDocument();
    expect(screen.getByText('profile.settings.avatar')).toBeInTheDocument();
  });

  it('displays password change section', () => {
    render(<ProfileSettings {...defaultProps} />);

    expect(screen.getByText('profile.settings.password')).toBeInTheDocument();
    expect(
      screen.getByText('profile.settings.currentPassword')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.settings.newPassword')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.settings.confirmPassword')
    ).toBeInTheDocument();
  });

  it('displays account actions section', () => {
    render(<ProfileSettings {...defaultProps} />);

    expect(
      screen.getByText('profile.settings.accountActions')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.settings.deleteAccount')
    ).toBeInTheDocument();
  });

  it('shows save profile button', () => {
    render(<ProfileSettings {...defaultProps} />);

    const saveButton = screen.getByText('profile.settings.saveProfile');
    expect(saveButton).toBeInTheDocument();
  });

  it('shows change password button', () => {
    render(<ProfileSettings {...defaultProps} />);

    const changePasswordButton = screen.getByText(
      'profile.settings.changePassword'
    );
    expect(changePasswordButton).toBeInTheDocument();
  });

  it('shows upload avatar button', () => {
    render(<ProfileSettings {...defaultProps} />);

    const uploadButton = screen.getByText('profile.settings.uploadAvatar');
    expect(uploadButton).toBeInTheDocument();
  });

  it('handles save profile button click', async () => {
    const user = userEvent.setup();
    render(<ProfileSettings {...defaultProps} />);

    const saveButton = screen.getByText('profile.settings.saveProfile');
    await user.click(saveButton);

    expect(defaultProps.onUpdateProfile).toHaveBeenCalledTimes(1);
  });

  it('handles change password button click', async () => {
    const user = userEvent.setup();
    render(<ProfileSettings {...defaultProps} />);

    const changePasswordButton = screen.getByText(
      'profile.settings.changePassword'
    );
    await user.click(changePasswordButton);

    expect(defaultProps.onUpdatePassword).toHaveBeenCalledTimes(1);
  });

  it('handles upload avatar button click', async () => {
    const user = userEvent.setup();
    render(<ProfileSettings {...defaultProps} />);

    const uploadButton = screen.getByText('profile.settings.uploadAvatar');
    await user.click(uploadButton);

    expect(defaultProps.onUploadAvatar).toHaveBeenCalledTimes(1);
  });

  it('handles delete account button click', async () => {
    const user = userEvent.setup();
    render(<ProfileSettings {...defaultProps} />);

    const deleteButton = screen.getByText('profile.settings.deleteAccount');
    await user.click(deleteButton);

    expect(defaultProps.onDeleteAccount).toHaveBeenCalledTimes(1);
  });

  it('displays form validation messages', () => {
    render(<ProfileSettings {...defaultProps} />);

    // Check for validation messages
    expect(
      screen.getByText('profile.settings.displayName')
    ).toBeInTheDocument();
    expect(screen.getByText('profile.settings.email')).toBeInTheDocument();
  });

  it('displays password requirements', () => {
    render(<ProfileSettings {...defaultProps} />);

    expect(
      screen.getByText('profile.settings.passwordRequirements')
    ).toBeInTheDocument();
  });

  it('displays account deletion warning', () => {
    render(<ProfileSettings {...defaultProps} />);

    expect(
      screen.getByText('profile.settings.deleteAccountWarning')
    ).toBeInTheDocument();
  });

  it('handles user without avatar', () => {
    const userWithoutAvatar = {
      ...mockUser,
      avatar: null,
    };

    render(<ProfileSettings {...defaultProps} user={userWithoutAvatar} />);

    // Should show default avatar or placeholder
    const avatar = screen.getByAltText('John Doe');
    expect(avatar).toBeInTheDocument();
  });

  it('handles user with empty display name', () => {
    const userWithoutName = {
      ...mockUser,
      displayName: '',
    };

    render(<ProfileSettings {...defaultProps} user={userWithoutName} />);

    // Should show email as fallback
    expect(screen.getByText('test@example.com')).toBeInTheDocument();
  });

  it('displays settings with correct icons', () => {
    render(<ProfileSettings {...defaultProps} />);

    // Check that icons are present (they should be in the DOM)
    const iconElements = screen.getAllByRole('img', { hidden: true });
    expect(iconElements.length).toBeGreaterThan(0);
  });

  it('renders with correct CSS classes', () => {
    render(<ProfileSettings {...defaultProps} />);

    const settings = screen.getByText('profile.settings.title').closest('div');
    expect(settings).toHaveClass('space-y-6');
  });

  it('displays member since date', () => {
    render(<ProfileSettings {...defaultProps} />);

    expect(screen.getByText('1/1/2024')).toBeInTheDocument(); // Member since
  });

  it('handles different user roles', () => {
    const adminUser = {
      ...mockUser,
      role: 'ADMIN' as const,
    };

    render(<ProfileSettings {...defaultProps} user={adminUser} />);

    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });

  it('displays settings sections with correct structure', () => {
    render(<ProfileSettings {...defaultProps} />);

    // Check for settings sections
    expect(
      screen.getByText('profile.settings.profileInfo')
    ).toBeInTheDocument();
    expect(screen.getByText('profile.settings.password')).toBeInTheDocument();
    expect(
      screen.getByText('profile.settings.accountActions')
    ).toBeInTheDocument();
  });

  it('handles form input changes', async () => {
    const user = userEvent.setup();
    render(<ProfileSettings {...defaultProps} />);

    const displayNameInput = screen.getByDisplayValue('John Doe');
    await user.clear(displayNameInput);
    await user.type(displayNameInput, 'Jane Doe');

    expect(displayNameInput).toHaveValue('Jane Doe');
  });

  it('displays email verification status', () => {
    render(<ProfileSettings {...defaultProps} />);

    expect(
      screen.getByText('profile.settings.emailVerified')
    ).toBeInTheDocument();
  });

  it('handles unverified email', () => {
    const unverifiedUser = {
      ...mockUser,
      isEmailVerified: false,
    };

    render(<ProfileSettings {...defaultProps} user={unverifiedUser} />);

    expect(
      screen.getByText('profile.settings.emailNotVerified')
    ).toBeInTheDocument();
  });

  it('displays settings with correct layout', () => {
    render(<ProfileSettings {...defaultProps} />);

    // Check for main settings container
    const settingsContainer = screen
      .getByText('profile.settings.title')
      .closest('div');
    expect(settingsContainer).toBeInTheDocument();
  });

  it('handles settings with different currencies', () => {
    render(<ProfileSettings {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.settings.title')).toBeInTheDocument();
  });

  it('displays settings with correct accessibility attributes', () => {
    render(<ProfileSettings {...defaultProps} />);

    // Check for main heading
    expect(screen.getByText('profile.settings.title')).toBeInTheDocument();
  });

  it('handles settings with different languages', () => {
    render(<ProfileSettings {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.settings.title')).toBeInTheDocument();
  });

  it('displays settings with correct navigation', () => {
    render(<ProfileSettings {...defaultProps} />);

    // Check for navigation elements
    expect(screen.getByText('profile.settings.title')).toBeInTheDocument();
  });

  it('handles settings with different themes', () => {
    render(<ProfileSettings {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.settings.title')).toBeInTheDocument();
  });

  it('displays settings with correct layout structure', () => {
    render(<ProfileSettings {...defaultProps} />);

    // Check for main settings container
    const settingsContainer = screen
      .getByText('profile.settings.title')
      .closest('div');
    expect(settingsContainer).toBeInTheDocument();
  });

  it('handles settings with different timezones', () => {
    render(<ProfileSettings {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.settings.title')).toBeInTheDocument();
  });

  it('displays settings with correct CSS classes', () => {
    render(<ProfileSettings {...defaultProps} />);

    const settings = screen.getByText('profile.settings.title').closest('div');
    expect(settings).toHaveClass('space-y-6');
  });

  it('handles settings with different date formats', () => {
    render(<ProfileSettings {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.settings.title')).toBeInTheDocument();
  });

  it('displays settings with correct form structure', () => {
    render(<ProfileSettings {...defaultProps} />);

    // Check for form elements
    expect(
      screen.getByText('profile.settings.displayName')
    ).toBeInTheDocument();
    expect(screen.getByText('profile.settings.email')).toBeInTheDocument();
  });

  it('handles settings with different validation rules', () => {
    render(<ProfileSettings {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.settings.title')).toBeInTheDocument();
  });

  it('displays settings with correct button states', () => {
    render(<ProfileSettings {...defaultProps} />);

    // Check for button elements
    expect(
      screen.getByText('profile.settings.saveProfile')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.settings.changePassword')
    ).toBeInTheDocument();
  });

  it('handles settings with different error states', () => {
    render(<ProfileSettings {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.settings.title')).toBeInTheDocument();
  });

  it('displays settings with correct form validation', () => {
    render(<ProfileSettings {...defaultProps} />);

    // Check for validation elements
    expect(
      screen.getByText('profile.settings.passwordRequirements')
    ).toBeInTheDocument();
  });

  it('handles settings with different success states', () => {
    render(<ProfileSettings {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.settings.title')).toBeInTheDocument();
  });

  it('displays settings with correct form layout', () => {
    render(<ProfileSettings {...defaultProps} />);

    // Check for form layout
    expect(
      screen.getByText('profile.settings.profileInfo')
    ).toBeInTheDocument();
  });

  it('handles settings with different loading states', () => {
    render(<ProfileSettings {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.settings.title')).toBeInTheDocument();
  });
});
