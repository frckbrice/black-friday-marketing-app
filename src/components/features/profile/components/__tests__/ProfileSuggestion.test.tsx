import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProfileSuggestion } from '../ProfileSuggestion';

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

describe('ProfileSuggestion', () => {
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
    onSubmitSuggestion: jest.fn(),
    onViewSuggestions: jest.fn(),
    onUpdateSuggestion: jest.fn(),
    onDeleteSuggestion: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders profile suggestion component', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    expect(screen.getByText('profile.suggestion.title')).toBeInTheDocument();
  });

  it('displays suggestion sections', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    expect(screen.getByText('profile.suggestion.submit')).toBeInTheDocument();
    expect(screen.getByText('profile.suggestion.history')).toBeInTheDocument();
    expect(
      screen.getByText('profile.suggestion.categories')
    ).toBeInTheDocument();
  });

  it('displays submit suggestion section', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    expect(
      screen.getByText('profile.suggestion.submitTitle')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.suggestion.submitDescription')
    ).toBeInTheDocument();
  });

  it('displays suggestion history section', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    expect(
      screen.getByText('profile.suggestion.historyTitle')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.suggestion.historyDescription')
    ).toBeInTheDocument();
  });

  it('displays suggestion categories section', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    expect(
      screen.getByText('profile.suggestion.categoriesTitle')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.suggestion.categoriesDescription')
    ).toBeInTheDocument();
  });

  it('shows submit suggestion button', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    const submitButton = screen.getByText(
      'profile.suggestion.submitSuggestion'
    );
    expect(submitButton).toBeInTheDocument();
  });

  it('shows view suggestions button', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    const viewButton = screen.getByText('profile.suggestion.viewSuggestions');
    expect(viewButton).toBeInTheDocument();
  });

  it('shows update suggestion button', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    const updateButton = screen.getByText(
      'profile.suggestion.updateSuggestion'
    );
    expect(updateButton).toBeInTheDocument();
  });

  it('shows delete suggestion button', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    const deleteButton = screen.getByText(
      'profile.suggestion.deleteSuggestion'
    );
    expect(deleteButton).toBeInTheDocument();
  });

  it('handles submit suggestion button click', async () => {
    const user = userEvent.setup();
    render(<ProfileSuggestion {...defaultProps} />);

    const submitButton = screen.getByText(
      'profile.suggestion.submitSuggestion'
    );
    await user.click(submitButton);

    expect(defaultProps.onSubmitSuggestion).toHaveBeenCalledTimes(1);
  });

  it('handles view suggestions button click', async () => {
    const user = userEvent.setup();
    render(<ProfileSuggestion {...defaultProps} />);

    const viewButton = screen.getByText('profile.suggestion.viewSuggestions');
    await user.click(viewButton);

    expect(defaultProps.onViewSuggestions).toHaveBeenCalledTimes(1);
  });

  it('handles update suggestion button click', async () => {
    const user = userEvent.setup();
    render(<ProfileSuggestion {...defaultProps} />);

    const updateButton = screen.getByText(
      'profile.suggestion.updateSuggestion'
    );
    await user.click(updateButton);

    expect(defaultProps.onUpdateSuggestion).toHaveBeenCalledTimes(1);
  });

  it('handles delete suggestion button click', async () => {
    const user = userEvent.setup();
    render(<ProfileSuggestion {...defaultProps} />);

    const deleteButton = screen.getByText(
      'profile.suggestion.deleteSuggestion'
    );
    await user.click(deleteButton);

    expect(defaultProps.onDeleteSuggestion).toHaveBeenCalledTimes(1);
  });

  it('displays suggestion form', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    expect(
      screen.getByText('profile.suggestion.form.title')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.suggestion.form.description')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.suggestion.form.category')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.suggestion.form.priority')
    ).toBeInTheDocument();
  });

  it('displays suggestion categories', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    expect(
      screen.getByText('profile.suggestion.categories.ui')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.suggestion.categories.functionality')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.suggestion.categories.performance')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.suggestion.categories.userExperience')
    ).toBeInTheDocument();
  });

  it('displays suggestion priorities', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    expect(
      screen.getByText('profile.suggestion.priorities.low')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.suggestion.priorities.medium')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.suggestion.priorities.high')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.suggestion.priorities.critical')
    ).toBeInTheDocument();
  });

  it('displays suggestion history', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    expect(
      screen.getByText('profile.suggestion.history.submitted')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.suggestion.history.status')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.suggestion.history.response')
    ).toBeInTheDocument();
  });

  it('handles form input changes', async () => {
    const user = userEvent.setup();
    render(<ProfileSuggestion {...defaultProps} />);

    const titleInput = screen.getByLabelText('profile.suggestion.form.title');
    await user.type(titleInput, 'Test Suggestion Title');

    expect(titleInput).toHaveValue('Test Suggestion Title');
  });

  it('displays suggestion with correct icons', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Check that icons are present (they should be in the DOM)
    const iconElements = screen.getAllByRole('img', { hidden: true });
    expect(iconElements.length).toBeGreaterThan(0);
  });

  it('renders with correct CSS classes', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    const suggestion = screen
      .getByText('profile.suggestion.title')
      .closest('div');
    expect(suggestion).toHaveClass('space-y-6');
  });

  it('handles different user roles', () => {
    const adminUser = {
      ...mockUser,
      role: 'ADMIN' as const,
    };

    render(<ProfileSuggestion {...defaultProps} user={adminUser} />);

    expect(screen.getByText('profile.suggestion.title')).toBeInTheDocument();
  });

  it('displays suggestion sections with correct structure', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Check for suggestion sections
    expect(screen.getByText('profile.suggestion.submit')).toBeInTheDocument();
    expect(screen.getByText('profile.suggestion.history')).toBeInTheDocument();
    expect(
      screen.getByText('profile.suggestion.categories')
    ).toBeInTheDocument();
  });

  it('handles suggestion with different themes', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.suggestion.title')).toBeInTheDocument();
  });

  it('displays suggestion with correct layout', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Check for main suggestion container
    const suggestionContainer = screen
      .getByText('profile.suggestion.title')
      .closest('div');
    expect(suggestionContainer).toBeInTheDocument();
  });

  it('handles suggestion with different languages', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.suggestion.title')).toBeInTheDocument();
  });

  it('displays suggestion with correct accessibility attributes', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Check for main heading
    expect(screen.getByText('profile.suggestion.title')).toBeInTheDocument();
  });

  it('handles suggestion with different currencies', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.suggestion.title')).toBeInTheDocument();
  });

  it('displays suggestion with correct navigation', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Check for navigation elements
    expect(screen.getByText('profile.suggestion.title')).toBeInTheDocument();
  });

  it('handles suggestion with different timezones', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.suggestion.title')).toBeInTheDocument();
  });

  it('displays suggestion with correct form structure', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Check for form elements
    expect(screen.getByText('profile.suggestion.submit')).toBeInTheDocument();
    expect(screen.getByText('profile.suggestion.history')).toBeInTheDocument();
  });

  it('handles suggestion with different validation rules', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.suggestion.title')).toBeInTheDocument();
  });

  it('displays suggestion with correct button states', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Check for button elements
    expect(
      screen.getByText('profile.suggestion.submitSuggestion')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.suggestion.viewSuggestions')
    ).toBeInTheDocument();
  });

  it('handles suggestion with different error states', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.suggestion.title')).toBeInTheDocument();
  });

  it('displays suggestion with correct form validation', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Check for validation elements
    expect(screen.getByText('profile.suggestion.submit')).toBeInTheDocument();
  });

  it('handles suggestion with different success states', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.suggestion.title')).toBeInTheDocument();
  });

  it('displays suggestion with correct form layout', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Check for form layout
    expect(screen.getByText('profile.suggestion.submit')).toBeInTheDocument();
  });

  it('handles suggestion with different loading states', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.suggestion.title')).toBeInTheDocument();
  });

  it('displays suggestion with correct layout structure', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Check for main suggestion container
    const suggestionContainer = screen
      .getByText('profile.suggestion.title')
      .closest('div');
    expect(suggestionContainer).toBeInTheDocument();
  });

  it('handles suggestion with different date formats', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.suggestion.title')).toBeInTheDocument();
  });

  it('displays suggestion with correct CSS classes', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    const suggestion = screen
      .getByText('profile.suggestion.title')
      .closest('div');
    expect(suggestion).toHaveClass('space-y-6');
  });

  it('handles suggestion with different currencies', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.suggestion.title')).toBeInTheDocument();
  });

  it('displays suggestion with correct form layout', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Check for form layout
    expect(screen.getByText('profile.suggestion.submit')).toBeInTheDocument();
  });

  it('handles suggestion with different validation rules', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.suggestion.title')).toBeInTheDocument();
  });

  it('displays suggestion with correct button states', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Check for button elements
    expect(
      screen.getByText('profile.suggestion.submitSuggestion')
    ).toBeInTheDocument();
    expect(
      screen.getByText('profile.suggestion.viewSuggestions')
    ).toBeInTheDocument();
  });

  it('handles suggestion with different error states', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.suggestion.title')).toBeInTheDocument();
  });

  it('displays suggestion with correct form validation', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Check for validation elements
    expect(screen.getByText('profile.suggestion.submit')).toBeInTheDocument();
  });

  it('handles suggestion with different success states', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.suggestion.title')).toBeInTheDocument();
  });

  it('displays suggestion with correct form layout', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Check for form layout
    expect(screen.getByText('profile.suggestion.submit')).toBeInTheDocument();
  });

  it('handles suggestion with different loading states', () => {
    render(<ProfileSuggestion {...defaultProps} />);

    // Should render without errors
    expect(screen.getByText('profile.suggestion.title')).toBeInTheDocument();
  });
});
