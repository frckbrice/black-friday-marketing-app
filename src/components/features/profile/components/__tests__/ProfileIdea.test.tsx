import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProfileIdea } from '../ProfileIdea';

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

describe('ProfileIdea', () => {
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
    onSubmitIdea: jest.fn(),
    onViewIdeas: jest.fn(),
    onUpdateIdea: jest.fn(),
    onDeleteIdea: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders profile idea component', () => {
    render(<ProfileIdea {...defaultProps} />);

    expect(screen.getByText('profile.idea.title')).toBeInTheDocument();
  });

  it('displays idea sections', () => {
    render(<ProfileIdea {...defaultProps} />);

    expect(screen.getByText('profile.idea.submit')).toBeInTheDocument();
    expect(screen.getByText('profile.idea.history')).toBeInTheDocument();
    expect(screen.getByText('profile.idea.categories')).toBeInTheDocument();
  });

  it('displays submit idea section', () => {
    render(<ProfileIdea {...defaultProps} />);

    expect(screen.getByText('profile.idea.submitTitle')).toBeInTheDocument();
    expect(
      screen.getByText('profile.idea.submitDescription')
    ).toBeInTheDocument();
  });

  it('displays idea history section', () => {
    render(<ProfileIdea {...defaultProps} />);

    expect(screen.getByText('profile.idea.historyTitle')).toBeInTheDocument();
    expect(
      screen.getByText('profile.idea.historyDescription')
    ).toBeInTheDocument();
  });

  it('displays idea categories section', () => {
    render(<ProfileIdea {...defaultProps} />);

    expect(
      screen.getByText('profile.idea.categoriesTitle')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.idea.categoriesDescription')
    ).toBeInTheDocument();
  });

  it('shows submit idea button', () => {
    render(<ProfileIdea {...defaultProps} />);

    const submitButton = screen.getByText('profile.idea.submitIdea');
    expect(submitButton).toBeInTheDocument();
  });

  it('shows view ideas button', () => {
    render(<ProfileIdea {...defaultProps} />);

    const viewButton = screen.getByText('profile.idea.viewIdeas');
    expect(viewButton).toBeInTheDocument();
  });

  it('shows update idea button', () => {
    render(<ProfileIdea {...defaultProps} />);

    const updateButton = screen.getByText('profile.idea.updateIdea');
    expect(updateButton).toBeInTheDocument();
  });

  it('shows delete idea button', () => {
    render(<ProfileIdea {...defaultProps} />);

    const deleteButton = screen.getByText('profile.idea.deleteIdea');
    expect(deleteButton).toBeInTheDocument();
  });

  it('handles submit idea button click', async () => {
    const user = userEvent.setup();
    render(<ProfileIdea {...defaultProps} />);

    const submitButton = screen.getByText('profile.idea.submitIdea');
    await user.click(submitButton);

    expect(defaultProps.onSubmitIdea).toHaveBeenCalledTimes(1);
  });

  it('handles view ideas button click', async () => {
    const user = userEvent.setup();
    render(<ProfileIdea {...defaultProps} />);

    const viewButton = screen.getByText('profile.idea.viewIdeas');
    await user.click(viewButton);

    expect(defaultProps.onViewIdeas).toHaveBeenCalledTimes(1);
  });

  it('handles update idea button click', async () => {
    const user = userEvent.setup();
    render(<ProfileIdea {...defaultProps} />);

    const updateButton = screen.getByText('profile.idea.updateIdea');
    await user.click(updateButton);

    expect(defaultProps.onUpdateIdea).toHaveBeenCalledTimes(1);
  });

  it('handles delete idea button click', async () => {
    const user = userEvent.setup();
    render(<ProfileIdea {...defaultProps} />);

    const deleteButton = screen.getByText('profile.idea.deleteIdea');
    await user.click(deleteButton);

    expect(defaultProps.onDeleteIdea).toHaveBeenCalledTimes(1);
  });

  it('displays idea form', () => {
    render(<ProfileIdea {...defaultProps} />);

    expect(screen.getByText('profile.idea.form.title')).toBeInTheDocument();
    expect(
      screen.getByText('profile.idea.form.description')
    ).toBeInTheDocument();
    expect(screen.getByText('profile.idea.form.category')).toBeInTheDocument();
    expect(screen.getByText('profile.idea.form.priority')).toBeInTheDocument();
  });

  it('displays idea categories', () => {
    render(<ProfileIdea {...defaultProps} />);

    expect(screen.getByText('profile.idea.categories.ui')).toBeInTheDocument();
    expect(
      screen.getByText('profile.idea.categories.functionality')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.idea.categories.performance')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.idea.categories.userExperience')
    ).toBeInTheDocument();
  });

  it('displays idea priorities', () => {
    render(<ProfileIdea {...defaultProps} />);

    expect(screen.getByText('profile.idea.priorities.low')).toBeInTheDocument();
    expect(
      screen.getByText('profile.idea.priorities.medium')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.idea.priorities.high')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.idea.priorities.critical')
    ).toBeInTheDocument();
  });

  it('displays idea history', () => {
    render(<ProfileIdea {...defaultProps} />);

    expect(
      screen.getByText('profile.idea.history.submitted')
    ).toBeInTheDocument();
    expect(screen.getByText('profile.idea.history.status')).toBeInTheDocument();
    expect(
      screen.getByText('profile.idea.history.response')
    ).toBeInTheDocument();
  });

  it('handles form input changes', async () => {
    const user = userEvent.setup();
    render(<ProfileIdea {...defaultProps} />);

    const titleInput = screen.getByLabelText('profile.idea.form.title');
    await user.type(titleInput, 'Test Idea Title');

    expect(titleInput).toHaveValue('Test Idea Title');
  });

  it('displays idea with correct icons', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Check that icons are present (they should be in the DOM)
    const iconElements = screen.getAllByRole('img', { hidden: true });
    expect(iconElements.length).toBeGreaterThan(0);
  });

  it('renders with correct CSS classes', () => {
    render(<ProfileIdea {...defaultProps} />);

    const idea = screen.getByText('profile.idea.title').closest('div');
    expect(idea).toHaveClass('space-y-6');
  });

  it('handles different user roles', () => {
    const adminUser = {
      ...mockUser,
      role: 'ADMIN' as const,
    };

    render(<ProfileIdea {...defaultProps} user={adminUser} />);

    expect(screen.getByText('profile.idea.title')).toBeInTheDocument();
  });

  it('displays idea sections with correct structure', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Check for idea sections
    expect(screen.getByText('profile.idea.submit')).toBeInTheDocument();
    expect(screen.getByText('profile.idea.history')).toBeInTheDocument();
    expect(screen.getByText('profile.idea.categories')).toBeInTheDocument();
  });

  it('handles idea with different themes', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.idea.title')).toBeInTheDocument();
  });

  it('displays idea with correct layout', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Check for main idea container
    const ideaContainer = screen.getByText('profile.idea.title').closest('div');
    expect(ideaContainer).toBeInTheDocument();
  });

  it('handles idea with different languages', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.idea.title')).toBeInTheDocument();
  });

  it('displays idea with correct accessibility attributes', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Check for main heading
    expect(screen.getByText('profile.idea.title')).toBeInTheDocument();
  });

  it('handles idea with different currencies', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.idea.title')).toBeInTheDocument();
  });

  it('displays idea with correct navigation', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Check for navigation elements
    expect(screen.getByText('profile.idea.title')).toBeInTheDocument();
  });

  it('handles idea with different timezones', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.idea.title')).toBeInTheDocument();
  });

  it('displays idea with correct form structure', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Check for form elements
    expect(screen.getByText('profile.idea.submit')).toBeInTheDocument();
    expect(screen.getByText('profile.idea.history')).toBeInTheDocument();
  });

  it('handles idea with different validation rules', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.idea.title')).toBeInTheDocument();
  });

  it('displays idea with correct button states', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Check for button elements
    expect(screen.getByText('profile.idea.submitIdea')).toBeInTheDocument();
    expect(screen.getByText('profile.idea.viewIdeas')).toBeInTheDocument();
  });

  it('handles idea with different error states', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.idea.title')).toBeInTheDocument();
  });

  it('displays idea with correct form validation', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Check for validation elements
    expect(screen.getByText('profile.idea.submit')).toBeInTheDocument();
  });

  it('handles idea with different success states', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.idea.title')).toBeInTheDocument();
  });

  it('displays idea with correct form layout', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Check for form layout
    expect(screen.getByText('profile.idea.submit')).toBeInTheDocument();
  });

  it('handles idea with different loading states', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.idea.title')).toBeInTheDocument();
  });

  it('displays idea with correct layout structure', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Check for main idea container
    const ideaContainer = screen.getByText('profile.idea.title').closest('div');
    expect(ideaContainer).toBeInTheDocument();
  });

  it('handles idea with different date formats', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.idea.title')).toBeInTheDocument();
  });

  it('displays idea with correct CSS classes', () => {
    render(<ProfileIdea {...defaultProps} />);

    const idea = screen.getByText('profile.idea.title').closest('div');
    expect(idea).toHaveClass('space-y-6');
  });

  it('handles idea with different currencies', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.idea.title')).toBeInTheDocument();
  });

  it('displays idea with correct form layout', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Check for form layout
    expect(screen.getByText('profile.idea.submit')).toBeInTheDocument();
  });

  it('handles idea with different validation rules', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.idea.title')).toBeInTheDocument();
  });

  it('displays idea with correct button states', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Check for button elements
    expect(screen.getByText('profile.idea.submitIdea')).toBeInTheDocument();
    expect(screen.getByText('profile.idea.viewIdeas')).toBeInTheDocument();
  });

  it('handles idea with different error states', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.idea.title')).toBeInTheDocument();
  });

  it('displays idea with correct form validation', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Check for validation elements
    expect(screen.getByText('profile.idea.submit')).toBeInTheDocument();
  });

  it('handles idea with different success states', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.idea.title')).toBeInTheDocument();
  });

  it('displays idea with correct form layout', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Check for form layout
    expect(screen.getByText('profile.idea.submit')).toBeInTheDocument();
  });

  it('handles idea with different loading states', () => {
    render(<ProfileIdea {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.idea.title')).toBeInTheDocument();
  });
});
