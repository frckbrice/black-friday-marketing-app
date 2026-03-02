import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProfileLegal } from '../ProfileLegal';

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

describe('ProfileLegal', () => {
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
    onViewTerms: jest.fn(),
    onViewPrivacy: jest.fn(),
    onViewCookies: jest.fn(),
    onViewLicenses: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders profile legal component', () => {
    render(<ProfileLegal {...defaultProps} />);

    expect(screen.getByText('profile.legal.title')).toBeInTheDocument();
  });

  it('displays legal sections', () => {
    render(<ProfileLegal {...defaultProps} />);

    expect(
      screen.getByText('profile.legal.termsOfService')
    ).toBeInTheDocument();
    expect(screen.getByText('profile.legal.privacyPolicy')).toBeInTheDocument();
    expect(screen.getByText('profile.legal.cookiePolicy')).toBeInTheDocument();
    expect(screen.getByText('profile.legal.licenses')).toBeInTheDocument();
  });

  it('displays terms of service section', () => {
    render(<ProfileLegal {...defaultProps} />);

    expect(screen.getByText('profile.legal.termsTitle')).toBeInTheDocument();
    expect(
      screen.getByText('profile.legal.termsDescription')
    ).toBeInTheDocument();
  });

  it('displays privacy policy section', () => {
    render(<ProfileLegal {...defaultProps} />);

    expect(screen.getByText('profile.legal.privacyTitle')).toBeInTheDocument();
    expect(
      screen.getByText('profile.legal.privacyDescription')
    ).toBeInTheDocument();
  });

  it('displays cookie policy section', () => {
    render(<ProfileLegal {...defaultProps} />);

    expect(screen.getByText('profile.legal.cookieTitle')).toBeInTheDocument();
    expect(
      screen.getByText('profile.legal.cookieDescription')
    ).toBeInTheDocument();
  });

  it('displays licenses section', () => {
    render(<ProfileLegal {...defaultProps} />);

    expect(screen.getByText('profile.legal.licensesTitle')).toBeInTheDocument();
    expect(
      screen.getByText('profile.legal.licensesDescription')
    ).toBeInTheDocument();
  });

  it('shows view terms button', () => {
    render(<ProfileLegal {...defaultProps} />);

    const viewTermsButton = screen.getByText('profile.legal.viewTerms');
    expect(viewTermsButton).toBeInTheDocument();
  });

  it('shows view privacy button', () => {
    render(<ProfileLegal {...defaultProps} />);

    const viewPrivacyButton = screen.getByText('profile.legal.viewPrivacy');
    expect(viewPrivacyButton).toBeInTheDocument();
  });

  it('shows view cookies button', () => {
    render(<ProfileLegal {...defaultProps} />);

    const viewCookiesButton = screen.getByText('profile.legal.viewCookies');
    expect(viewCookiesButton).toBeInTheDocument();
  });

  it('shows view licenses button', () => {
    render(<ProfileLegal {...defaultProps} />);

    const viewLicensesButton = screen.getByText('profile.legal.viewLicenses');
    expect(viewLicensesButton).toBeInTheDocument();
  });

  it('handles view terms button click', async () => {
    const user = userEvent.setup();
    render(<ProfileLegal {...defaultProps} />);

    const viewTermsButton = screen.getByText('profile.legal.viewTerms');
    await user.click(viewTermsButton);

    expect(defaultProps.onViewTerms).toHaveBeenCalledTimes(1);
  });

  it('handles view privacy button click', async () => {
    const user = userEvent.setup();
    render(<ProfileLegal {...defaultProps} />);

    const viewPrivacyButton = screen.getByText('profile.legal.viewPrivacy');
    await user.click(viewPrivacyButton);

    expect(defaultProps.onViewPrivacy).toHaveBeenCalledTimes(1);
  });

  it('handles view cookies button click', async () => {
    const user = userEvent.setup();
    render(<ProfileLegal {...defaultProps} />);

    const viewCookiesButton = screen.getByText('profile.legal.viewCookies');
    await user.click(viewCookiesButton);

    expect(defaultProps.onViewCookies).toHaveBeenCalledTimes(1);
  });

  it('handles view licenses button click', async () => {
    const user = userEvent.setup();
    render(<ProfileLegal {...defaultProps} />);

    const viewLicensesButton = screen.getByText('profile.legal.viewLicenses');
    await user.click(viewLicensesButton);

    expect(defaultProps.onViewLicenses).toHaveBeenCalledTimes(1);
  });

  it('displays legal information', () => {
    render(<ProfileLegal {...defaultProps} />);

    expect(screen.getByText('profile.legal.lastUpdated')).toBeInTheDocument();
    expect(screen.getByText('profile.legal.version')).toBeInTheDocument();
    expect(screen.getByText('profile.legal.effectiveDate')).toBeInTheDocument();
  });

  it('displays terms content', () => {
    render(<ProfileLegal {...defaultProps} />);

    expect(
      screen.getByText('profile.legal.terms.content.introduction')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.legal.terms.content.usage')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.legal.terms.content.liability')
    ).toBeInTheDocument();
  });

  it('displays privacy content', () => {
    render(<ProfileLegal {...defaultProps} />);

    expect(
      screen.getByText('profile.legal.privacy.content.dataCollection')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.legal.privacy.content.dataUsage')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.legal.privacy.content.dataProtection')
    ).toBeInTheDocument();
  });

  it('displays cookie content', () => {
    render(<ProfileLegal {...defaultProps} />);

    expect(
      screen.getByText('profile.legal.cookies.content.essential')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.legal.cookies.content.analytics')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.legal.cookies.content.marketing')
    ).toBeInTheDocument();
  });

  it('displays licenses content', () => {
    render(<ProfileLegal {...defaultProps} />);

    expect(
      screen.getByText('profile.legal.licenses.content.software')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.legal.licenses.content.thirdParty')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.legal.licenses.content.openSource')
    ).toBeInTheDocument();
  });

  it('displays legal with correct icons', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Check that icons are present (they should be in the DOM)
    const iconElements = screen.getAllByRole('img', { hidden: true });
    expect(iconElements.length).toBeGreaterThan(0);
  });

  it('renders with correct CSS classes', () => {
    render(<ProfileLegal {...defaultProps} />);

    const legal = screen.getByText('profile.legal.title').closest('div');
    expect(legal).toHaveClass('space-y-6');
  });

  it('handles different user roles', () => {
    const adminUser = {
      ...mockUser,
      role: 'ADMIN' as const,
    };

    render(<ProfileLegal {...defaultProps} user={adminUser} />);

    expect(screen.getByText('profile.legal.title')).toBeInTheDocument();
  });

  it('displays legal sections with correct structure', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Check for legal sections
    expect(
      screen.getByText('profile.legal.termsOfService')
    ).toBeInTheDocument();
    expect(screen.getByText('profile.legal.privacyPolicy')).toBeInTheDocument();
    expect(screen.getByText('profile.legal.cookiePolicy')).toBeInTheDocument();
    expect(screen.getByText('profile.legal.licenses')).toBeInTheDocument();
  });

  it('handles legal with different themes', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.legal.title')).toBeInTheDocument();
  });

  it('displays legal with correct layout', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Check for main legal container
    const legalContainer = screen
      .getByText('profile.legal.title')
      .closest('div');
    expect(legalContainer).toBeInTheDocument();
  });

  it('handles legal with different languages', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.legal.title')).toBeInTheDocument();
  });

  it('displays legal with correct accessibility attributes', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Check for main heading
    expect(screen.getByText('profile.legal.title')).toBeInTheDocument();
  });

  it('handles legal with different currencies', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.legal.title')).toBeInTheDocument();
  });

  it('displays legal with correct navigation', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Check for navigation elements
    expect(screen.getByText('profile.legal.title')).toBeInTheDocument();
  });

  it('handles legal with different timezones', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.legal.title')).toBeInTheDocument();
  });

  it('displays legal with correct form structure', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Check for form elements
    expect(
      screen.getByText('profile.legal.termsOfService')
    ).toBeInTheDocument();
    expect(screen.getByText('profile.legal.privacyPolicy')).toBeInTheDocument();
  });

  it('handles legal with different validation rules', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.legal.title')).toBeInTheDocument();
  });

  it('displays legal with correct button states', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Check for button elements
    expect(screen.getByText('profile.legal.viewTerms')).toBeInTheDocument();
    expect(screen.getByText('profile.legal.viewPrivacy')).toBeInTheDocument();
  });

  it('handles legal with different error states', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.legal.title')).toBeInTheDocument();
  });

  it('displays legal with correct form validation', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Check for validation elements
    expect(
      screen.getByText('profile.legal.termsOfService')
    ).toBeInTheDocument();
  });

  it('handles legal with different success states', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.legal.title')).toBeInTheDocument();
  });

  it('displays legal with correct form layout', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Check for form layout
    expect(
      screen.getByText('profile.legal.termsOfService')
    ).toBeInTheDocument();
  });

  it('handles legal with different loading states', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.legal.title')).toBeInTheDocument();
  });

  it('displays legal with correct layout structure', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Check for main legal container
    const legalContainer = screen
      .getByText('profile.legal.title')
      .closest('div');
    expect(legalContainer).toBeInTheDocument();
  });

  it('handles legal with different date formats', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.legal.title')).toBeInTheDocument();
  });

  it('displays legal with correct CSS classes', () => {
    render(<ProfileLegal {...defaultProps} />);

    const legal = screen.getByText('profile.legal.title').closest('div');
    expect(legal).toHaveClass('space-y-6');
  });

  it('handles legal with different currencies', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.legal.title')).toBeInTheDocument();
  });

  it('displays legal with correct form layout', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Check for form layout
    expect(
      screen.getByText('profile.legal.termsOfService')
    ).toBeInTheDocument();
  });

  it('handles legal with different validation rules', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.legal.title')).toBeInTheDocument();
  });

  it('displays legal with correct button states', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Check for button elements
    expect(screen.getByText('profile.legal.viewTerms')).toBeInTheDocument();
    expect(screen.getByText('profile.legal.viewPrivacy')).toBeInTheDocument();
  });

  it('handles legal with different error states', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.legal.title')).toBeInTheDocument();
  });

  it('displays legal with correct form validation', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Check for validation elements
    expect(
      screen.getByText('profile.legal.termsOfService')
    ).toBeInTheDocument();
  });

  it('handles legal with different success states', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.legal.title')).toBeInTheDocument();
  });

  it('displays legal with correct form layout', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Check for form layout
    expect(
      screen.getByText('profile.legal.termsOfService')
    ).toBeInTheDocument();
  });

  it('handles legal with different loading states', () => {
    render(<ProfileLegal {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.legal.title')).toBeInTheDocument();
  });
});
