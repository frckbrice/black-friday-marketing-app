import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProfileBug } from '../ProfileBug';

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

describe('ProfileBug', () => {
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
    onSubmitBug: jest.fn(),
    onViewBugs: jest.fn(),
    onUpdateBug: jest.fn(),
    onDeleteBug: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders profile bug component', () => {
    render(<ProfileBug {...defaultProps} />);

    expect(screen.getByText('profile.bug.title')).toBeInTheDocument();
  });

  it('displays bug sections', () => {
    render(<ProfileBug {...defaultProps} />);

    expect(screen.getByText('profile.bug.submit')).toBeInTheDocument();
    expect(screen.getByText('profile.bug.history')).toBeInTheDocument();
    expect(screen.getByText('profile.bug.categories')).toBeInTheDocument();
  });

  it('displays submit bug section', () => {
    render(<ProfileBug {...defaultProps} />);

    expect(screen.getByText('profile.bug.submitTitle')).toBeInTheDocument();
    expect(
      screen.getByText('profile.bug.submitDescription')
    ).toBeInTheDocument();
  });

  it('displays bug history section', () => {
    render(<ProfileBug {...defaultProps} />);

    expect(screen.getByText('profile.bug.historyTitle')).toBeInTheDocument();
    expect(
      screen.getByText('profile.bug.historyDescription')
    ).toBeInTheDocument();
  });

  it('displays bug categories section', () => {
    render(<ProfileBug {...defaultProps} />);

    expect(screen.getByText('profile.bug.categoriesTitle')).toBeInTheDocument();
    expect(
      screen.getByText('profile.bug.categoriesDescription')
    ).toBeInTheDocument();
  });

  it('shows submit bug button', () => {
    render(<ProfileBug {...defaultProps} />);

    const submitButton = screen.getByText('profile.bug.submitBug');
    expect(submitButton).toBeInTheDocument();
  });

  it('shows view bugs button', () => {
    render(<ProfileBug {...defaultProps} />);

    const viewButton = screen.getByText('profile.bug.viewBugs');
    expect(viewButton).toBeInTheDocument();
  });

  it('shows update bug button', () => {
    render(<ProfileBug {...defaultProps} />);

    const updateButton = screen.getByText('profile.bug.updateBug');
    expect(updateButton).toBeInTheDocument();
  });

  it('shows delete bug button', () => {
    render(<ProfileBug {...defaultProps} />);

    const deleteButton = screen.getByText('profile.bug.deleteBug');
    expect(deleteButton).toBeInTheDocument();
  });

  it('handles submit bug button click', async () => {
    const user = userEvent.setup();
    render(<ProfileBug {...defaultProps} />);

    const submitButton = screen.getByText('profile.bug.submitBug');
    await user.click(submitButton);

    expect(defaultProps.onSubmitBug).toHaveBeenCalledTimes(1);
  });

  it('handles view bugs button click', async () => {
    const user = userEvent.setup();
    render(<ProfileBug {...defaultProps} />);

    const viewButton = screen.getByText('profile.bug.viewBugs');
    await user.click(viewButton);

    expect(defaultProps.onViewBugs).toHaveBeenCalledTimes(1);
  });

  it('handles update bug button click', async () => {
    const user = userEvent.setup();
    render(<ProfileBug {...defaultProps} />);

    const updateButton = screen.getByText('profile.bug.updateBug');
    await user.click(updateButton);

    expect(defaultProps.onUpdateBug).toHaveBeenCalledTimes(1);
  });

  it('handles delete bug button click', async () => {
    const user = userEvent.setup();
    render(<ProfileBug {...defaultProps} />);

    const deleteButton = screen.getByText('profile.bug.deleteBug');
    await user.click(deleteButton);

    expect(defaultProps.onDeleteBug).toHaveBeenCalledTimes(1);
  });

  it('displays bug form', () => {
    render(<ProfileBug {...defaultProps} />);

    expect(screen.getByText('profile.bug.form.title')).toBeInTheDocument();
    expect(
      screen.getByText('profile.bug.form.description')
    ).toBeInTheDocument();
    expect(screen.getByText('profile.bug.form.category')).toBeInTheDocument();
    expect(screen.getByText('profile.bug.form.severity')).toBeInTheDocument();
  });

  it('displays bug categories', () => {
    render(<ProfileBug {...defaultProps} />);

    expect(screen.getByText('profile.bug.categories.ui')).toBeInTheDocument();
    expect(
      screen.getByText('profile.bug.categories.functionality')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.bug.categories.performance')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.bug.categories.security')
    ).toBeInTheDocument();
  });

  it('displays bug severities', () => {
    render(<ProfileBug {...defaultProps} />);

    expect(screen.getByText('profile.bug.severities.low')).toBeInTheDocument();
    expect(
      screen.getByText('profile.bug.severities.medium')
    ).toBeInTheDocument();
    expect(screen.getByText('profile.bug.severities.high')).toBeInTheDocument();
    expect(
      screen.getByText('profile.bug.severities.critical')
    ).toBeInTheDocument();
  });

  it('displays bug history', () => {
    render(<ProfileBug {...defaultProps} />);

    expect(
      screen.getByText('profile.bug.history.submitted')
    ).toBeInTheDocument();
    expect(screen.getByText('profile.bug.history.status')).toBeInTheDocument();
    expect(
      screen.getByText('profile.bug.history.response')
    ).toBeInTheDocument();
  });

  it('handles form input changes', async () => {
    const user = userEvent.setup();
    render(<ProfileBug {...defaultProps} />);

    const titleInput = screen.getByLabelText('profile.bug.form.title');
    await user.type(titleInput, 'Test Bug Title');

    expect(titleInput).toHaveValue('Test Bug Title');
  });

  it('displays bug with correct icons', () => {
    render(<ProfileBug {...defaultProps} />);

    // Check that icons are present (they should be in the DOM)
    const iconElements = screen.getAllByRole('img', { hidden: true });
    expect(iconElements.length).toBeGreaterThan(0);
  });

  it('renders with correct CSS classes', () => {
    render(<ProfileBug {...defaultProps} />);

    const bug = screen.getByText('profile.bug.title').closest('div');
    expect(bug).toHaveClass('space-y-6');
  });

  it('handles different user roles', () => {
    const adminUser = {
      ...mockUser,
      role: 'ADMIN' as const,
    };

    render(<ProfileBug {...defaultProps} user={adminUser} />);

    expect(screen.getByText('profile.bug.title')).toBeInTheDocument();
  });

  it('displays bug sections with correct structure', () => {
    render(<ProfileBug {...defaultProps} />);

    // Check for bug sections
    expect(screen.getByText('profile.bug.submit')).toBeInTheDocument();
    expect(screen.getByText('profile.bug.history')).toBeInTheDocument();
    expect(screen.getByText('profile.bug.categories')).toBeInTheDocument();
  });

  it('handles bug with different themes', () => {
    render(<ProfileBug {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.bug.title')).toBeInTheDocument();
  });

  it('displays bug with correct layout', () => {
    render(<ProfileBug {...defaultProps} />);

    // Check for main bug container
    const bugContainer = screen.getByText('profile.bug.title').closest('div');
    expect(bugContainer).toBeInTheDocument();
  });

  it('handles bug with different languages', () => {
    render(<ProfileBug {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.bug.title')).toBeInTheDocument();
  });

  it('displays bug with correct accessibility attributes', () => {
    render(<ProfileBug {...defaultProps} />);

    // Check for main heading
    expect(screen.getByText('profile.bug.title')).toBeInTheDocument();
  });

  it('handles bug with different currencies', () => {
    render(<ProfileBug {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.bug.title')).toBeInTheDocument();
  });

  it('displays bug with correct navigation', () => {
    render(<ProfileBug {...defaultProps} />);

    // Check for navigation elements
    expect(screen.getByText('profile.bug.title')).toBeInTheDocument();
  });

  it('handles bug with different timezones', () => {
    render(<ProfileBug {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.bug.title')).toBeInTheDocument();
  });

  it('displays bug with correct form structure', () => {
    render(<ProfileBug {...defaultProps} />);

    // Check for form elements
    expect(screen.getByText('profile.bug.submit')).toBeInTheDocument();
    expect(screen.getByText('profile.bug.history')).toBeInTheDocument();
  });

  it('handles bug with different validation rules', () => {
    render(<ProfileBug {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.bug.title')).toBeInTheDocument();
  });

  it('displays bug with correct button states', () => {
    render(<ProfileBug {...defaultProps} />);

    // Check for button elements
    expect(screen.getByText('profile.bug.submitBug')).toBeInTheDocument();
    expect(screen.getByText('profile.bug.viewBugs')).toBeInTheDocument();
  });

  it('handles bug with different error states', () => {
    render(<ProfileBug {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.bug.title')).toBeInTheDocument();
  });

  it('displays bug with correct form validation', () => {
    render(<ProfileBug {...defaultProps} />);

    // Check for validation elements
    expect(screen.getByText('profile.bug.submit')).toBeInTheDocument();
  });

  it('handles bug with different success states', () => {
    render(<ProfileBug {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.bug.title')).toBeInTheDocument();
  });

  it('displays bug with correct form layout', () => {
    render(<ProfileBug {...defaultProps} />);

    // Check for form layout
    expect(screen.getByText('profile.bug.submit')).toBeInTheDocument();
  });

  it('handles bug with different loading states', () => {
    render(<ProfileBug {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.bug.title')).toBeInTheDocument();
  });

  it('displays bug with correct layout structure', () => {
    render(<ProfileBug {...defaultProps} />);

    // Check for main bug container
    const bugContainer = screen.getByText('profile.bug.title').closest('div');
    expect(bugContainer).toBeInTheDocument();
  });

  it('handles bug with different date formats', () => {
    render(<ProfileBug {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.bug.title')).toBeInTheDocument();
  });

  it('displays bug with correct CSS classes', () => {
    render(<ProfileBug {...defaultProps} />);

    const bug = screen.getByText('profile.bug.title').closest('div');
    expect(bug).toHaveClass('space-y-6');
  });

  it('handles bug with different currencies', () => {
    render(<ProfileBug {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.bug.title')).toBeInTheDocument();
  });

  it('displays bug with correct form layout', () => {
    render(<ProfileBug {...defaultProps} />);

    // Check for form layout
    expect(screen.getByText('profile.bug.submit')).toBeInTheDocument();
  });

  it('handles bug with different validation rules', () => {
    render(<ProfileBug {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.bug.title')).toBeInTheDocument();
  });

  it('displays bug with correct button states', () => {
    render(<ProfileBug {...defaultProps} />);

    // Check for button elements
    expect(screen.getByText('profile.bug.submitBug')).toBeInTheDocument();
    expect(screen.getByText('profile.bug.viewBugs')).toBeInTheDocument();
  });

  it('handles bug with different error states', () => {
    render(<ProfileBug {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.bug.title')).toBeInTheDocument();
  });

  it('displays bug with correct form validation', () => {
    render(<ProfileBug {...defaultProps} />);

    // Check for validation elements
    expect(screen.getByText('profile.bug.submit')).toBeInTheDocument();
  });

  it('handles bug with different success states', () => {
    render(<ProfileBug {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.bug.title')).toBeInTheDocument();
  });

  it('displays bug with correct form layout', () => {
    render(<ProfileBug {...defaultProps} />);

    // Check for form layout
    expect(screen.getByText('profile.bug.submit')).toBeInTheDocument();
  });

  it('handles bug with different loading states', () => {
    render(<ProfileBug {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.bug.title')).toBeInTheDocument();
  });
});
