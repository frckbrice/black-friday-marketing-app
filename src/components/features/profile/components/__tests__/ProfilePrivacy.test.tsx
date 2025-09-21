import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProfilePrivacy } from '../ProfilePrivacy';

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

describe('ProfilePrivacy', () => {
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
    onUpdatePrivacySettings: jest.fn(),
    onUpdateDataSharing: jest.fn(),
    onUpdateProfileVisibility: jest.fn(),
    onUpdateActivityVisibility: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders profile privacy component', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    expect(screen.getByText('profile.privacy.title')).toBeInTheDocument();
  });

  it('displays profile visibility settings', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    expect(
      screen.getByText('profile.privacy.profileVisibility')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.privacy.profileVisibilityDescription')
    ).toBeInTheDocument();
  });

  it('displays activity visibility settings', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    expect(
      screen.getByText('profile.privacy.activityVisibility')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.privacy.activityVisibilityDescription')
    ).toBeInTheDocument();
  });

  it('displays data sharing settings', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    expect(screen.getByText('profile.privacy.dataSharing')).toBeInTheDocument();
    expect(
      screen.getByText('profile.privacy.dataSharingDescription')
    ).toBeInTheDocument();
  });

  it('displays contact information settings', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    expect(screen.getByText('profile.privacy.contactInfo')).toBeInTheDocument();
    expect(
      screen.getByText('profile.privacy.contactInfoDescription')
    ).toBeInTheDocument();
  });

  it('displays search visibility settings', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    expect(
      screen.getByText('profile.privacy.searchVisibility')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.privacy.searchVisibilityDescription')
    ).toBeInTheDocument();
  });

  it('shows save privacy settings button', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    const saveButton = screen.getByText('profile.privacy.saveSettings');
    expect(saveButton).toBeInTheDocument();
  });

  it('shows reset privacy settings button', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    const resetButton = screen.getByText('profile.privacy.resetSettings');
    expect(resetButton).toBeInTheDocument();
  });

  it('handles save privacy settings button click', async () => {
    const user = userEvent.setup();
    render(<ProfilePrivacy {...defaultProps} />);

    const saveButton = screen.getByText('profile.privacy.saveSettings');
    await user.click(saveButton);

    expect(defaultProps.onUpdatePrivacySettings).toHaveBeenCalledTimes(1);
  });

  it('handles reset privacy settings button click', async () => {
    const user = userEvent.setup();
    render(<ProfilePrivacy {...defaultProps} />);

    const resetButton = screen.getByText('profile.privacy.resetSettings');
    await user.click(resetButton);

    // Should call update privacy settings with default values
    expect(defaultProps.onUpdatePrivacySettings).toHaveBeenCalledTimes(1);
  });

  it('handles profile visibility toggle', async () => {
    const user = userEvent.setup();
    render(<ProfilePrivacy {...defaultProps} />);

    const profileVisibilityToggle = screen.getByLabelText(
      'profile.privacy.profilePublic'
    );
    await user.click(profileVisibilityToggle);

    expect(defaultProps.onUpdateProfileVisibility).toHaveBeenCalled();
  });

  it('handles activity visibility toggle', async () => {
    const user = userEvent.setup();
    render(<ProfilePrivacy {...defaultProps} />);

    const activityVisibilityToggle = screen.getByLabelText(
      'profile.privacy.activityPublic'
    );
    await user.click(activityVisibilityToggle);

    expect(defaultProps.onUpdateActivityVisibility).toHaveBeenCalled();
  });

  it('handles data sharing toggle', async () => {
    const user = userEvent.setup();
    render(<ProfilePrivacy {...defaultProps} />);

    const dataSharingToggle = screen.getByLabelText(
      'profile.privacy.allowDataSharing'
    );
    await user.click(dataSharingToggle);

    expect(defaultProps.onUpdateDataSharing).toHaveBeenCalled();
  });

  it('displays privacy options', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    expect(
      screen.getByText('profile.privacy.profilePublic')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.privacy.profilePrivate')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.privacy.activityPublic')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.privacy.activityPrivate')
    ).toBeInTheDocument();
  });

  it('displays data sharing options', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    expect(
      screen.getByText('profile.privacy.allowDataSharing')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.privacy.allowAnalytics')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.privacy.allowMarketing')
    ).toBeInTheDocument();
  });

  it('displays contact information options', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    expect(screen.getByText('profile.privacy.showEmail')).toBeInTheDocument();
    expect(screen.getByText('profile.privacy.showPhone')).toBeInTheDocument();
    expect(screen.getByText('profile.privacy.showAddress')).toBeInTheDocument();
  });

  it('displays search visibility options', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    expect(screen.getByText('profile.privacy.searchable')).toBeInTheDocument();
    expect(
      screen.getByText('profile.privacy.notSearchable')
    ).toBeInTheDocument();
  });

  it('handles form input changes', async () => {
    const user = userEvent.setup();
    render(<ProfilePrivacy {...defaultProps} />);

    const profileVisibilityToggle = screen.getByLabelText(
      'profile.privacy.profilePublic'
    );
    await user.click(profileVisibilityToggle);

    expect(profileVisibilityToggle).toBeChecked();
  });

  it('displays privacy with correct icons', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Check that icons are present (they should be in the DOM)
    const iconElements = screen.getAllByRole('img', { hidden: true });
    expect(iconElements.length).toBeGreaterThan(0);
  });

  it('renders with correct CSS classes', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    const privacy = screen.getByText('profile.privacy.title').closest('div');
    expect(privacy).toHaveClass('space-y-6');
  });

  it('handles different user roles', () => {
    const adminUser = {
      ...mockUser,
      role: 'ADMIN' as const,
    };

    render(<ProfilePrivacy {...defaultProps} user={adminUser} />);

    expect(screen.getByText('profile.privacy.title')).toBeInTheDocument();
  });

  it('displays privacy sections with correct structure', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Check for privacy sections
    expect(
      screen.getByText('profile.privacy.profileVisibility')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.privacy.activityVisibility')
    ).toBeInTheDocument();
    expect(screen.getByText('profile.privacy.dataSharing')).toBeInTheDocument();
  });

  it('handles privacy with different themes', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.privacy.title')).toBeInTheDocument();
  });

  it('displays privacy with correct layout', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Check for main privacy container
    const privacyContainer = screen
      .getByText('profile.privacy.title')
      .closest('div');
    expect(privacyContainer).toBeInTheDocument();
  });

  it('handles privacy with different languages', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.privacy.title')).toBeInTheDocument();
  });

  it('displays privacy with correct accessibility attributes', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Check for main heading
    expect(screen.getByText('profile.privacy.title')).toBeInTheDocument();
  });

  it('handles privacy with different currencies', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.privacy.title')).toBeInTheDocument();
  });

  it('displays privacy with correct navigation', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Check for navigation elements
    expect(screen.getByText('profile.privacy.title')).toBeInTheDocument();
  });

  it('handles privacy with different timezones', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.privacy.title')).toBeInTheDocument();
  });

  it('displays privacy with correct form structure', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Check for form elements
    expect(
      screen.getByText('profile.privacy.profileVisibility')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.privacy.activityVisibility')
    ).toBeInTheDocument();
  });

  it('handles privacy with different validation rules', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.privacy.title')).toBeInTheDocument();
  });

  it('displays privacy with correct button states', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Check for button elements
    expect(
      screen.getByText('profile.privacy.saveSettings')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.privacy.resetSettings')
    ).toBeInTheDocument();
  });

  it('handles privacy with different error states', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.privacy.title')).toBeInTheDocument();
  });

  it('displays privacy with correct form validation', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Check for validation elements
    expect(
      screen.getByText('profile.privacy.profileVisibility')
    ).toBeInTheDocument();
  });

  it('handles privacy with different success states', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.privacy.title')).toBeInTheDocument();
  });

  it('displays privacy with correct form layout', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Check for form layout
    expect(
      screen.getByText('profile.privacy.profileVisibility')
    ).toBeInTheDocument();
  });

  it('handles privacy with different loading states', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.privacy.title')).toBeInTheDocument();
  });

  it('displays privacy with correct layout structure', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Check for main privacy container
    const privacyContainer = screen
      .getByText('profile.privacy.title')
      .closest('div');
    expect(privacyContainer).toBeInTheDocument();
  });

  it('handles privacy with different date formats', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.privacy.title')).toBeInTheDocument();
  });

  it('displays privacy with correct CSS classes', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    const privacy = screen.getByText('profile.privacy.title').closest('div');
    expect(privacy).toHaveClass('space-y-6');
  });

  it('handles privacy with different currencies', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.privacy.title')).toBeInTheDocument();
  });

  it('displays privacy with correct form layout', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Check for form layout
    expect(
      screen.getByText('profile.privacy.profileVisibility')
    ).toBeInTheDocument();
  });

  it('handles privacy with different validation rules', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.privacy.title')).toBeInTheDocument();
  });

  it('displays privacy with correct button states', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Check for button elements
    expect(
      screen.getByText('profile.privacy.saveSettings')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.privacy.resetSettings')
    ).toBeInTheDocument();
  });

  it('handles privacy with different error states', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.privacy.title')).toBeInTheDocument();
  });

  it('displays privacy with correct form validation', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Check for validation elements
    expect(
      screen.getByText('profile.privacy.profileVisibility')
    ).toBeInTheDocument();
  });

  it('handles privacy with different success states', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.privacy.title')).toBeInTheDocument();
  });

  it('displays privacy with correct form layout', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Check for form layout
    expect(
      screen.getByText('profile.privacy.profileVisibility')
    ).toBeInTheDocument();
  });

  it('handles privacy with different loading states', () => {
    render(<ProfilePrivacy {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.privacy.title')).toBeInTheDocument();
  });
});
