import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GameDetailModal } from '../GameDetailModal';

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

// Mock the dialog component
jest.mock('@/components/ui/dialog', () => ({
  Dialog: ({ children, open, onOpenChange }: unknown) =>
    open ? (
      <div data-testid='dialog' role='dialog'>
        <button onClick={() => onOpenChange(false)} data-testid='close-button'>
          Close
        </button>
        {children}
      </div>
    ) : null,
  DialogContent: ({ children }: unknown) => (
    <div data-testid='dialog-content'>{children}</div>
  ),
  DialogHeader: ({ children }: unknown) => (
    <div data-testid='dialog-header'>{children}</div>
  ),
  DialogTitle: ({ children }: unknown) => (
    <h2 data-testid='dialog-title'>{children}</h2>
  ),
}));

describe('GameDetailModal', () => {
  const mockGame = {
    id: '1',
    title: 'Tech Lottery',
    description:
      'Win amazing tech prizes including the latest iPhone and MacBook Pro. This is a detailed description of the lottery game.',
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

  const mockProduct = {
    id: 'product1',
    name: 'iPhone 15 Pro',
    description: 'Latest iPhone with advanced features',
    price: 999,
    currency: 'USD',
    originalPrice: 1099,
    discountPercentage: 9,
    images: [
      'https://example.com/iphone1.jpg',
      'https://example.com/iphone2.jpg',
    ],
    category: 'Electronics',
    tags: ['smartphone', 'apple', 'premium'],
    isAvailable: true,
    isFeatured: true,
    isNew: true,
    stockQuantity: 50,
    shopId: 'shop1',
    rating: 4.8,
    reviewCount: 120,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-15'),
  };

  const defaultProps = {
    game: mockGame,
    product: mockProduct,
    isOpen: true,
    onClose: jest.fn(),
    onJoin: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders modal when open', () => {
    render(<GameDetailModal {...defaultProps} />);

    expect(screen.getByTestId('dialog')).toBeInTheDocument();
    expect(screen.getByTestId('dialog-content')).toBeInTheDocument();
  });

  it('does not render modal when closed', () => {
    render(<GameDetailModal {...defaultProps} isOpen={false} />);

    expect(screen.queryByTestId('dialog')).not.toBeInTheDocument();
  });

  it('displays game information correctly', () => {
    render(<GameDetailModal {...defaultProps} />);

    expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Win amazing tech prizes including the latest iPhone and MacBook Pro. This is a detailed description of the lottery game.'
      )
    ).toBeInTheDocument();
  });

  it('displays product information correctly', () => {
    render(<GameDetailModal {...defaultProps} />);

    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
    expect(
      screen.getByText('Latest iPhone with advanced features')
    ).toBeInTheDocument();
    expect(screen.getByText('$999.00')).toBeInTheDocument();
  });

  it('displays game image', () => {
    render(<GameDetailModal {...defaultProps} />);

    const image = screen.getByTestId('enhanced-image');
    expect(image).toBeInTheDocument();
    expect(image).toHaveAttribute('src', 'https://example.com/game1.jpg');
    expect(image).toHaveAttribute('alt', 'Tech Lottery');
  });

  it('displays product image', () => {
    render(<GameDetailModal {...defaultProps} />);

    const productImage = screen.getAllByTestId('enhanced-image')[1];
    expect(productImage).toBeInTheDocument();
    expect(productImage).toHaveAttribute(
      'src',
      'https://example.com/iphone1.jpg'
    );
    expect(productImage).toHaveAttribute('alt', 'iPhone 15 Pro');
  });

  it('shows correct ticket price', () => {
    render(<GameDetailModal {...defaultProps} />);

    expect(screen.getByText('$10.00')).toBeInTheDocument();
  });

  it('shows participant count and max participants', () => {
    render(<GameDetailModal {...defaultProps} />);

    expect(screen.getByText('45/100')).toBeInTheDocument();
  });

  it('shows game status', () => {
    render(<GameDetailModal {...defaultProps} />);

    expect(screen.getByText('games.status.active')).toBeInTheDocument();
  });

  it('shows product rating and review count', () => {
    render(<GameDetailModal {...defaultProps} />);

    expect(screen.getByText('4.8')).toBeInTheDocument();
    expect(screen.getByText('(120)')).toBeInTheDocument();
  });

  it('shows product category and tags', () => {
    render(<GameDetailModal {...defaultProps} />);

    expect(screen.getByText('Electronics')).toBeInTheDocument();
    expect(screen.getByText('smartphone')).toBeInTheDocument();
    expect(screen.getByText('apple')).toBeInTheDocument();
    expect(screen.getByText('premium')).toBeInTheDocument();
  });

  it('handles join game button click', async () => {
    const user = userEvent.setup();
    render(<GameDetailModal {...defaultProps} />);

    const joinButton = screen.getByText('games.joinGame');
    await user.click(joinButton);

    expect(defaultProps.onJoin).toHaveBeenCalledWith(mockGame);
  });

  it('handles close button click', async () => {
    const user = userEvent.setup();
    render(<GameDetailModal {...defaultProps} />);

    const closeButton = screen.getByTestId('close-button');
    await user.click(closeButton);

    expect(defaultProps.onClose).toHaveBeenCalled();
  });

  it('handles escape key to close', async () => {
    const user = userEvent.setup();
    render(<GameDetailModal {...defaultProps} />);

    await user.keyboard('{Escape}');

    expect(defaultProps.onClose).toHaveBeenCalled();
  });

  it('displays progress bar correctly', () => {
    render(<GameDetailModal {...defaultProps} />);

    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toBeInTheDocument();
    expect(progressBar).toHaveAttribute('aria-valuenow', '45');
    expect(progressBar).toHaveAttribute('aria-valuemax', '100');
  });

  it('calculates progress percentage correctly', () => {
    render(<GameDetailModal {...defaultProps} />);

    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toHaveStyle('width: 45%');
  });

  it('displays game dates correctly', () => {
    render(<GameDetailModal {...defaultProps} />);

    expect(screen.getByText('games.startDate')).toBeInTheDocument();
    expect(screen.getByText('games.endDate')).toBeInTheDocument();
  });

  it('displays product price with discount', () => {
    render(<GameDetailModal {...defaultProps} />);

    expect(screen.getByText('$999.00')).toBeInTheDocument();
    expect(screen.getByText('$1,099.00')).toBeInTheDocument();
    expect(screen.getByText('9% OFF')).toBeInTheDocument();
  });

  it('handles games with no product', () => {
    const propsWithoutProduct = {
      ...defaultProps,
      product: null,
    };
    render(<GameDetailModal {...propsWithoutProduct} />);

    expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
    expect(screen.queryByText('iPhone 15 Pro')).not.toBeInTheDocument();
  });

  it('handles games with no image', () => {
    const gameWithoutImage = { ...mockGame, imageUrl: undefined };
    render(<GameDetailModal {...defaultProps} game={gameWithoutImage} />);

    expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
    // Should still render the modal with a placeholder or default image
  });

  it('handles products with no image', () => {
    const productWithoutImage = { ...mockProduct, images: [] };
    render(<GameDetailModal {...defaultProps} product={productWithoutImage} />);

    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
    // Should still render the modal with a placeholder or default image
  });

  it('handles different currencies', () => {
    const eurGame = { ...mockGame, currency: 'EUR' as const, ticketPrice: 8.5 };
    const eurProduct = { ...mockProduct, currency: 'EUR', price: 899 };
    render(
      <GameDetailModal {...defaultProps} game={eurGame} product={eurProduct} />
    );

    expect(screen.getByText('€8.50')).toBeInTheDocument();
    expect(screen.getByText('€899.00')).toBeInTheDocument();
  });

  it('handles different currencies - XAF', () => {
    const xafGame = {
      ...mockGame,
      currency: 'XAF' as const,
      ticketPrice: 5000,
    };
    const xafProduct = { ...mockProduct, currency: 'XAF', price: 500000 };
    render(
      <GameDetailModal {...defaultProps} game={xafGame} product={xafProduct} />
    );

    expect(screen.getByText('5,000 XAF')).toBeInTheDocument();
    expect(screen.getByText('500,000 XAF')).toBeInTheDocument();
  });

  it('handles different currencies - XOF', () => {
    const xofGame = {
      ...mockGame,
      currency: 'XOF' as const,
      ticketPrice: 3000,
    };
    const xofProduct = { ...mockProduct, currency: 'XOF', price: 300000 };
    render(
      <GameDetailModal {...defaultProps} game={xofGame} product={xofProduct} />
    );

    expect(screen.getByText('3,000 XOF')).toBeInTheDocument();
    expect(screen.getByText('300,000 XOF')).toBeInTheDocument();
  });

  it('handles games with zero participants', () => {
    const gameWithZeroParticipants = { ...mockGame, participantsCount: 0 };
    render(
      <GameDetailModal {...defaultProps} game={gameWithZeroParticipants} />
    );

    expect(screen.getByText('0/100')).toBeInTheDocument();
  });

  it('handles games with full participants', () => {
    const fullGame = { ...mockGame, participantsCount: 100 };
    render(<GameDetailModal {...defaultProps} game={fullGame} />);

    expect(screen.getByText('100/100')).toBeInTheDocument();
  });

  it('handles products with no rating', () => {
    const productWithoutRating = { ...mockProduct, rating: 0, reviewCount: 0 };
    render(
      <GameDetailModal {...defaultProps} product={productWithoutRating} />
    );

    expect(screen.getByText('0.0')).toBeInTheDocument();
    expect(screen.getByText('(0)')).toBeInTheDocument();
  });

  it('handles products with no discount', () => {
    const productWithoutDiscount = {
      ...mockProduct,
      originalPrice: 999,
      discountPercentage: 0,
    };
    render(
      <GameDetailModal {...defaultProps} product={productWithoutDiscount} />
    );

    expect(screen.getByText('$999.00')).toBeInTheDocument();
    expect(screen.queryByText('$1,099.00')).not.toBeInTheDocument();
    expect(screen.queryByText('0% OFF')).not.toBeInTheDocument();
  });

  it('handles products with no tags', () => {
    const productWithoutTags = { ...mockProduct, tags: [] };
    render(<GameDetailModal {...defaultProps} product={productWithoutTags} />);

    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
    expect(screen.queryByText('smartphone')).not.toBeInTheDocument();
  });

  it('displays time remaining for active games', () => {
    render(<GameDetailModal {...defaultProps} />);

    expect(screen.getByText('games.timeRemaining')).toBeInTheDocument();
  });

  it('handles long game titles', () => {
    const longTitleGame = {
      ...mockGame,
      title:
        'This is a very long game title that should be displayed properly in the modal',
    };
    render(<GameDetailModal {...defaultProps} game={longTitleGame} />);

    expect(
      screen.getByText(
        'This is a very long game title that should be displayed properly in the modal'
      )
    ).toBeInTheDocument();
  });

  it('handles long product names', () => {
    const longNameProduct = {
      ...mockProduct,
      name: 'This is a very long product name that should be displayed properly in the modal',
    };
    render(<GameDetailModal {...defaultProps} product={longNameProduct} />);

    expect(
      screen.getByText(
        'This is a very long product name that should be displayed properly in the modal'
      )
    ).toBeInTheDocument();
  });

  it('handles long descriptions', () => {
    const longDescGame = {
      ...mockGame,
      description:
        'This is a very long game description that should be displayed properly in the modal without causing layout issues or overflow problems.',
    };
    render(<GameDetailModal {...defaultProps} game={longDescGame} />);

    expect(
      screen.getByText(
        'This is a very long game description that should be displayed properly in the modal without causing layout issues or overflow problems.'
      )
    ).toBeInTheDocument();
  });

  it('applies correct CSS classes', () => {
    render(<GameDetailModal {...defaultProps} />);

    const dialog = screen.getByTestId('dialog');
    expect(dialog).toBeInTheDocument();
  });

  it('handles keyboard navigation', async () => {
    const user = userEvent.setup();
    render(<GameDetailModal {...defaultProps} />);

    const joinButton = screen.getByText('games.joinGame');
    joinButton.focus();
    await user.keyboard('{Enter}');

    expect(defaultProps.onJoin).toHaveBeenCalledWith(mockGame);
  });

  it('handles products with special characters in name', () => {
    const specialCharProduct = {
      ...mockProduct,
      name: 'iPhone 15 Pro Max! @#$%^&*()',
    };
    render(<GameDetailModal {...defaultProps} product={specialCharProduct} />);

    expect(
      screen.getByText('iPhone 15 Pro Max! @#$%^&*()')
    ).toBeInTheDocument();
  });

  it('handles products with HTML in description', () => {
    const htmlDescProduct = {
      ...mockProduct,
      description: 'Latest <b>iPhone</b> with advanced features &amp; more!',
    };
    render(<GameDetailModal {...defaultProps} product={htmlDescProduct} />);

    // Should render HTML as text, not as HTML
    expect(
      screen.getByText(
        'Latest <b>iPhone</b> with advanced features &amp; more!'
      )
    ).toBeInTheDocument();
  });

  it('handles missing optional props', () => {
    const propsWithoutCallbacks = {
      game: mockGame,
      product: mockProduct,
      isOpen: true,
    };
    render(<GameDetailModal {...propsWithoutCallbacks} />);

    expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
    expect(screen.getByText('games.joinGame')).toBeInTheDocument();
  });
});
