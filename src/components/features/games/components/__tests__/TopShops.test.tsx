import { render, screen } from '@testing-library/react';
import { TopShops } from '../TopShops';

// Mock next/link
jest.mock('next/link', () => {
  const MockLink = ({
    children,
    href,
  }: {
    children: React.ReactNode;
    href: string;
  }) => <a href={href}>{children}</a>;
  MockLink.displayName = 'MockLink';
  return MockLink;
});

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

// Mock social components
jest.mock('@/components/features/social', () => ({
  ChatButton: ({ targetId, targetType, targetName }: unknown) => (
    <button data-testid={`chat-button-${targetId}`}>
      Chat with {targetName}
    </button>
  ),
  FollowButton: ({ targetId, targetName }: unknown) => (
    <button data-testid={`follow-button-${targetId}`}>
      Follow {targetName}
    </button>
  ),
}));

// Add display names for mock components
const mockSocial = require('@/components/features/social');
if (mockSocial.ChatButton) mockSocial.ChatButton.displayName = 'ChatButton';
if (mockSocial.FollowButton)
  mockSocial.FollowButton.displayName = 'FollowButton';

describe('TopShops', () => {
  const mockShops = [
    {
      id: 'shop1',
      name: 'Apple Store',
      description: 'Official Apple Store with latest products',
      logo: 'https://example.com/apple-logo.jpg',
      rating: 4.8,
      reviewCount: 120,
      isVerified: true,
      isActive: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
    {
      id: 'shop2',
      name: 'Samsung Store',
      description: 'Official Samsung Store',
      logo: 'https://example.com/samsung-logo.jpg',
      rating: 4.6,
      reviewCount: 95,
      isVerified: true,
      isActive: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
    {
      id: 'shop3',
      name: 'Tech Hub',
      description: 'Your one-stop tech shop',
      logo: 'https://example.com/tech-hub-logo.jpg',
      rating: 4.4,
      reviewCount: 78,
      isVerified: false,
      isActive: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
  ];

  const defaultProps = {
    shops: mockShops,
    loading: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders top shops section with correct title', () => {
    render(<TopShops {...defaultProps} />);

    expect(screen.getByText('marketplace.topShops.title')).toBeInTheDocument();
    expect(
      screen.getByText('marketplace.topShops.subtitle')
    ).toBeInTheDocument();
  });

  it('renders view all shops link', () => {
    render(<TopShops {...defaultProps} />);

    const viewAllLink = screen.getByText('marketplace.topShops.viewAll');
    expect(viewAllLink).toBeInTheDocument();
    expect(viewAllLink.closest('a')).toHaveAttribute('href', '/shops');
  });

  it('renders all shops in the list', () => {
    render(<TopShops {...defaultProps} />);

    expect(screen.getByText('Apple Store')).toBeInTheDocument();
    expect(
      screen.getByText('Official Apple Store with latest products')
    ).toBeInTheDocument();
    expect(screen.getByText('Samsung Store')).toBeInTheDocument();
    expect(screen.getByText('Official Samsung Store')).toBeInTheDocument();
    expect(screen.getByText('Tech Hub')).toBeInTheDocument();
    expect(screen.getByText('Your one-stop tech shop')).toBeInTheDocument();
  });

  it('renders shop ratings and review counts', () => {
    render(<TopShops {...defaultProps} />);

    expect(screen.getByText('4.8')).toBeInTheDocument();
    expect(screen.getByText('120')).toBeInTheDocument();
    expect(screen.getByText('4.6')).toBeInTheDocument();
    expect(screen.getByText('95')).toBeInTheDocument();
    expect(screen.getByText('4.4')).toBeInTheDocument();
    expect(screen.getByText('78')).toBeInTheDocument();
  });

  it('renders shop logos', () => {
    render(<TopShops {...defaultProps} />);

    const images = screen.getAllByRole('img');
    expect(images).toHaveLength(3);
    expect(images[0]).toHaveAttribute(
      'src',
      'https://example.com/apple-logo.jpg'
    );
    expect(images[1]).toHaveAttribute(
      'src',
      'https://example.com/samsung-logo.jpg'
    );
    expect(images[2]).toHaveAttribute(
      'src',
      'https://example.com/tech-hub-logo.jpg'
    );
  });

  it('renders verification badges for verified shops', () => {
    render(<TopShops {...defaultProps} />);

    // Apple Store and Samsung Store should have verification badges
    expect(screen.getByText('marketplace.verified')).toBeInTheDocument();
  });

  it('renders social interaction buttons', () => {
    render(<TopShops {...defaultProps} />);

    expect(screen.getByTestId('chat-button-shop1')).toBeInTheDocument();
    expect(screen.getByTestId('follow-button-shop1')).toBeInTheDocument();
    expect(screen.getByTestId('chat-button-shop2')).toBeInTheDocument();
    expect(screen.getByTestId('follow-button-shop2')).toBeInTheDocument();
  });

  it('handles empty shops array', () => {
    const { container } = render(<TopShops {...defaultProps} shops={[]} />);

    expect(container.firstChild).toBeNull();
  });

  it('shows loading state when loading is true', () => {
    render(<TopShops {...defaultProps} loading={true} />);

    // Should show loading skeleton
    expect(document.querySelector('.animate-pulse')).toBeInTheDocument();
  });

  it('applies custom className', () => {
    const { container } = render(
      <TopShops {...defaultProps} className='custom-class' />
    );

    expect(container.firstChild).toHaveClass('custom-class');
  });

  it('renders shop links correctly', () => {
    render(<TopShops {...defaultProps} />);

    const shopLinks = screen.getAllByRole('link');
    // Should have view all link + shop links
    expect(shopLinks.length).toBeGreaterThan(1);
  });

  it('handles shops without logos', () => {
    const shopsWithoutLogos = [
      {
        ...mockShops[0],
        logo: undefined,
      },
    ];

    render(<TopShops {...defaultProps} shops={shopsWithoutLogos} />);

    expect(screen.getByText('Apple Store')).toBeInTheDocument();
    // Should show placeholder or default image
  });

  it('renders star ratings correctly', () => {
    render(<TopShops {...defaultProps} />);

    // Should have star icons for ratings
    const starIcons = screen.getAllByTestId('star-icon');
    expect(starIcons.length).toBeGreaterThan(0);
  });

  it('handles shops with zero reviews', () => {
    const shopsWithZeroReviews = [
      {
        ...mockShops[0],
        reviewCount: 0,
      },
    ];

    render(<TopShops {...defaultProps} shops={shopsWithZeroReviews} />);

    expect(screen.getByText('Apple Store')).toBeInTheDocument();
    expect(screen.getByText('0')).toBeInTheDocument();
  });

  it('handles shops with high ratings', () => {
    const shopsWithHighRatings = [
      {
        ...mockShops[0],
        rating: 5.0,
      },
    ];

    render(<TopShops {...defaultProps} shops={shopsWithHighRatings} />);

    expect(screen.getByText('5.0')).toBeInTheDocument();
  });

  it('renders with correct responsive classes', () => {
    const { container } = render(<TopShops {...defaultProps} />);

    // Check for responsive grid classes
    const gridContainer = container.querySelector('.grid');
    expect(gridContainer).toHaveClass(
      'grid-cols-1',
      'sm:grid-cols-2',
      'lg:grid-cols-3'
    );
  });

  it('handles long shop names gracefully', () => {
    const shopsWithLongNames = [
      {
        ...mockShops[0],
        name: 'Very Long Shop Name That Should Be Handled Properly',
      },
    ];

    render(<TopShops {...defaultProps} shops={shopsWithLongNames} />);

    expect(
      screen.getByText('Very Long Shop Name That Should Be Handled Properly')
    ).toBeInTheDocument();
  });

  it('handles shops with special characters in names', () => {
    const shopsWithSpecialChars = [
      {
        ...mockShops[0],
        name: 'Shop & Co. (Official)',
      },
    ];

    render(<TopShops {...defaultProps} shops={shopsWithSpecialChars} />);

    expect(screen.getByText('Shop & Co. (Official)')).toBeInTheDocument();
  });

  it('renders shop descriptions with proper truncation', () => {
    const shopsWithLongDescriptions = [
      {
        ...mockShops[0],
        description:
          'This is a very long description that should be truncated properly to fit within the card layout and maintain good visual appearance',
      },
    ];

    render(<TopShops {...defaultProps} shops={shopsWithLongDescriptions} />);

    expect(
      screen.getByText(
        'This is a very long description that should be truncated properly to fit within the card layout and maintain good visual appearance'
      )
    ).toBeInTheDocument();
  });
});
