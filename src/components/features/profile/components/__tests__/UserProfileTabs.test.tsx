import { renderWithProviders } from '@/test-utils/test-providers';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UserProfileTabs } from '../UserProfileTabs';

// Mock the auth context
jest.mock('@/lib/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 'test-user-1',
      email: 'test@example.com',
      displayName: 'Test User',
      role: 'USER',
      avatar: 'https://example.com/avatar.jpg',
      isEmailVerified: true,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
    loading: false,
  }),
}));

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

// Mock sonner toast
jest.mock('sonner', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

describe('UserProfileTabs', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders profile tabs with correct title', () => {
    renderWithProviders(<UserProfileTabs />);

    expect(screen.getByText('profile.tabs.title')).toBeInTheDocument();
  });

  it('displays all tab options', () => {
    renderWithProviders(<UserProfileTabs />);

    expect(screen.getByText('profile.tabs.personalInfo')).toBeInTheDocument();
    expect(screen.getByText('profile.tabs.orders')).toBeInTheDocument();
    expect(screen.getByText('profile.tabs.notifications')).toBeInTheDocument();
    expect(screen.getByText('profile.tabs.security')).toBeInTheDocument();
    expect(screen.getByText('profile.tabs.preferences')).toBeInTheDocument();
    expect(screen.getByText('profile.tabs.tickets')).toBeInTheDocument();
  });

  it('displays tab icons', () => {
    renderWithProviders(<UserProfileTabs />);

    // Icons should be present (we can't easily test the specific icon type)
    const tabTriggers = screen.getAllByRole('tab');
    expect(tabTriggers).toHaveLength(6);
  });

  it('defaults to personal info tab', () => {
    renderWithProviders(<UserProfileTabs />);

    expect(screen.getByText('profile.personalInfo.title')).toBeInTheDocument();
    expect(
      screen.getByText('profile.personalInfo.subtitle')
    ).toBeInTheDocument();
  });

  it('switches to orders tab when clicked', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserProfileTabs />);

    const ordersTab = screen.getByText('profile.tabs.orders');
    await user.click(ordersTab);

    expect(screen.getByText('profile.orders.title')).toBeInTheDocument();
    expect(
      screen.queryByText('profile.personalInfo.title')
    ).not.toBeInTheDocument();
  });

  it('switches to notifications tab when clicked', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserProfileTabs />);

    const notificationsTab = screen.getByText('profile.tabs.notifications');
    await user.click(notificationsTab);

    expect(screen.getByText('profile.notifications.title')).toBeInTheDocument();
    expect(
      screen.queryByText('profile.personalInfo.title')
    ).not.toBeInTheDocument();
  });

  it('switches to security tab when clicked', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserProfileTabs />);

    const securityTab = screen.getByText('profile.tabs.security');
    await user.click(securityTab);

    expect(screen.getByText('profile.security.title')).toBeInTheDocument();
    expect(
      screen.queryByText('profile.personalInfo.title')
    ).not.toBeInTheDocument();
  });

  it('switches to preferences tab when clicked', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserProfileTabs />);

    const preferencesTab = screen.getByText('profile.tabs.preferences');
    await user.click(preferencesTab);

    expect(screen.getByText('profile.preferences.title')).toBeInTheDocument();
    expect(
      screen.queryByText('profile.personalInfo.title')
    ).not.toBeInTheDocument();
  });

  it('switches to tickets tab when clicked', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserProfileTabs />);

    const ticketsTab = screen.getByText('profile.tabs.tickets');
    await user.click(ticketsTab);

    expect(screen.getByText('profile.tickets.title')).toBeInTheDocument();
    expect(
      screen.queryByText('profile.personalInfo.title')
    ).not.toBeInTheDocument();
  });

  it('displays user information in personal info tab', () => {
    renderWithProviders(<UserProfileTabs />);

    expect(screen.getByText('Test User')).toBeInTheDocument();
    expect(screen.getByText('test@example.com')).toBeInTheDocument();
    expect(
      screen.getByText('profile.personalInfo.emailVerified')
    ).toBeInTheDocument();
  });

  it('displays profile form fields', () => {
    renderWithProviders(<UserProfileTabs />);

    expect(
      screen.getByLabelText('profile.personalInfo.displayName')
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText('profile.personalInfo.email')
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText('profile.personalInfo.phone')
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText('profile.personalInfo.bio')
    ).toBeInTheDocument();
  });

  it('handles form input changes', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserProfileTabs />);

    const displayNameInput = screen.getByLabelText(
      'profile.personalInfo.displayName'
    );
    await user.type(displayNameInput, 'New Name');

    expect(displayNameInput).toHaveValue('New Name');
  });

  it('handles save button click', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserProfileTabs />);

    const saveButton = screen.getByText('profile.personalInfo.saveChanges');
    await user.click(saveButton);

    // Should show success toast
    const { toast } = require('sonner');
    expect(toast.success).toHaveBeenCalledWith('profile.personalInfo.saved');
  });

  it('displays notification preferences in notifications tab', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserProfileTabs />);

    const notificationsTab = screen.getByText('profile.tabs.notifications');
    await user.click(notificationsTab);

    expect(
      screen.getByText('profile.notifications.emailNotifications')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.notifications.pushNotifications')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.notifications.smsNotifications')
    ).toBeInTheDocument();
  });

  it('handles notification toggle changes', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserProfileTabs />);

    const notificationsTab = screen.getByText('profile.tabs.notifications');
    await user.click(notificationsTab);

    const emailToggle = screen.getByLabelText(
      'profile.notifications.emailNotifications'
    );
    await user.click(emailToggle);

    expect(emailToggle).toBeChecked();
  });

  it('displays security settings in security tab', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserProfileTabs />);

    const securityTab = screen.getByText('profile.tabs.security');
    await user.click(securityTab);

    expect(
      screen.getByText('profile.security.changePassword')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.security.twoFactorAuth')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.security.loginHistory')
    ).toBeInTheDocument();
  });

  it('handles password change form', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserProfileTabs />);

    const securityTab = screen.getByText('profile.tabs.security');
    await user.click(securityTab);

    const currentPasswordInput = screen.getByLabelText(
      'profile.security.currentPassword'
    );
    const newPasswordInput = screen.getByLabelText(
      'profile.security.newPassword'
    );
    const confirmPasswordInput = screen.getByLabelText(
      'profile.security.confirmPassword'
    );

    await user.type(currentPasswordInput, 'oldpassword');
    await user.type(newPasswordInput, 'newpassword');
    await user.type(confirmPasswordInput, 'newpassword');

    const changePasswordButton = screen.getByText(
      'profile.security.changePassword'
    );
    await user.click(changePasswordButton);

    // Should show success toast
    const { toast } = require('sonner');
    expect(toast.success).toHaveBeenCalledWith(
      'profile.security.passwordChanged'
    );
  });

  it('displays preferences in preferences tab', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserProfileTabs />);

    const preferencesTab = screen.getByText('profile.tabs.preferences');
    await user.click(preferencesTab);

    expect(
      screen.getByText('profile.preferences.language')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.preferences.timezone')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.preferences.currency')
    ).toBeInTheDocument();
  });

  it('handles language selection', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserProfileTabs />);

    const preferencesTab = screen.getByText('profile.tabs.preferences');
    await user.click(preferencesTab);

    const languageSelect = screen.getByDisplayValue(
      'profile.preferences.language'
    );
    await user.click(languageSelect);

    // Should show language options
    expect(screen.getByText('English')).toBeInTheDocument();
    expect(screen.getByText('Français')).toBeInTheDocument();
  });

  it('displays tickets in tickets tab', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserProfileTabs />);

    const ticketsTab = screen.getByText('profile.tabs.tickets');
    await user.click(ticketsTab);

    expect(screen.getByText('profile.tickets.title')).toBeInTheDocument();
    expect(screen.getByText('profile.tickets.subtitle')).toBeInTheDocument();
  });

  it('handles tab switching with keyboard navigation', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserProfileTabs />);

    // Focus on the first tab
    const firstTab = screen.getByText('profile.tabs.personalInfo');
    firstTab.focus();

    // Use arrow key to navigate to next tab
    await user.keyboard('{ArrowRight}');

    // The second tab should be focused
    const secondTab = screen.getByText('profile.tabs.orders');
    expect(secondTab).toHaveFocus();
  });

  it('maintains tab state when switching between tabs', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserProfileTabs />);

    // Switch to orders tab
    const ordersTab = screen.getByText('profile.tabs.orders');
    await user.click(ordersTab);
    expect(screen.getByText('profile.orders.title')).toBeInTheDocument();

    // Switch to notifications tab
    const notificationsTab = screen.getByText('profile.tabs.notifications');
    await user.click(notificationsTab);
    expect(screen.getByText('profile.notifications.title')).toBeInTheDocument();

    // Switch back to orders tab
    await user.click(ordersTab);
    expect(screen.getByText('profile.orders.title')).toBeInTheDocument();
  });

  it('applies correct CSS classes to tabs container', () => {
    renderWithProviders(<UserProfileTabs />);

    const tabList = screen.getByRole('tablist');
    expect(tabList).toHaveClass('grid', 'w-full', 'grid-cols-6');
  });

  it('applies correct CSS classes to tab content', () => {
    renderWithProviders(<UserProfileTabs />);

    const tabContent = screen
      .getByText('profile.personalInfo.title')
      .closest('[data-state]');
    expect(tabContent).toHaveClass('space-y-6');
  });

  it('handles form validation errors', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserProfileTabs />);

    // Clear required field
    const displayNameInput = screen.getByLabelText(
      'profile.personalInfo.displayName'
    );
    await user.clear(displayNameInput);

    const saveButton = screen.getByText('profile.personalInfo.saveChanges');
    await user.click(saveButton);

    // Should show validation error
    expect(
      screen.getByText('profile.personalInfo.displayNameRequired')
    ).toBeInTheDocument();
  });

  it('handles loading state during save', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserProfileTabs />);

    const saveButton = screen.getByText('profile.personalInfo.saveChanges');
    await user.click(saveButton);

    // Should show loading state
    expect(screen.getByText('profile.personalInfo.saving')).toBeInTheDocument();
    expect(saveButton).toBeDisabled();
  });

  it('handles no user state', () => {
    const { useAuth } = require('@/lib/contexts/AuthContext');
    useAuth.mockReturnValue({
      user: null,
      loading: false,
    });

    renderWithProviders(<UserProfileTabs />);

    // Should not render when no user
    expect(screen.queryByText('profile.tabs.title')).not.toBeInTheDocument();
  });

  it('handles user loading state', () => {
    const { useAuth } = require('@/lib/contexts/AuthContext');
    useAuth.mockReturnValue({
      user: null,
      loading: true,
    });

    renderWithProviders(<UserProfileTabs />);

    // Should show loading state
    expect(screen.getByText('profile.loading')).toBeInTheDocument();
  });

  it('displays user avatar', () => {
    renderWithProviders(<UserProfileTabs />);

    const avatar = screen.getByRole('img');
    expect(avatar).toHaveAttribute('src', 'https://example.com/avatar.jpg');
    expect(avatar).toHaveAttribute('alt', 'Test User');
  });

  it('displays user role badge', () => {
    renderWithProviders(<UserProfileTabs />);

    expect(screen.getByText('USER')).toBeInTheDocument();
  });

  it('handles bio textarea changes', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserProfileTabs />);

    const bioTextarea = screen.getByLabelText('profile.personalInfo.bio');
    await user.type(bioTextarea, 'This is my bio');

    expect(bioTextarea).toHaveValue('This is my bio');
  });

  it('handles phone number input changes', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserProfileTabs />);

    const phoneInput = screen.getByLabelText('profile.personalInfo.phone');
    await user.type(phoneInput, '+237123456789');

    expect(phoneInput).toHaveValue('+237123456789');
  });
});
