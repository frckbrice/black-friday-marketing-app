import { CartProvider } from '@/contexts/CartContext';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProductDetailModal } from '../ProductDetailModal';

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

// Helper function to render with CartProvider
const renderWithCartProvider = (component: React.ReactElement) => {
  return render(<CartProvider>{component}</CartProvider>);
};

describe('ProductDetailModal', () => {
  const mockProduct = {
    id: '1',
    name: 'iPhone 15 Pro',
    description: 'Latest iPhone with advanced features and stunning design',
    price: 999,
    currency: 'USD',
    originalPrice: 1099,
    discountPercentage: 9,
    images: [
      'https://example.com/iphone1.jpg',
      'https://example.com/iphone2.jpg',
      'https://example.com/iphone3.jpg',
    ],
    category: 'Electronics',
    tags: ['smartphone', 'apple', 'premium'],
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
    specifications: {
      Display: '6.1-inch Super Retina XDR',
      Processor: 'A17 Pro chip',
      Storage: '128GB, 256GB, 512GB, 1TB',
      Camera: '48MP Main, 12MP Ultra Wide, 12MP Telephoto',
    },
  };

  const mockReviews = [
    {
      id: 'review1',
      userId: 'user1',
      userName: 'John Doe',
      userAvatar: 'https://example.com/avatar1.jpg',
      rating: 5,
      content: 'Excellent phone, great camera quality!',
      helpfulCount: 12,
      createdAt: Date.now() - 86400000, // 1 day ago
      isVerified: true,
    },
    {
      id: 'review2',
      userId: 'user2',
      userName: 'Jane Smith',
      userAvatar: 'https://example.com/avatar2.jpg',
      rating: 4,
      content: 'Good phone but battery could be better.',
      helpfulCount: 8,
      createdAt: Date.now() - 172800000, // 2 days ago
      isVerified: false,
    },
  ];

  const mockRelatedProducts = [
    {
      ...mockProduct,
      id: '2',
      name: 'iPhone 15',
      price: 799,
    },
    {
      ...mockProduct,
      id: '3',
      name: 'iPhone 14 Pro',
      price: 899,
    },
  ];

  const defaultProps = {
    product: mockProduct,
    relatedProducts: mockRelatedProducts,
    reviews: mockReviews,
    isOpen: true,
    onClose: jest.fn(),
    onLikeProduct: jest.fn(),
    onFollowShop: jest.fn(),
    onPlayGame: jest.fn(),
    onBuyNow: jest.fn(),
    onShare: jest.fn(),
    likedProducts: new Set(),
    followedShops: new Set(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders product detail modal when open', () => {
    renderWithCartProvider(<ProductDetailModal {...defaultProps} />);

    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Latest iPhone with advanced features and stunning design'
      )
    ).toBeInTheDocument();
    expect(screen.getByText('$999.00')).toBeInTheDocument();
  });

  it('does not render when closed', () => {
    renderWithCartProvider(
      <ProductDetailModal {...defaultProps} isOpen={false} />
    );

    expect(screen.queryByText('iPhone 15 Pro')).not.toBeInTheDocument();
  });

  it('renders close button and handles close', async () => {
    const user = userEvent.setup();
    renderWithCartProvider(<ProductDetailModal {...defaultProps} />);

    const closeButton = screen.getByRole('button', { name: /close/i });
    expect(closeButton).toBeInTheDocument();

    await user.click(closeButton);
    expect(defaultProps.onClose).toHaveBeenCalled();
  });

  it('renders product images with navigation', () => {
    renderWithCartProvider(<ProductDetailModal {...defaultProps} />);

    // Should show first image
    expect(screen.getByAltText('iPhone 15 Pro')).toBeInTheDocument();

    // Should have navigation arrows
    expect(
      screen.getByRole('button', { name: /previous image/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /next image/i })
    ).toBeInTheDocument();
  });

  it('navigates through product images', async () => {
    const user = userEvent.setup();
    renderWithCartProvider(<ProductDetailModal {...defaultProps} />);

    const nextButton = screen.getByRole('button', { name: /next image/i });
    await user.click(nextButton);

    // Should show second image
    expect(screen.getByAltText('iPhone 15 Pro')).toHaveAttribute(
      'src',
      'https://example.com/iphone2.jpg'
    );
  });

  it('renders product tabs', () => {
    renderWithCartProvider(<ProductDetailModal {...defaultProps} />);

    expect(screen.getByText('Description')).toBeInTheDocument();
    expect(screen.getByText('Specifications')).toBeInTheDocument();
    expect(screen.getByText('Reviews (2)')).toBeInTheDocument();
  });

  it('switches between tabs', async () => {
    const user = userEvent.setup();
    renderWithCartProvider(<ProductDetailModal {...defaultProps} />);

    // Click on specifications tab
    const specsTab = screen.getByText('Specifications');
    await user.click(specsTab);

    expect(screen.getByText('Display')).toBeInTheDocument();
    expect(screen.getByText('6.1-inch Super Retina XDR')).toBeInTheDocument();
  });

  it('renders reviews tab with reviews', async () => {
    const user = userEvent.setup();
    renderWithCartProvider(<ProductDetailModal {...defaultProps} />);

    // Click on reviews tab
    const reviewsTab = screen.getByText('Reviews (2)');
    await user.click(reviewsTab);

    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(
      screen.getByText('Excellent phone, great camera quality!')
    ).toBeInTheDocument();
    expect(screen.getByText('Jane Smith')).toBeInTheDocument();
    expect(
      screen.getByText('Good phone but battery could be better.')
    ).toBeInTheDocument();
  });

  it('renders product rating and review count', () => {
    renderWithCartProvider(<ProductDetailModal {...defaultProps} />);

    expect(screen.getByText('4.8')).toBeInTheDocument();
    expect(screen.getByText('120')).toBeInTheDocument();
  });

  it('renders shop information', () => {
    renderWithCartProvider(<ProductDetailModal {...defaultProps} />);

    expect(screen.getByText('Apple Store')).toBeInTheDocument();
    expect(screen.getByText('Official Apple Store')).toBeInTheDocument();
  });

  it('renders action buttons', () => {
    renderWithCartProvider(<ProductDetailModal {...defaultProps} />);

    expect(screen.getByRole('button', { name: /like/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /share/i })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /add to cart/i })
    ).toBeInTheDocument();
  });

  it('handles like button click', async () => {
    const user = userEvent.setup();
    renderWithCartProvider(<ProductDetailModal {...defaultProps} />);

    const likeButton = screen.getByRole('button', { name: /like/i });
    await user.click(likeButton);

    expect(defaultProps.onLikeProduct).toHaveBeenCalledWith('1');
  });

  it('handles share button click', async () => {
    const user = userEvent.setup();
    renderWithCartProvider(<ProductDetailModal {...defaultProps} />);

    const shareButton = screen.getByRole('button', { name: /share/i });
    await user.click(shareButton);

    expect(defaultProps.onShare).toHaveBeenCalledWith('1');
  });

  it('handles buy now button click', async () => {
    const user = userEvent.setup();
    renderWithCartProvider(<ProductDetailModal {...defaultProps} />);

    const buyNowButton = screen.getByRole('button', { name: /buy now/i });
    await user.click(buyNowButton);

    expect(defaultProps.onBuyNow).toHaveBeenCalledWith('1', undefined);
  });

  it('renders related products', () => {
    renderWithCartProvider(<ProductDetailModal {...defaultProps} />);

    expect(screen.getByText('Related Products')).toBeInTheDocument();
    expect(screen.getByText('iPhone 15')).toBeInTheDocument();
    expect(screen.getByText('iPhone 14 Pro')).toBeInTheDocument();
  });

  it('handles product without images', () => {
    const productWithoutImages = {
      ...mockProduct,
      images: [],
    };

    renderWithCartProvider(
      <ProductDetailModal {...defaultProps} product={productWithoutImages} />
    );

    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
    // Should show placeholder or default image
  });

  it('handles product without specifications', () => {
    const productWithoutSpecs = {
      ...mockProduct,
      specifications: undefined,
    };

    renderWithCartProvider(
      <ProductDetailModal {...defaultProps} product={productWithoutSpecs} />
    );

    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
  });

  it('handles product without reviews', () => {
    renderWithCartProvider(
      <ProductDetailModal {...defaultProps} reviews={[]} />
    );

    expect(screen.getByText('Reviews (0)')).toBeInTheDocument();
  });

  it('handles product without related products', () => {
    renderWithCartProvider(
      <ProductDetailModal {...defaultProps} relatedProducts={[]} />
    );

    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
    expect(screen.queryByText('Related Products')).not.toBeInTheDocument();
  });

  it('renders discount information when available', () => {
    renderWithCartProvider(<ProductDetailModal {...defaultProps} />);

    expect(screen.getByText('$1,099.00')).toBeInTheDocument();
    expect(screen.getByText('9% OFF')).toBeInTheDocument();
  });

  it('renders stock information', () => {
    renderWithCartProvider(<ProductDetailModal {...defaultProps} />);

    expect(screen.getByText('50 in stock')).toBeInTheDocument();
  });

  it('handles out of stock product', () => {
    const outOfStockProduct = {
      ...mockProduct,
      stockQuantity: 0,
      isAvailable: false,
    };

    renderWithCartProvider(
      <ProductDetailModal {...defaultProps} product={outOfStockProduct} />
    );

    expect(screen.getByText('Out of stock')).toBeInTheDocument();
  });

  it('renders product tags', () => {
    renderWithCartProvider(<ProductDetailModal {...defaultProps} />);

    expect(screen.getByText('smartphone')).toBeInTheDocument();
    expect(screen.getByText('apple')).toBeInTheDocument();
    expect(screen.getByText('premium')).toBeInTheDocument();
  });

  it('handles product without tags', () => {
    const productWithoutTags = {
      ...mockProduct,
      tags: [],
    };

    renderWithCartProvider(
      <ProductDetailModal {...defaultProps} product={productWithoutTags} />
    );

    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
  });

  it('renders with correct modal structure', () => {
    renderWithCartProvider(<ProductDetailModal {...defaultProps} />);

    // Check for modal overlay
    const modalOverlay = screen
      .getByText('iPhone 15 Pro')
      .closest('[role="dialog"]');
    expect(modalOverlay).toBeInTheDocument();
  });

  it('handles escape key to close modal', async () => {
    const user = userEvent.setup();
    renderWithCartProvider(<ProductDetailModal {...defaultProps} />);

    await user.keyboard('{Escape}');
    expect(defaultProps.onClose).toHaveBeenCalled();
  });

  it('renders with correct responsive classes', () => {
    const { container } = renderWithCartProvider(
      <ProductDetailModal {...defaultProps} />
    );

    const modalContent = container.querySelector('.max-w-4xl');
    expect(modalContent).toBeInTheDocument();
  });
});
