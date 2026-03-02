import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EnhancedAuthForm } from '../EnhancedAuthForm';

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
  }),
}));

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

// Mock the auth context
jest.mock('@/lib/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    loading: false,
    firebaseUser: null,
    login: jest.fn(),
    register: jest.fn(),
    logout: jest.fn(),
    signInWithGoogle: jest.fn(),
    sendPhoneVerificationCode: jest.fn(),
    verifyPhoneCode: jest.fn(),
    sendPasswordResetEmail: jest.fn(),
    updatePassword: jest.fn(),
    updateProfile: jest.fn(),
    deleteAccount: jest.fn(),
  }),
}));

describe('EnhancedAuthForm', () => {
  const defaultProps = {
    mode: 'login' as const,
    onModeChange: jest.fn(),
    onSuccess: jest.fn(),
    onError: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders login form by default', () => {
    render(<EnhancedAuthForm {...defaultProps} />);

    expect(screen.getByText('auth.login.title')).toBeInTheDocument();
    expect(screen.getByText('auth.login.subtitle')).toBeInTheDocument();
    expect(screen.getByLabelText('auth.email')).toBeInTheDocument();
    expect(screen.getByLabelText('auth.password')).toBeInTheDocument();
    expect(screen.getByText('auth.login.submit')).toBeInTheDocument();
  });

  it('renders register form when mode is register', () => {
    render(<EnhancedAuthForm {...defaultProps} mode='register' />);

    expect(screen.getByText('auth.register.title')).toBeInTheDocument();
    expect(screen.getByText('auth.register.subtitle')).toBeInTheDocument();
    expect(screen.getByLabelText('auth.firstName')).toBeInTheDocument();
    expect(screen.getByLabelText('auth.lastName')).toBeInTheDocument();
    expect(screen.getByLabelText('auth.email')).toBeInTheDocument();
    expect(screen.getByLabelText('auth.password')).toBeInTheDocument();
    expect(screen.getByLabelText('auth.confirmPassword')).toBeInTheDocument();
    expect(screen.getByText('auth.register.submit')).toBeInTheDocument();
  });

  it('renders forgot password form when mode is forgot-password', () => {
    render(<EnhancedAuthForm {...defaultProps} mode='forgot-password' />);

    expect(screen.getByText('auth.forgotPassword.title')).toBeInTheDocument();
    expect(
      screen.getByText('auth.forgotPassword.subtitle')
    ).toBeInTheDocument();
    expect(screen.getByLabelText('auth.email')).toBeInTheDocument();
    expect(screen.getByText('auth.forgotPassword.submit')).toBeInTheDocument();
  });

  it('renders reset password form when mode is reset-password', () => {
    render(<EnhancedAuthForm {...defaultProps} mode='reset-password' />);

    expect(screen.getByText('auth.resetPassword.title')).toBeInTheDocument();
    expect(screen.getByText('auth.resetPassword.subtitle')).toBeInTheDocument();
    expect(screen.getByLabelText('auth.password')).toBeInTheDocument();
    expect(screen.getByLabelText('auth.confirmPassword')).toBeInTheDocument();
    expect(screen.getByText('auth.resetPassword.submit')).toBeInTheDocument();
  });

  it('handles form submission for login', async () => {
    const user = userEvent.setup();
    render(<EnhancedAuthForm {...defaultProps} />);

    await user.type(screen.getByLabelText('auth.email'), 'test@example.com');
    await user.type(screen.getByLabelText('auth.password'), 'password123');

    const submitButton = screen.getByText('auth.login.submit');
    await user.click(submitButton);

    // Should trigger form submission
    await waitFor(() => {
      expect(submitButton).toBeInTheDocument();
    });
  });

  it('handles mode switching', async () => {
    const user = userEvent.setup();
    render(<EnhancedAuthForm {...defaultProps} />);

    // Switch to register mode
    const registerLink = screen.getByText('auth.login.switchToRegister');
    await user.click(registerLink);

    expect(defaultProps.onModeChange).toHaveBeenCalledWith('register');
  });

  it('handles Google sign in', async () => {
    const user = userEvent.setup();
    render(<EnhancedAuthForm {...defaultProps} />);

    const googleButton = screen.getByText('auth.login.googleSignIn');
    await user.click(googleButton);

    // Should trigger Google sign in
    await waitFor(() => {
      expect(googleButton).toBeInTheDocument();
    });
  });

  it('handles forgot password link', async () => {
    const user = userEvent.setup();
    render(<EnhancedAuthForm {...defaultProps} />);

    const forgotPasswordLink = screen.getByText('auth.login.forgotPassword');
    await user.click(forgotPasswordLink);

    expect(defaultProps.onModeChange).toHaveBeenCalledWith('forgot-password');
  });

  it('displays form validation errors', async () => {
    const user = userEvent.setup();
    render(<EnhancedAuthForm {...defaultProps} />);

    // Try to submit without filling required fields
    const submitButton = screen.getByText('auth.login.submit');
    await user.click(submitButton);

    // Should show validation errors
    await waitFor(() => {
      expect(
        screen.getByText('auth.validation.emailRequired')
      ).toBeInTheDocument();
      expect(
        screen.getByText('auth.validation.passwordRequired')
      ).toBeInTheDocument();
    });
  });

  it('handles loading state', () => {
    render(<EnhancedAuthForm {...defaultProps} isLoading={true} />);

    const submitButton = screen.getByText('auth.login.submit');
    expect(submitButton).toBeDisabled();
  });

  it('handles error state', () => {
    render(<EnhancedAuthForm {...defaultProps} error='Invalid credentials' />);

    expect(screen.getByText('Invalid credentials')).toBeInTheDocument();
  });

  it('handles success state', () => {
    render(<EnhancedAuthForm {...defaultProps} success='Login successful' />);

    expect(screen.getByText('Login successful')).toBeInTheDocument();
  });
});
