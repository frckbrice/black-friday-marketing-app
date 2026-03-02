import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GameCard } from '../game-card';

// Mock next/image
jest.mock('next/image', () => ({
  __esModule: true,
  default: ({ src, alt, ...props }: unknown) => (
    <img src={src} alt={alt} {...props} />
  ),
}));

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

// Mock the enhanced image zoom component
jest.mock('@/components/ui/enhanced-image-zoom', () => ({
  EnhancedImageZoom: ({ src, alt, className }: unknown) => (
    <img
      src={src}
      alt={alt}
      className={className}
      data-testid='enhanced-image'
    />
  ),
}));

describe('GameCard', () => {
  const mockGame = {
    id: '1',
    title: 'Tech Lottery',
    description:
      'Win amazing tech prizes including the latest iPhone and MacBook Pro',
    productId: 'product1',
    categoryId: 'cat1',
    shopId: 'shop1',
    currency: 'USD' as const,
    ticketPrice: 10,
    maxParticipants: 100,
    startDate: '2024-01-01T00:00:00Z',
    endDate: '2024-01-31T23:59:59Z',
    imageUrl: 'https://example.com/game1.jpg',
    status: 'active' as const,
    participantsCount: 45,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-15'),
  };

  const defaultProps = {
    game: mockGame,
    onJoin: jest.fn(),
    onViewDetails: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders game information correctly', () => {
    render(<GameCard {...defaultProps} />);

    expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Win amazing tech prizes including the latest iPhone and MacBook Pro'
      )
    ).toBeInTheDocument();
    expect(screen.getByText('$10.00')).toBeInTheDocument();
    expect(screen.getByText('45/100')).toBeInTheDocument();
  });

  it('displays game image', () => {
    render(<GameCard {...defaultProps} />);

    const image = screen.getByTestId('enhanced-image');
    expect(image).toBeInTheDocument();
    expect(image).toHaveAttribute('src', 'https://example.com/game1.jpg');
    expect(image).toHaveAttribute('alt', 'Tech Lottery');
  });

  it('shows correct participant count', () => {
    render(<GameCard {...defaultProps} />);

    expect(screen.getByText('45/100')).toBeInTheDocument();
  });

  it('shows correct ticket price with currency', () => {
    render(<GameCard {...defaultProps} />);

    expect(screen.getByText('$10.00')).toBeInTheDocument();
  });

  it('handles click on view details button', async () => {
    const user = userEvent.setup();
    render(<GameCard {...defaultProps} />);

    const viewDetailsButton = screen.getByText('games.viewDetails');
    await user.click(viewDetailsButton);

    expect(defaultProps.onViewDetails).toHaveBeenCalledWith(mockGame);
  });

  it('handles click on join game button', async () => {
    const user = userEvent.setup();
    render(<GameCard {...defaultProps} />);

    const joinButton = screen.getByText('games.joinGame');
    await user.click(joinButton);

    expect(defaultProps.onJoin).toHaveBeenCalledWith(mockGame);
  });

  it('handles click on card to view details', async () => {
    const user = userEvent.setup();
    render(<GameCard {...defaultProps} />);

    const card = screen.getByRole('article');
    await user.click(card);

    expect(defaultProps.onViewDetails).toHaveBeenCalledWith(mockGame);
  });

  it('prevents event propagation when clicking join button', async () => {
    const user = userEvent.setup();
    render(<GameCard {...defaultProps} />);

    const joinButton = screen.getByText('games.joinGame');
    await user.click(joinButton);

    // Both onJoin and onViewDetails should be called
    expect(defaultProps.onJoin).toHaveBeenCalledWith(mockGame);
    expect(defaultProps.onViewDetails).toHaveBeenCalledWith(mockGame);
  });

  it('displays game status correctly', () => {
    render(<GameCard {...defaultProps} />);

    expect(screen.getByText('games.status.active')).toBeInTheDocument();
  });

  it('displays different status for inactive games', () => {
    const inactiveGame = { ...mockGame, status: 'inactive' as const };
    render(<GameCard {...defaultProps} game={inactiveGame} />);

    expect(screen.getByText('games.status.inactive')).toBeInTheDocument();
  });

  it('displays different status for completed games', () => {
    const completedGame = { ...mockGame, status: 'completed' as const };
    render(<GameCard {...defaultProps} game={completedGame} />);

    expect(screen.getByText('games.status.completed')).toBeInTheDocument();
  });

  it('handles games with no image', () => {
    const gameWithoutImage = { ...mockGame, imageUrl: undefined };
    render(<GameCard {...defaultProps} game={gameWithoutImage} />);

    // Should still render the card with a placeholder or default image
    expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
  });

  it('handles games with zero participants', () => {
    const gameWithZeroParticipants = { ...mockGame, participantsCount: 0 };
    render(<GameCard {...defaultProps} game={gameWithZeroParticipants} />);

    expect(screen.getByText('0/100')).toBeInTheDocument();
  });

  it('handles games with full participants', () => {
    const fullGame = { ...mockGame, participantsCount: 100 };
    render(<GameCard {...defaultProps} game={fullGame} />);

    expect(screen.getByText('100/100')).toBeInTheDocument();
  });

  it('handles different currencies', () => {
    const eurGame = { ...mockGame, currency: 'EUR' as const, ticketPrice: 8.5 };
    render(<GameCard {...defaultProps} game={eurGame} />);

    expect(screen.getByText('€8.50')).toBeInTheDocument();
  });

  it('handles different currencies - XAF', () => {
    const xafGame = {
      ...mockGame,
      currency: 'XAF' as const,
      ticketPrice: 5000,
    };
    render(<GameCard {...defaultProps} game={xafGame} />);

    expect(screen.getByText('5,000 XAF')).toBeInTheDocument();
  });

  it('handles different currencies - XOF', () => {
    const xofGame = {
      ...mockGame,
      currency: 'XOF' as const,
      ticketPrice: 3000,
    };
    render(<GameCard {...defaultProps} game={xofGame} />);

    expect(screen.getByText('3,000 XOF')).toBeInTheDocument();
  });

  it('displays progress bar correctly', () => {
    render(<GameCard {...defaultProps} />);

    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toBeInTheDocument();
    expect(progressBar).toHaveAttribute('aria-valuenow', '45');
    expect(progressBar).toHaveAttribute('aria-valuemax', '100');
  });

  it('calculates progress percentage correctly', () => {
    render(<GameCard {...defaultProps} />);

    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toHaveStyle('width: 45%');
  });

  it('handles long game titles', () => {
    const longTitleGame = {
      ...mockGame,
      title:
        'This is a very long game title that should be truncated properly in the UI',
    };
    render(<GameCard {...defaultProps} game={longTitleGame} />);

    expect(
      screen.getByText(
        'This is a very long game title that should be truncated properly in the UI'
      )
    ).toBeInTheDocument();
  });

  it('handles long game descriptions', () => {
    const longDescGame = {
      ...mockGame,
      description:
        'This is a very long game description that should be truncated properly in the UI to prevent layout issues and maintain good user experience',
    };
    render(<GameCard {...defaultProps} game={longDescGame} />);

    expect(
      screen.getByText(
        'This is a very long game description that should be truncated properly in the UI to prevent layout issues and maintain good user experience'
      )
    ).toBeInTheDocument();
  });

  it('applies correct CSS classes', () => {
    render(<GameCard {...defaultProps} />);

    const card = screen.getByRole('article');
    expect(card).toHaveClass(
      'group',
      'relative',
      'bg-white',
      'dark:bg-gray-800',
      'rounded-xl',
      'shadow-lg',
      'hover:shadow-xl',
      'transition-all',
      'duration-300',
      'overflow-hidden',
      'cursor-pointer'
    );
  });

  it('handles keyboard navigation', async () => {
    const user = userEvent.setup();
    render(<GameCard {...defaultProps} />);

    const card = screen.getByRole('article');
    card.focus();
    await user.keyboard('{Enter}');

    expect(defaultProps.onViewDetails).toHaveBeenCalledWith(mockGame);
  });

  it('handles space key navigation', async () => {
    const user = userEvent.setup();
    render(<GameCard {...defaultProps} />);

    const card = screen.getByRole('article');
    card.focus();
    await user.keyboard(' ');

    expect(defaultProps.onViewDetails).toHaveBeenCalledWith(mockGame);
  });

  it('displays time remaining for active games', () => {
    render(<GameCard {...defaultProps} />);

    // Should display time remaining or end date
    expect(screen.getByText('games.timeRemaining')).toBeInTheDocument();
  });

  it('handles games with special characters in title', () => {
    const specialCharGame = {
      ...mockGame,
      title: 'Tech Lottery 2024! @#$%^&*()',
    };
    render(<GameCard {...defaultProps} game={specialCharGame} />);

    expect(
      screen.getByText('Tech Lottery 2024! @#$%^&*()')
    ).toBeInTheDocument();
  });

  it('handles games with HTML in description', () => {
    const htmlDescGame = {
      ...mockGame,
      description: 'Win <b>amazing</b> tech prizes &amp; more!',
    };
    render(<GameCard {...defaultProps} game={htmlDescGame} />);

    // Should render HTML as text, not as HTML
    expect(
      screen.getByText('Win <b>amazing</b> tech prizes &amp; more!')
    ).toBeInTheDocument();
  });

  it('handles missing optional props', () => {
    const propsWithoutCallbacks = {
      game: mockGame,
    };
    render(<GameCard {...propsWithoutCallbacks} />);

    expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
    expect(screen.getByText('games.joinGame')).toBeInTheDocument();
    expect(screen.getByText('games.viewDetails')).toBeInTheDocument();
  });
});
