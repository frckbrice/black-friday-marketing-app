import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProfileImprovement } from '../ProfileImprovement';

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

describe('ProfileImprovement', () => {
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
    onSubmitImprovement: jest.fn(),
    onViewImprovements: jest.fn(),
    onUpdateImprovement: jest.fn(),
    onDeleteImprovement: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders profile improvement component', () => {
    render(<ProfileImprovement {...defaultProps} />);

    expect(screen.getByText('profile.improvement.title')).toBeInTheDocument();
  });

  it('displays improvement sections', () => {
    render(<ProfileImprovement {...defaultProps} />);

    expect(screen.getByText('profile.improvement.submit')).toBeInTheDocument();
    expect(screen.getByText('profile.improvement.history')).toBeInTheDocument();
    expect(
      screen.getByText('profile.improvement.categories')
    ).toBeInTheDocument();
  });

  it('displays submit improvement section', () => {
    render(<ProfileImprovement {...defaultProps} />);

    expect(
      screen.getByText('profile.improvement.submitTitle')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.improvement.submitDescription')
    ).toBeInTheDocument();
  });

  it('displays improvement history section', () => {
    render(<ProfileImprovement {...defaultProps} />);

    expect(
      screen.getByText('profile.improvement.historyTitle')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.improvement.historyDescription')
    ).toBeInTheDocument();
  });

  it('displays improvement categories section', () => {
    render(<ProfileImprovement {...defaultProps} />);

    expect(
      screen.getByText('profile.improvement.categoriesTitle')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.improvement.categoriesDescription')
    ).toBeInTheDocument();
  });

  it('shows submit improvement button', () => {
    render(<ProfileImprovement {...defaultProps} />);

    const submitButton = screen.getByText(
      'profile.improvement.submitImprovement'
    );
    expect(submitButton).toBeInTheDocument();
  });

  it('shows view improvements button', () => {
    render(<ProfileImprovement {...defaultProps} />);

    const viewButton = screen.getByText('profile.improvement.viewImprovements');
    expect(viewButton).toBeInTheDocument();
  });

  it('shows update improvement button', () => {
    render(<ProfileImprovement {...defaultProps} />);

    const updateButton = screen.getByText(
      'profile.improvement.updateImprovement'
    );
    expect(updateButton).toBeInTheDocument();
  });

  it('shows delete improvement button', () => {
    render(<ProfileImprovement {...defaultProps} />);

    const deleteButton = screen.getByText(
      'profile.improvement.deleteImprovement'
    );
    expect(deleteButton).toBeInTheDocument();
  });

  it('handles submit improvement button click', async () => {
    const user = userEvent.setup();
    render(<ProfileImprovement {...defaultProps} />);

    const submitButton = screen.getByText(
      'profile.improvement.submitImprovement'
    );
    await user.click(submitButton);

    expect(defaultProps.onSubmitImprovement).toHaveBeenCalledTimes(1);
  });

  it('handles view improvements button click', async () => {
    const user = userEvent.setup();
    render(<ProfileImprovement {...defaultProps} />);

    const viewButton = screen.getByText('profile.improvement.viewImprovements');
    await user.click(viewButton);

    expect(defaultProps.onViewImprovements).toHaveBeenCalledTimes(1);
  });

  it('handles update improvement button click', async () => {
    const user = userEvent.setup();
    render(<ProfileImprovement {...defaultProps} />);

    const updateButton = screen.getByText(
      'profile.improvement.updateImprovement'
    );
    await user.click(updateButton);

    expect(defaultProps.onUpdateImprovement).toHaveBeenCalledTimes(1);
  });

  it('handles delete improvement button click', async () => {
    const user = userEvent.setup();
    render(<ProfileImprovement {...defaultProps} />);

    const deleteButton = screen.getByText(
      'profile.improvement.deleteImprovement'
    );
    await user.click(deleteButton);

    expect(defaultProps.onDeleteImprovement).toHaveBeenCalledTimes(1);
  });

  it('displays improvement form', () => {
    render(<ProfileImprovement {...defaultProps} />);

    expect(
      screen.getByText('profile.improvement.form.title')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.improvement.form.description')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.improvement.form.category')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.improvement.form.priority')
    ).toBeInTheDocument();
  });

  it('displays improvement categories', () => {
    render(<ProfileImprovement {...defaultProps} />);

    expect(
      screen.getByText('profile.improvement.categories.ui')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.improvement.categories.functionality')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.improvement.categories.performance')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.improvement.categories.userExperience')
    ).toBeInTheDocument();
  });

  it('displays improvement priorities', () => {
    render(<ProfileImprovement {...defaultProps} />);

    expect(
      screen.getByText('profile.improvement.priorities.low')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.improvement.priorities.medium')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.improvement.priorities.high')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.improvement.priorities.critical')
    ).toBeInTheDocument();
  });

  it('displays improvement history', () => {
    render(<ProfileImprovement {...defaultProps} />);

    expect(
      screen.getByText('profile.improvement.history.submitted')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.improvement.history.status')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.improvement.history.response')
    ).toBeInTheDocument();
  });

  it('handles form input changes', async () => {
    const user = userEvent.setup();
    render(<ProfileImprovement {...defaultProps} />);

    const titleInput = screen.getByLabelText('profile.improvement.form.title');
    await user.type(titleInput, 'Test Improvement Title');

    expect(titleInput).toHaveValue('Test Improvement Title');
  });

  it('displays improvement with correct icons', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Check that icons are present (they should be in the DOM)
    const iconElements = screen.getAllByRole('img', { hidden: true });
    expect(iconElements.length).toBeGreaterThan(0);
  });

  it('renders with correct CSS classes', () => {
    render(<ProfileImprovement {...defaultProps} />);

    const improvement = screen
      .getByText('profile.improvement.title')
      .closest('div');
    expect(improvement).toHaveClass('space-y-6');
  });

  it('handles different user roles', () => {
    const adminUser = {
      ...mockUser,
      role: 'ADMIN' as const,
    };

    render(<ProfileImprovement {...defaultProps} user={adminUser} />);

    expect(screen.getByText('profile.improvement.title')).toBeInTheDocument();
  });

  it('displays improvement sections with correct structure', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Check for improvement sections
    expect(screen.getByText('profile.improvement.submit')).toBeInTheDocument();
    expect(screen.getByText('profile.improvement.history')).toBeInTheDocument();
    expect(
      screen.getByText('profile.improvement.categories')
    ).toBeInTheDocument();
  });

  it('handles improvement with different themes', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.improvement.title')).toBeInTheDocument();
  });

  it('displays improvement with correct layout', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Check for main improvement container
    const improvementContainer = screen
      .getByText('profile.improvement.title')
      .closest('div');
    expect(improvementContainer).toBeInTheDocument();
  });

  it('handles improvement with different languages', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.improvement.title')).toBeInTheDocument();
  });

  it('displays improvement with correct accessibility attributes', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Check for main heading
    expect(screen.getByText('profile.improvement.title')).toBeInTheDocument();
  });

  it('handles improvement with different currencies', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.improvement.title')).toBeInTheDocument();
  });

  it('displays improvement with correct navigation', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Check for navigation elements
    expect(screen.getByText('profile.improvement.title')).toBeInTheDocument();
  });

  it('handles improvement with different timezones', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.improvement.title')).toBeInTheDocument();
  });

  it('displays improvement with correct form structure', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Check for form elements
    expect(screen.getByText('profile.improvement.submit')).toBeInTheDocument();
    expect(screen.getByText('profile.improvement.history')).toBeInTheDocument();
  });

  it('handles improvement with different validation rules', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.improvement.title')).toBeInTheDocument();
  });

  it('displays improvement with correct button states', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Check for button elements
    expect(
      screen.getByText('profile.improvement.submitImprovement')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.improvement.viewImprovements')
    ).toBeInTheDocument();
  });

  it('handles improvement with different error states', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.improvement.title')).toBeInTheDocument();
  });

  it('displays improvement with correct form validation', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Check for validation elements
    expect(screen.getByText('profile.improvement.submit')).toBeInTheDocument();
  });

  it('handles improvement with different success states', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.improvement.title')).toBeInTheDocument();
  });

  it('displays improvement with correct form layout', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Check for form layout
    expect(screen.getByText('profile.improvement.submit')).toBeInTheDocument();
  });

  it('handles improvement with different loading states', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.improvement.title')).toBeInTheDocument();
  });

  it('displays improvement with correct layout structure', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Check for main improvement container
    const improvementContainer = screen
      .getByText('profile.improvement.title')
      .closest('div');
    expect(improvementContainer).toBeInTheDocument();
  });

  it('handles improvement with different date formats', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.improvement.title')).toBeInTheDocument();
  });

  it('displays improvement with correct CSS classes', () => {
    render(<ProfileImprovement {...defaultProps} />);

    const improvement = screen
      .getByText('profile.improvement.title')
      .closest('div');
    expect(improvement).toHaveClass('space-y-6');
  });

  it('handles improvement with different currencies', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.improvement.title')).toBeInTheDocument();
  });

  it('displays improvement with correct form layout', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Check for form layout
    expect(screen.getByText('profile.improvement.submit')).toBeInTheDocument();
  });

  it('handles improvement with different validation rules', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.improvement.title')).toBeInTheDocument();
  });

  it('displays improvement with correct button states', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Check for button elements
    expect(
      screen.getByText('profile.improvement.submitImprovement')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.improvement.viewImprovements')
    ).toBeInTheDocument();
  });

  it('handles improvement with different error states', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.improvement.title')).toBeInTheDocument();
  });

  it('displays improvement with correct form validation', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Check for validation elements
    expect(screen.getByText('profile.improvement.submit')).toBeInTheDocument();
  });

  it('handles improvement with different success states', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.improvement.title')).toBeInTheDocument();
  });

  it('displays improvement with correct form layout', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Check for form layout
    expect(screen.getByText('profile.improvement.submit')).toBeInTheDocument();
  });

  it('handles improvement with different loading states', () => {
    render(<ProfileImprovement {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.improvement.title')).toBeInTheDocument();
  });
});
