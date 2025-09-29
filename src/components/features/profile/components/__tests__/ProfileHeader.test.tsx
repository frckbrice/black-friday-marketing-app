import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProfileHeader } from '../ProfileHeader';

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

// Mock next/image
jest.mock('next/image', () => ({
  __esModule: true,
  default: ({ src, alt, ...props }: unknown) => (
    <img src={src} alt={alt} {...props} />
  ),
}));

describe('ProfileHeader', () => {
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

  const mockStatistics = {
    totalTickets: 50,
    totalSpent: 1000,
    totalWinnings: 500,
    uniqueGames: 10,
    winningTickets: 5,
    winRate: 10,
    avgTicketPrice: 20,
    recentTickets: 5,
    netProfit: -500,
    favoriteCategory: 'Electronics',
    currentStreak: 3,
    bestMonth: 'January',
  };

  const defaultProps = {
    user: mockUser,
    statistics: mockStatistics,
    onEditProfile: jest.fn(),
    onUploadAvatar: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders profile header with user information', () => {
    render(<ProfileHeader {...defaultProps} />);

    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('test@example.com')).toBeInTheDocument();
  });

  it('displays user avatar', () => {
    render(<ProfileHeader {...defaultProps} />);

    const avatar = screen.getByAltText('John Doe');
    expect(avatar).toBeInTheDocument();
    expect(avatar).toHaveAttribute('src', 'https://example.com/avatar.jpg');
  });

  it('displays key statistics', () => {
    render(<ProfileHeader {...defaultProps} />);

    expect(screen.getByText('50')).toBeInTheDocument(); // Total tickets
    expect(screen.getByText('$1,000.00')).toBeInTheDocument(); // Total spent
    expect(screen.getByText('$500.00')).toBeInTheDocument(); // Total winnings
    expect(screen.getByText('10%')).toBeInTheDocument(); // Win rate
  });

  it('displays member since date', () => {
    render(<ProfileHeader {...defaultProps} />);

    expect(screen.getByText('1/1/2024')).toBeInTheDocument(); // Member since
  });

  it('shows edit profile button', () => {
    render(<ProfileHeader {...defaultProps} />);

    const editButton = screen.getByText('profile.editProfile');
    expect(editButton).toBeInTheDocument();
  });

  it('handles edit profile button click', async () => {
    const user = userEvent.setup();
    render(<ProfileHeader {...defaultProps} />);

    const editButton = screen.getByText('profile.editProfile');
    await user.click(editButton);

    expect(defaultProps.onEditProfile).toHaveBeenCalledTimes(1);
  });

  it('shows upload avatar button', () => {
    render(<ProfileHeader {...defaultProps} />);

    const uploadButton = screen.getByText('profile.uploadAvatar');
    expect(uploadButton).toBeInTheDocument();
  });

  it('handles upload avatar button click', async () => {
    const user = userEvent.setup();
    render(<ProfileHeader {...defaultProps} />);

    const uploadButton = screen.getByText('profile.uploadAvatar');
    await user.click(uploadButton);

    expect(defaultProps.onUploadAvatar).toHaveBeenCalledTimes(1);
  });

  it('displays win rate with correct formatting', () => {
    render(<ProfileHeader {...defaultProps} />);

    expect(screen.getByText('10%')).toBeInTheDocument();
  });

  it('displays net profit with correct formatting', () => {
    render(<ProfileHeader {...defaultProps} />);

    expect(screen.getByText('-$500.00')).toBeInTheDocument();
  });

  it('displays current streak', () => {
    render(<ProfileHeader {...defaultProps} />);

    expect(screen.getByText('3')).toBeInTheDocument(); // Current streak
  });

  it('displays favorite category', () => {
    render(<ProfileHeader {...defaultProps} />);

    expect(screen.getByText('Electronics')).toBeInTheDocument();
  });

  it('displays best month', () => {
    render(<ProfileHeader {...defaultProps} />);

    expect(screen.getByText('January')).toBeInTheDocument();
  });

  it('handles user without avatar', () => {
    const userWithoutAvatar = {
      ...mockUser,
      avatar: null,
    };

    render(<ProfileHeader {...defaultProps} user={userWithoutAvatar} />);

    // Should show default avatar or placeholder
    const avatar = screen.getByAltText('John Doe');
    expect(avatar).toBeInTheDocument();
  });

  it('handles user with empty display name', () => {
    const userWithoutName = {
      ...mockUser,
      displayName: '',
    };

    render(<ProfileHeader {...defaultProps} user={userWithoutName} />);

    // Should show email as fallback
    expect(screen.getByText('test@example.com')).toBeInTheDocument();
  });

  it('displays statistics in correct format', () => {
    render(<ProfileHeader {...defaultProps} />);

    // Check for formatted currency
    expect(screen.getByText('$1,000.00')).toBeInTheDocument();
    expect(screen.getByText('$500.00')).toBeInTheDocument();
  });

  it('renders with correct CSS classes', () => {
    render(<ProfileHeader {...defaultProps} />);

    const header = screen.getByText('John Doe').closest('div');
    expect(header).toHaveClass(
      'bg-gradient-to-r',
      'from-blue-500',
      'to-purple-600'
    );
  });

  it('displays member since with correct formatting', () => {
    render(<ProfileHeader {...defaultProps} />);

    expect(screen.getByText('1/1/2024')).toBeInTheDocument();
  });

  it('handles zero statistics', () => {
    const zeroStats = {
      totalTickets: 0,
      totalSpent: 0,
      totalWinnings: 0,
      uniqueGames: 0,
      winningTickets: 0,
      winRate: 0,
      avgTicketPrice: 0,
      recentTickets: 0,
      netProfit: 0,
      favoriteCategory: 'None',
      currentStreak: 0,
      bestMonth: 'None',
    };

    render(<ProfileHeader {...defaultProps} statistics={zeroStats} />);

    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByText('None')).toBeInTheDocument();
  });

  it('displays profile actions section', () => {
    render(<ProfileHeader {...defaultProps} />);

    expect(screen.getByText('profile.actions')).toBeInTheDocument();
  });

  it('handles different user roles', () => {
    const adminUser = {
      ...mockUser,
      role: 'ADMIN' as const,
    };

    render(<ProfileHeader {...defaultProps} user={adminUser} />);

    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });

  it('displays statistics cards with correct structure', () => {
    render(<ProfileHeader {...defaultProps} />);

    // Check for statistics section
    expect(screen.getByText('profile.statistics')).toBeInTheDocument();
  });

  it('handles large numbers in statistics', () => {
    const largeStats = {
      ...mockStatistics,
      totalTickets: 10000,
      totalSpent: 100000,
      totalWinnings: 50000,
    };

    render(<ProfileHeader {...defaultProps} statistics={largeStats} />);

    expect(screen.getByText('10,000')).toBeInTheDocument();
    expect(screen.getByText('$100,000.00')).toBeInTheDocument();
  });

  it('displays user information section', () => {
    render(<ProfileHeader {...defaultProps} />);

    expect(screen.getByText('profile.userInfo')).toBeInTheDocument();
  });

  it('handles missing statistics gracefully', () => {
    const incompleteStats = {
      totalTickets: 10,
      totalSpent: 200,
      totalWinnings: 0,
      uniqueGames: 2,
      winningTickets: 0,
      winRate: 0,
      avgTicketPrice: 20,
      recentTickets: 0,
      netProfit: -200,
      favoriteCategory: 'None',
      currentStreak: 0,
      bestMonth: 'None',
    };

    render(<ProfileHeader {...defaultProps} statistics={incompleteStats} />);

    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });
});
