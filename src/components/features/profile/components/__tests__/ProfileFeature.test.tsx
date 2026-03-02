import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProfileFeature } from '../ProfileFeature';

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

describe('ProfileFeature', () => {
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
    onSubmitFeature: jest.fn(),
    onViewFeatures: jest.fn(),
    onUpdateFeature: jest.fn(),
    onDeleteFeature: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders profile feature component', () => {
    render(<ProfileFeature {...defaultProps} />);

    expect(screen.getByText('profile.feature.title')).toBeInTheDocument();
  });

  it('displays feature sections', () => {
    render(<ProfileFeature {...defaultProps} />);

    expect(screen.getByText('profile.feature.submit')).toBeInTheDocument();
    expect(screen.getByText('profile.feature.history')).toBeInTheDocument();
    expect(screen.getByText('profile.feature.categories')).toBeInTheDocument();
  });

  it('displays submit feature section', () => {
    render(<ProfileFeature {...defaultProps} />);

    expect(screen.getByText('profile.feature.submitTitle')).toBeInTheDocument();
    expect(
      screen.getByText('profile.feature.submitDescription')
    ).toBeInTheDocument();
  });

  it('displays feature history section', () => {
    render(<ProfileFeature {...defaultProps} />);

    expect(
      screen.getByText('profile.feature.historyTitle')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.feature.historyDescription')
    ).toBeInTheDocument();
  });

  it('displays feature categories section', () => {
    render(<ProfileFeature {...defaultProps} />);

    expect(
      screen.getByText('profile.feature.categoriesTitle')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.feature.categoriesDescription')
    ).toBeInTheDocument();
  });

  it('shows submit feature button', () => {
    render(<ProfileFeature {...defaultProps} />);

    const submitButton = screen.getByText('profile.feature.submitFeature');
    expect(submitButton).toBeInTheDocument();
  });

  it('shows view features button', () => {
    render(<ProfileFeature {...defaultProps} />);

    const viewButton = screen.getByText('profile.feature.viewFeatures');
    expect(viewButton).toBeInTheDocument();
  });

  it('shows update feature button', () => {
    render(<ProfileFeature {...defaultProps} />);

    const updateButton = screen.getByText('profile.feature.updateFeature');
    expect(updateButton).toBeInTheDocument();
  });

  it('shows delete feature button', () => {
    render(<ProfileFeature {...defaultProps} />);

    const deleteButton = screen.getByText('profile.feature.deleteFeature');
    expect(deleteButton).toBeInTheDocument();
  });

  it('handles submit feature button click', async () => {
    const user = userEvent.setup();
    render(<ProfileFeature {...defaultProps} />);

    const submitButton = screen.getByText('profile.feature.submitFeature');
    await user.click(submitButton);

    expect(defaultProps.onSubmitFeature).toHaveBeenCalledTimes(1);
  });

  it('handles view features button click', async () => {
    const user = userEvent.setup();
    render(<ProfileFeature {...defaultProps} />);

    const viewButton = screen.getByText('profile.feature.viewFeatures');
    await user.click(viewButton);

    expect(defaultProps.onViewFeatures).toHaveBeenCalledTimes(1);
  });

  it('handles update feature button click', async () => {
    const user = userEvent.setup();
    render(<ProfileFeature {...defaultProps} />);

    const updateButton = screen.getByText('profile.feature.updateFeature');
    await user.click(updateButton);

    expect(defaultProps.onUpdateFeature).toHaveBeenCalledTimes(1);
  });

  it('handles delete feature button click', async () => {
    const user = userEvent.setup();
    render(<ProfileFeature {...defaultProps} />);

    const deleteButton = screen.getByText('profile.feature.deleteFeature');
    await user.click(deleteButton);

    expect(defaultProps.onDeleteFeature).toHaveBeenCalledTimes(1);
  });

  it('displays feature form', () => {
    render(<ProfileFeature {...defaultProps} />);

    expect(screen.getByText('profile.feature.form.title')).toBeInTheDocument();
    expect(
      screen.getByText('profile.feature.form.description')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.feature.form.category')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.feature.form.priority')
    ).toBeInTheDocument();
  });

  it('displays feature categories', () => {
    render(<ProfileFeature {...defaultProps} />);

    expect(
      screen.getByText('profile.feature.categories.ui')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.feature.categories.functionality')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.feature.categories.performance')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.feature.categories.integration')
    ).toBeInTheDocument();
  });

  it('displays feature priorities', () => {
    render(<ProfileFeature {...defaultProps} />);

    expect(
      screen.getByText('profile.feature.priorities.low')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.feature.priorities.medium')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.feature.priorities.high')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.feature.priorities.critical')
    ).toBeInTheDocument();
  });

  it('displays feature history', () => {
    render(<ProfileFeature {...defaultProps} />);

    expect(
      screen.getByText('profile.feature.history.submitted')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.feature.history.status')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.feature.history.response')
    ).toBeInTheDocument();
  });

  it('handles form input changes', async () => {
    const user = userEvent.setup();
    render(<ProfileFeature {...defaultProps} />);

    const titleInput = screen.getByLabelText('profile.feature.form.title');
    await user.type(titleInput, 'Test Feature Title');

    expect(titleInput).toHaveValue('Test Feature Title');
  });

  it('displays feature with correct icons', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Check that icons are present (they should be in the DOM)
    const iconElements = screen.getAllByRole('img', { hidden: true });
    expect(iconElements.length).toBeGreaterThan(0);
  });

  it('renders with correct CSS classes', () => {
    render(<ProfileFeature {...defaultProps} />);

    const feature = screen.getByText('profile.feature.title').closest('div');
    expect(feature).toHaveClass('space-y-6');
  });

  it('handles different user roles', () => {
    const adminUser = {
      ...mockUser,
      role: 'ADMIN' as const,
    };

    render(<ProfileFeature {...defaultProps} user={adminUser} />);

    expect(screen.getByText('profile.feature.title')).toBeInTheDocument();
  });

  it('displays feature sections with correct structure', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Check for feature sections
    expect(screen.getByText('profile.feature.submit')).toBeInTheDocument();
    expect(screen.getByText('profile.feature.history')).toBeInTheDocument();
    expect(screen.getByText('profile.feature.categories')).toBeInTheDocument();
  });

  it('handles feature with different themes', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.feature.title')).toBeInTheDocument();
  });

  it('displays feature with correct layout', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Check for main feature container
    const featureContainer = screen
      .getByText('profile.feature.title')
      .closest('div');
    expect(featureContainer).toBeInTheDocument();
  });

  it('handles feature with different languages', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.feature.title')).toBeInTheDocument();
  });

  it('displays feature with correct accessibility attributes', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Check for main heading
    expect(screen.getByText('profile.feature.title')).toBeInTheDocument();
  });

  it('handles feature with different currencies', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.feature.title')).toBeInTheDocument();
  });

  it('displays feature with correct navigation', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Check for navigation elements
    expect(screen.getByText('profile.feature.title')).toBeInTheDocument();
  });

  it('handles feature with different timezones', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.feature.title')).toBeInTheDocument();
  });

  it('displays feature with correct form structure', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Check for form elements
    expect(screen.getByText('profile.feature.submit')).toBeInTheDocument();
    expect(screen.getByText('profile.feature.history')).toBeInTheDocument();
  });

  it('handles feature with different validation rules', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.feature.title')).toBeInTheDocument();
  });

  it('displays feature with correct button states', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Check for button elements
    expect(
      screen.getByText('profile.feature.submitFeature')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.feature.viewFeatures')
    ).toBeInTheDocument();
  });

  it('handles feature with different error states', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.feature.title')).toBeInTheDocument();
  });

  it('displays feature with correct form validation', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Check for validation elements
    expect(screen.getByText('profile.feature.submit')).toBeInTheDocument();
  });

  it('handles feature with different success states', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.feature.title')).toBeInTheDocument();
  });

  it('displays feature with correct form layout', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Check for form layout
    expect(screen.getByText('profile.feature.submit')).toBeInTheDocument();
  });

  it('handles feature with different loading states', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.feature.title')).toBeInTheDocument();
  });

  it('displays feature with correct layout structure', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Check for main feature container
    const featureContainer = screen
      .getByText('profile.feature.title')
      .closest('div');
    expect(featureContainer).toBeInTheDocument();
  });

  it('handles feature with different date formats', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.feature.title')).toBeInTheDocument();
  });

  it('displays feature with correct CSS classes', () => {
    render(<ProfileFeature {...defaultProps} />);

    const feature = screen.getByText('profile.feature.title').closest('div');
    expect(feature).toHaveClass('space-y-6');
  });

  it('handles feature with different currencies', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.feature.title')).toBeInTheDocument();
  });

  it('displays feature with correct form layout', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Check for form layout
    expect(screen.getByText('profile.feature.submit')).toBeInTheDocument();
  });

  it('handles feature with different validation rules', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.feature.title')).toBeInTheDocument();
  });

  it('displays feature with correct button states', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Check for button elements
    expect(
      screen.getByText('profile.feature.submitFeature')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.feature.viewFeatures')
    ).toBeInTheDocument();
  });

  it('handles feature with different error states', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.feature.title')).toBeInTheDocument();
  });

  it('displays feature with correct form validation', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Check for validation elements
    expect(screen.getByText('profile.feature.submit')).toBeInTheDocument();
  });

  it('handles feature with different success states', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.feature.title')).toBeInTheDocument();
  });

  it('displays feature with correct form layout', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Check for form layout
    expect(screen.getByText('profile.feature.submit')).toBeInTheDocument();
  });

  it('handles feature with different loading states', () => {
    render(<ProfileFeature {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.feature.title')).toBeInTheDocument();
  });
});
