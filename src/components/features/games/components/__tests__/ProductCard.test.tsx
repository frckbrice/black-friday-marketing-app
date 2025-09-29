import { CartProvider } from '@/contexts/CartContext';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProductCard } from '../ProductCard';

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

// Helper function to render with CartProvider
const renderWithCartProvider = (component: React.ReactElement) => {
  return render(<CartProvider>{component}</CartProvider>);
};

describe('ProductCard', () => {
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
    product: mockProduct,
    onViewDetails: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders product information correctly', () => {
    renderWithCartProvider(<ProductCard {...defaultProps} />);

    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Latest iPhone with advanced features and stunning design'
      )
    ).toBeInTheDocument();
    expect(screen.getByText('$999.00')).toBeInTheDocument();
    expect(screen.getByText('$1,099.00')).toBeInTheDocument();
    expect(screen.getByText('9% OFF')).toBeInTheDocument();
  });

  it('displays product image', () => {
    renderWithCartProvider(<ProductCard {...defaultProps} />);

    const image = screen.getByTestId('enhanced-image');
    expect(image).toBeInTheDocument();
    expect(image).toHaveAttribute('src', 'https://example.com/iphone1.jpg');
    expect(image).toHaveAttribute('alt', 'iPhone 15 Pro');
  });

  it('shows correct price with currency', () => {
    renderWithCartProvider(<ProductCard {...defaultProps} />);

    expect(screen.getByText('$999.00')).toBeInTheDocument();
  });

  it('shows original price when discounted', () => {
    renderWithCartProvider(<ProductCard {...defaultProps} />);

    expect(screen.getByText('$1,099.00')).toBeInTheDocument();
  });

  it('shows discount percentage', () => {
    renderWithCartProvider(<ProductCard {...defaultProps} />);

    expect(screen.getByText('9% OFF')).toBeInTheDocument();
  });

  it('shows rating and review count', () => {
    renderWithCartProvider(<ProductCard {...defaultProps} />);

    expect(screen.getByText('4.8')).toBeInTheDocument();
    expect(screen.getByText('(120)')).toBeInTheDocument();
  });

  it('shows stock quantity', () => {
    renderWithCartProvider(<ProductCard {...defaultProps} />);

    expect(screen.getByText('50')).toBeInTheDocument();
    expect(screen.getByText('marketplace.stock')).toBeInTheDocument();
  });

  it('displays featured badge', () => {
    renderWithCartProvider(<ProductCard {...defaultProps} />);

    expect(screen.getByText('marketplace.featured')).toBeInTheDocument();
  });

  it('displays new badge', () => {
    renderWithCartProvider(<ProductCard {...defaultProps} />);

    expect(screen.getByText('marketplace.new')).toBeInTheDocument();
  });

  it('handles click on view details button', async () => {
    const user = userEvent.setup();
    renderWithCartProvider(<ProductCard {...defaultProps} />);

    const viewDetailsButton = screen.getByText('marketplace.viewDetails');
    await user.click(viewDetailsButton);

    expect(defaultProps.onViewDetails).toHaveBeenCalledWith(mockProduct);
  });

  it('handles click on card to view details', async () => {
    const user = userEvent.setup();
    renderWithCartProvider(<ProductCard {...defaultProps} />);

    const card = screen.getByRole('article');
    await user.click(card);

    expect(defaultProps.onViewDetails).toHaveBeenCalledWith(mockProduct);
  });

  it('displays product status correctly', () => {
    renderWithCartProvider(<ProductCard {...defaultProps} />);

    expect(screen.getByText('marketplace.available')).toBeInTheDocument();
  });

  it('displays unavailable status for out of stock products', () => {
    const unavailableProduct = { ...mockProduct, isAvailable: false };
    renderWithCartProvider(
      <ProductCard {...defaultProps} product={unavailableProduct} />
    );

    expect(screen.getByText('marketplace.unavailable')).toBeInTheDocument();
  });

  it('handles products with no discount', () => {
    const noDiscountProduct = {
      ...mockProduct,
      originalPrice: 999,
      discountPercentage: 0,
    };
    renderWithCartProvider(
      <ProductCard {...defaultProps} product={noDiscountProduct} />
    );

    expect(screen.getByText('$999.00')).toBeInTheDocument();
    expect(screen.queryByText('$1,099.00')).not.toBeInTheDocument();
    expect(screen.queryByText('0% OFF')).not.toBeInTheDocument();
  });

  it('handles products with no rating', () => {
    const noRatingProduct = { ...mockProduct, rating: 0, reviewCount: 0 };
    renderWithCartProvider(
      <ProductCard {...defaultProps} product={noRatingProduct} />
    );

    expect(screen.getByText('0.0')).toBeInTheDocument();
    expect(screen.getByText('(0)')).toBeInTheDocument();
  });

  it('handles products with no stock', () => {
    const noStockProduct = { ...mockProduct, stockQuantity: 0 };
    renderWithCartProvider(
      <ProductCard {...defaultProps} product={noStockProduct} />
    );

    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByText('marketplace.outOfStock')).toBeInTheDocument();
  });

  it('handles different currencies', () => {
    const eurProduct = { ...mockProduct, currency: 'EUR', price: 899 };
    renderWithCartProvider(
      <ProductCard {...defaultProps} product={eurProduct} />
    );

    expect(screen.getByText('€899.00')).toBeInTheDocument();
  });

  it('handles different currencies - XAF', () => {
    const xafProduct = { ...mockProduct, currency: 'XAF', price: 500000 };
    renderWithCartProvider(
      <ProductCard {...defaultProps} product={xafProduct} />
    );

    expect(screen.getByText('500,000 XAF')).toBeInTheDocument();
  });

  it('handles different currencies - XOF', () => {
    const xofProduct = { ...mockProduct, currency: 'XOF', price: 300000 };
    renderWithCartProvider(
      <ProductCard {...defaultProps} product={xofProduct} />
    );

    expect(screen.getByText('300,000 XOF')).toBeInTheDocument();
  });

  it('handles products with no image', () => {
    const productWithoutImage = { ...mockProduct, images: [] };
    renderWithCartProvider(
      <ProductCard {...defaultProps} product={productWithoutImage} />
    );

    // Should still render the card with a placeholder or default image
    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
  });

  it('handles products with multiple images', () => {
    renderWithCartProvider(<ProductCard {...defaultProps} />);

    // Should display the first image
    const image = screen.getByTestId('enhanced-image');
    expect(image).toHaveAttribute('src', 'https://example.com/iphone1.jpg');
  });

  it('handles long product names', () => {
    const longNameProduct = {
      ...mockProduct,
      name: 'This is a very long product name that should be truncated properly in the UI',
    };
    renderWithCartProvider(
      <ProductCard {...defaultProps} product={longNameProduct} />
    );

    expect(
      screen.getByText(
        'This is a very long product name that should be truncated properly in the UI'
      )
    ).toBeInTheDocument();
  });

  it('handles long product descriptions', () => {
    const longDescProduct = {
      ...mockProduct,
      description:
        'This is a very long product description that should be truncated properly in the UI to prevent layout issues and maintain good user experience',
    };
    renderWithCartProvider(
      <ProductCard {...defaultProps} product={longDescProduct} />
    );

    expect(
      screen.getByText(
        'This is a very long product description that should be truncated properly in the UI to prevent layout issues and maintain good user experience'
      )
    ).toBeInTheDocument();
  });

  it('applies correct CSS classes', () => {
    renderWithCartProvider(<ProductCard {...defaultProps} />);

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
    renderWithCartProvider(<ProductCard {...defaultProps} />);

    const card = screen.getByRole('article');
    card.focus();
    await user.keyboard('{Enter}');

    expect(defaultProps.onViewDetails).toHaveBeenCalledWith(mockProduct);
  });

  it('handles space key navigation', async () => {
    const user = userEvent.setup();
    renderWithCartProvider(<ProductCard {...defaultProps} />);

    const card = screen.getByRole('article');
    card.focus();
    await user.keyboard(' ');

    expect(defaultProps.onViewDetails).toHaveBeenCalledWith(mockProduct);
  });

  it('displays category information', () => {
    renderWithCartProvider(<ProductCard {...defaultProps} />);

    expect(screen.getByText('Electronics')).toBeInTheDocument();
  });

  it('displays tags', () => {
    renderWithCartProvider(<ProductCard {...defaultProps} />);

    expect(screen.getByText('smartphone')).toBeInTheDocument();
    expect(screen.getByText('apple')).toBeInTheDocument();
    expect(screen.getByText('premium')).toBeInTheDocument();
  });

  it('handles products without tags', () => {
    const productWithoutTags = { ...mockProduct, tags: [] };
    renderWithCartProvider(
      <ProductCard {...defaultProps} product={productWithoutTags} />
    );

    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
    // Should not display any tags
    expect(screen.queryByText('smartphone')).not.toBeInTheDocument();
  });

  it('handles products with special characters in name', () => {
    const specialCharProduct = {
      ...mockProduct,
      name: 'iPhone 15 Pro Max! @#$%^&*()',
    };
    renderWithCartProvider(
      <ProductCard {...defaultProps} product={specialCharProduct} />
    );

    expect(
      screen.getByText('iPhone 15 Pro Max! @#$%^&*()')
    ).toBeInTheDocument();
  });

  it('handles products with HTML in description', () => {
    const htmlDescProduct = {
      ...mockProduct,
      description: 'Latest <b>iPhone</b> with advanced features &amp; more!',
    };
    renderWithCartProvider(
      <ProductCard {...defaultProps} product={htmlDescProduct} />
    );

    // Should render HTML as text, not as HTML
    expect(
      screen.getByText(
        'Latest <b>iPhone</b> with advanced features &amp; more!'
      )
    ).toBeInTheDocument();
  });

  it('handles missing optional props', () => {
    const propsWithoutCallback = {
      product: mockProduct,
    };
    renderWithCartProvider(<ProductCard {...propsWithoutCallback} />);

    expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
    expect(screen.getByText('marketplace.viewDetails')).toBeInTheDocument();
  });

  it('displays low stock warning when quantity is low', () => {
    const lowStockProduct = { ...mockProduct, stockQuantity: 5 };
    renderWithCartProvider(
      <ProductCard {...defaultProps} product={lowStockProduct} />
    );

    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('marketplace.lowStock')).toBeInTheDocument();
  });

  it('handles products with very high ratings', () => {
    const highRatingProduct = {
      ...mockProduct,
      rating: 5.0,
      reviewCount: 1000,
    };
    renderWithCartProvider(
      <ProductCard {...defaultProps} product={highRatingProduct} />
    );

    expect(screen.getByText('5.0')).toBeInTheDocument();
    expect(screen.getByText('(1,000)')).toBeInTheDocument();
  });

  it('handles products with decimal prices', () => {
    const decimalPriceProduct = { ...mockProduct, price: 999.99 };
    renderWithCartProvider(
      <ProductCard {...defaultProps} product={decimalPriceProduct} />
    );

    expect(screen.getByText('$999.99')).toBeInTheDocument();
  });
});
