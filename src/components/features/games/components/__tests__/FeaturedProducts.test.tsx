import { CartProvider } from '@/contexts/CartContext';
import { render, screen } from '@testing-library/react';
import { FeaturedProducts } from '../FeaturedProducts';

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

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

// Mock ErrorBoundary
jest.mock('../../../performance/ErrorBoundary', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

// Helper function to render with CartProvider
const renderWithCartProvider = (component: React.ReactElement) => {
  return render(<CartProvider>{component}</CartProvider>);
};

describe('FeaturedProducts', () => {
  const mockProducts = [
    {
      id: '1',
      name: 'iPhone 15 Pro',
      description: 'Latest iPhone with advanced features',
      price: 999,
      currency: 'USD',
      originalPrice: 1099,
      discountPercentage: 9,
      images: ['https://example.com/iphone1.jpg'],
      category: 'Electronics',
      tags: ['smartphone', 'apple'],
      isAvailable: true,
      isFeatured: true,
      isNew: true,
      stockQuantity: 50,
      shopId: 'shop1',
      shop: {
        id: 'shop1',
        name: 'Apple Store',
        description: 'Official Apple Store',
        logo: 'https://example.com/apple-logo.jpg',
        rating: 4.8,
        reviewCount: 120,
        isVerified: true,
        isActive: true,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      rating: 4.8,
      reviewCount: 120,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-15'),
    },
    {
      id: '2',
      name: 'Samsung Galaxy S24',
      description: 'Latest Samsung flagship',
      price: 899,
      currency: 'USD',
      originalPrice: 999,
      discountPercentage: 10,
      images: ['https://example.com/galaxy1.jpg'],
      category: 'Electronics',
      tags: ['smartphone', 'samsung'],
      isAvailable: true,
      isFeatured: true,
      isNew: false,
      stockQuantity: 30,
      shopId: 'shop2',
      shop: {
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
      rating: 4.6,
      reviewCount: 95,
      createdAt: new Date('2024-01-10'),
      updatedAt: new Date('2024-01-20'),
    },
  ];

  const defaultProps = {
    products: mockProducts,
    locale: 'en',
    onLikeProduct: jest.fn(),
    onFollowShop: jest.fn(),
    onPlayGame: jest.fn(),
    onBuyNow: jest.fn(),
    onShare: jest.fn(),
    likedProducts: new Set(),
    followedShops: new Set(),
    loading: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders featured products section', () => {
    renderWithCartProvider(<FeaturedProducts {...defaultProps} />);

    expect(screen.getByText('games.featuredProducts')).toBeInTheDocument();
    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
    expect(screen.getByText('Samsung Galaxy S24')).toBeInTheDocument();
  });

  it('renders view all products link', () => {
    renderWithCartProvider(<FeaturedProducts {...defaultProps} />);

    const viewAllLink = screen.getByText('games.viewAllProducts');
    expect(viewAllLink).toBeInTheDocument();
    expect(viewAllLink.closest('a')).toHaveAttribute('href', '/products');
  });

  it('renders product cards with correct props', () => {
    renderWithCartProvider(<FeaturedProducts {...defaultProps} />);

    // Check that ProductCard components are rendered
    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
    expect(
      screen.getByText('Latest iPhone with advanced features')
    ).toBeInTheDocument();
    expect(screen.getByText('Samsung Galaxy S24')).toBeInTheDocument();
    expect(screen.getByText('Latest Samsung flagship')).toBeInTheDocument();
  });

  it('shows loading state when loading is true', () => {
    renderWithCartProvider(
      <FeaturedProducts {...defaultProps} loading={true} />
    );

    // Should show loading skeleton
    expect(document.querySelector('.animate-pulse')).toBeInTheDocument();
  });

  it('returns null when no products', () => {
    const { container } = renderWithCartProvider(
      <FeaturedProducts {...defaultProps} products={[]} />
    );

    expect(container.firstChild).toBeNull();
  });

  it('handles empty products array', () => {
    renderWithCartProvider(
      <FeaturedProducts {...defaultProps} products={[]} />
    );

    expect(
      screen.queryByText('games.featuredProducts')
    ).not.toBeInTheDocument();
  });

  it('passes correct props to ProductCard components', () => {
    const onLikeProduct = jest.fn();
    const onFollowShop = jest.fn();
    const onPlayGame = jest.fn();
    const onBuyNow = jest.fn();
    const onShare = jest.fn();
    const likedProducts = new Set(['1']);
    const followedShops = new Set(['shop1']);

    renderWithCartProvider(
      <FeaturedProducts
        {...defaultProps}
        onLikeProduct={onLikeProduct}
        onFollowShop={onFollowShop}
        onPlayGame={onPlayGame}
        onBuyNow={onBuyNow}
        onShare={onShare}
        likedProducts={likedProducts}
        followedShops={followedShops}
      />
    );

    // The component should render without errors
    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
  });

  it('applies custom className', () => {
    const { container } = renderWithCartProvider(
      <FeaturedProducts {...defaultProps} className='custom-class' />
    );

    expect(container.firstChild).toHaveClass('custom-class');
  });

  it('renders with correct section structure', () => {
    renderWithCartProvider(<FeaturedProducts {...defaultProps} />);

    // Check for section title
    expect(screen.getByText('games.featuredProducts')).toBeInTheDocument();

    // Check for view all link
    expect(screen.getByText('games.viewAllProducts')).toBeInTheDocument();

    // Check for products grid
    const productsGrid = screen.getByText('iPhone 15 Pro').closest('.grid');
    expect(productsGrid).toBeInTheDocument();
  });

  it('handles single product correctly', () => {
    const singleProduct = [mockProducts[0]];

    renderWithCartProvider(
      <FeaturedProducts {...defaultProps} products={singleProduct} />
    );

    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
    expect(screen.queryByText('Samsung Galaxy S24')).not.toBeInTheDocument();
  });

  it('memoizes products correctly', () => {
    const { rerender } = renderWithCartProvider(
      <FeaturedProducts {...defaultProps} />
    );

    // First render
    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();

    // Re-render with same products
    rerender(<FeaturedProducts {...defaultProps} />);

    // Should still render the same products
    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
  });
});
