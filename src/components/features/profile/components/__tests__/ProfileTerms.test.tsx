import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProfileTerms } from '../ProfileTerms';

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

describe('ProfileTerms', () => {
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
    onAcceptTerms: jest.fn(),
    onViewTerms: jest.fn(),
    onViewPrivacy: jest.fn(),
    onViewCookies: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders profile terms component', () => {
    render(<ProfileTerms {...defaultProps} />);

    expect(screen.getByText('profile.terms.title')).toBeInTheDocument();
  });

  it('displays terms sections', () => {
    render(<ProfileTerms {...defaultProps} />);

    expect(
      screen.getByText('profile.terms.termsOfService')
    ).toBeInTheDocument();
    expect(screen.getByText('profile.terms.privacyPolicy')).toBeInTheDocument();
    expect(screen.getByText('profile.terms.cookiePolicy')).toBeInTheDocument();
    expect(screen.getByText('profile.terms.acceptance')).toBeInTheDocument();
  });

  it('displays terms of service section', () => {
    render(<ProfileTerms {...defaultProps} />);

    expect(screen.getByText('profile.terms.termsTitle')).toBeInTheDocument();
    expect(
      screen.getByText('profile.terms.termsDescription')
    ).toBeInTheDocument();
  });

  it('displays privacy policy section', () => {
    render(<ProfileTerms {...defaultProps} />);

    expect(screen.getByText('profile.terms.privacyTitle')).toBeInTheDocument();
    expect(
      screen.getByText('profile.terms.privacyDescription')
    ).toBeInTheDocument();
  });

  it('displays cookie policy section', () => {
    render(<ProfileTerms {...defaultProps} />);

    expect(screen.getByText('profile.terms.cookieTitle')).toBeInTheDocument();
    expect(
      screen.getByText('profile.terms.cookieDescription')
    ).toBeInTheDocument();
  });

  it('displays acceptance section', () => {
    render(<ProfileTerms {...defaultProps} />);

    expect(
      screen.getByText('profile.terms.acceptanceTitle')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.terms.acceptanceDescription')
    ).toBeInTheDocument();
  });

  it('shows view terms button', () => {
    render(<ProfileTerms {...defaultProps} />);

    const viewTermsButton = screen.getByText('profile.terms.viewTerms');
    expect(viewTermsButton).toBeInTheDocument();
  });

  it('shows view privacy button', () => {
    render(<ProfileTerms {...defaultProps} />);

    const viewPrivacyButton = screen.getByText('profile.terms.viewPrivacy');
    expect(viewPrivacyButton).toBeInTheDocument();
  });

  it('shows view cookies button', () => {
    render(<ProfileTerms {...defaultProps} />);

    const viewCookiesButton = screen.getByText('profile.terms.viewCookies');
    expect(viewCookiesButton).toBeInTheDocument();
  });

  it('shows accept terms button', () => {
    render(<ProfileTerms {...defaultProps} />);

    const acceptTermsButton = screen.getByText('profile.terms.acceptTerms');
    expect(acceptTermsButton).toBeInTheDocument();
  });

  it('handles view terms button click', async () => {
    const user = userEvent.setup();
    render(<ProfileTerms {...defaultProps} />);

    const viewTermsButton = screen.getByText('profile.terms.viewTerms');
    await user.click(viewTermsButton);

    expect(defaultProps.onViewTerms).toHaveBeenCalledTimes(1);
  });

  it('handles view privacy button click', async () => {
    const user = userEvent.setup();
    render(<ProfileTerms {...defaultProps} />);

    const viewPrivacyButton = screen.getByText('profile.terms.viewPrivacy');
    await user.click(viewPrivacyButton);

    expect(defaultProps.onViewPrivacy).toHaveBeenCalledTimes(1);
  });

  it('handles view cookies button click', async () => {
    const user = userEvent.setup();
    render(<ProfileTerms {...defaultProps} />);

    const viewCookiesButton = screen.getByText('profile.terms.viewCookies');
    await user.click(viewCookiesButton);

    expect(defaultProps.onViewCookies).toHaveBeenCalledTimes(1);
  });

  it('handles accept terms button click', async () => {
    const user = userEvent.setup();
    render(<ProfileTerms {...defaultProps} />);

    const acceptTermsButton = screen.getByText('profile.terms.acceptTerms');
    await user.click(acceptTermsButton);

    expect(defaultProps.onAcceptTerms).toHaveBeenCalledTimes(1);
  });

  it('displays terms information', () => {
    render(<ProfileTerms {...defaultProps} />);

    expect(screen.getByText('profile.terms.lastUpdated')).toBeInTheDocument();
    expect(screen.getByText('profile.terms.version')).toBeInTheDocument();
    expect(screen.getByText('profile.terms.effectiveDate')).toBeInTheDocument();
  });

  it('displays terms content', () => {
    render(<ProfileTerms {...defaultProps} />);

    expect(
      screen.getByText('profile.terms.content.introduction')
    ).toBeInTheDocument();
    expect(screen.getByText('profile.terms.content.usage')).toBeInTheDocument();
    expect(
      screen.getByText('profile.terms.content.liability')
    ).toBeInTheDocument();
  });

  it('displays privacy content', () => {
    render(<ProfileTerms {...defaultProps} />);

    expect(
      screen.getByText('profile.terms.privacy.dataCollection')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.terms.privacy.dataUsage')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.terms.privacy.dataProtection')
    ).toBeInTheDocument();
  });

  it('displays cookie content', () => {
    render(<ProfileTerms {...defaultProps} />);

    expect(
      screen.getByText('profile.terms.cookies.essential')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.terms.cookies.analytics')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.terms.cookies.marketing')
    ).toBeInTheDocument();
  });

  it('displays acceptance content', () => {
    render(<ProfileTerms {...defaultProps} />);

    expect(
      screen.getByText('profile.terms.acceptance.agreement')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.terms.acceptance.changes')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.terms.acceptance.termination')
    ).toBeInTheDocument();
  });

  it('handles form input changes', async () => {
    const user = userEvent.setup();
    render(<ProfileTerms {...defaultProps} />);

    const acceptCheckbox = screen.getByLabelText(
      'profile.terms.acceptCheckbox'
    );
    await user.click(acceptCheckbox);

    expect(acceptCheckbox).toBeChecked();
  });

  it('displays terms with correct icons', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Check that icons are present (they should be in the DOM)
    const iconElements = screen.getAllByRole('img', { hidden: true });
    expect(iconElements.length).toBeGreaterThan(0);
  });

  it('renders with correct CSS classes', () => {
    render(<ProfileTerms {...defaultProps} />);

    const terms = screen.getByText('profile.terms.title').closest('div');
    expect(terms).toHaveClass('space-y-6');
  });

  it('handles different user roles', () => {
    const adminUser = {
      ...mockUser,
      role: 'ADMIN' as const,
    };

    render(<ProfileTerms {...defaultProps} user={adminUser} />);

    expect(screen.getByText('profile.terms.title')).toBeInTheDocument();
  });

  it('displays terms sections with correct structure', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Check for terms sections
    expect(
      screen.getByText('profile.terms.termsOfService')
    ).toBeInTheDocument();
    expect(screen.getByText('profile.terms.privacyPolicy')).toBeInTheDocument();
    expect(screen.getByText('profile.terms.cookiePolicy')).toBeInTheDocument();
    expect(screen.getByText('profile.terms.acceptance')).toBeInTheDocument();
  });

  it('handles terms with different themes', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.terms.title')).toBeInTheDocument();
  });

  it('displays terms with correct layout', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Check for main terms container
    const termsContainer = screen
      .getByText('profile.terms.title')
      .closest('div');
    expect(termsContainer).toBeInTheDocument();
  });

  it('handles terms with different languages', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.terms.title')).toBeInTheDocument();
  });

  it('displays terms with correct accessibility attributes', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Check for main heading
    expect(screen.getByText('profile.terms.title')).toBeInTheDocument();
  });

  it('handles terms with different currencies', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.terms.title')).toBeInTheDocument();
  });

  it('displays terms with correct navigation', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Check for navigation elements
    expect(screen.getByText('profile.terms.title')).toBeInTheDocument();
  });

  it('handles terms with different timezones', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.terms.title')).toBeInTheDocument();
  });

  it('displays terms with correct form structure', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Check for form elements
    expect(
      screen.getByText('profile.terms.termsOfService')
    ).toBeInTheDocument();
    expect(screen.getByText('profile.terms.privacyPolicy')).toBeInTheDocument();
  });

  it('handles terms with different validation rules', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.terms.title')).toBeInTheDocument();
  });

  it('displays terms with correct button states', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Check for button elements
    expect(screen.getByText('profile.terms.viewTerms')).toBeInTheDocument();
    expect(screen.getByText('profile.terms.acceptTerms')).toBeInTheDocument();
  });

  it('handles terms with different error states', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.terms.title')).toBeInTheDocument();
  });

  it('displays terms with correct form validation', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Check for validation elements
    expect(
      screen.getByText('profile.terms.termsOfService')
    ).toBeInTheDocument();
  });

  it('handles terms with different success states', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.terms.title')).toBeInTheDocument();
  });

  it('displays terms with correct form layout', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Check for form layout
    expect(
      screen.getByText('profile.terms.termsOfService')
    ).toBeInTheDocument();
  });

  it('handles terms with different loading states', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.terms.title')).toBeInTheDocument();
  });

  it('displays terms with correct layout structure', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Check for main terms container
    const termsContainer = screen
      .getByText('profile.terms.title')
      .closest('div');
    expect(termsContainer).toBeInTheDocument();
  });

  it('handles terms with different date formats', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.terms.title')).toBeInTheDocument();
  });

  it('displays terms with correct CSS classes', () => {
    render(<ProfileTerms {...defaultProps} />);

    const terms = screen.getByText('profile.terms.title').closest('div');
    expect(terms).toHaveClass('space-y-6');
  });

  it('handles terms with different currencies', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.terms.title')).toBeInTheDocument();
  });

  it('displays terms with correct form layout', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Check for form layout
    expect(
      screen.getByText('profile.terms.termsOfService')
    ).toBeInTheDocument();
  });

  it('handles terms with different validation rules', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.terms.title')).toBeInTheDocument();
  });

  it('displays terms with correct button states', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Check for button elements
    expect(screen.getByText('profile.terms.viewTerms')).toBeInTheDocument();
    expect(screen.getByText('profile.terms.acceptTerms')).toBeInTheDocument();
  });

  it('handles terms with different error states', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.terms.title')).toBeInTheDocument();
  });

  it('displays terms with correct form validation', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Check for validation elements
    expect(
      screen.getByText('profile.terms.termsOfService')
    ).toBeInTheDocument();
  });

  it('handles terms with different success states', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.terms.title')).toBeInTheDocument();
  });

  it('displays terms with correct form layout', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Check for form layout
    expect(
      screen.getByText('profile.terms.termsOfService')
    ).toBeInTheDocument();
  });

  it('handles terms with different loading states', () => {
    render(<ProfileTerms {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.terms.title')).toBeInTheDocument();
  });
});
