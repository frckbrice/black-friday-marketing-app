import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import ProductDetailsPage from '../ProductDetailsPage';

// Mock useAuth
jest.mock('@/lib/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 'test-user-1',
      email: 'test@example.com',
      displayName: 'Test User',
    },
    loading: false,
  }),
}));

// Mock all the hooks and dependencies
jest.mock('../../api/queries', () => ({
  useProduct: jest.fn(),
  useShopsProducts: jest.fn(),
}));

jest.mock('../../api/mutations', () => ({
  useLikeProduct: jest.fn(),
  useShareProduct: jest.fn(),
  usePlayGame: jest.fn(),
  useBuyNow: jest.fn(),
}));

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => ({
    push: jest.fn(),
    back: jest.fn(),
  })),
  useParams: jest.fn(() => ({ id: 'test-product' })),
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

jest.mock('next-themes', () => ({
  useTheme: () => ({ theme: 'light' }),
}));

jest.mock('next/image', () => ({
  __esModule: true,
  default: ({ src, alt, ...props }: unknown) => (
    <img src={src} alt={alt} {...props} />
  ),
}));

// Mock the API hooks
const mockUseProduct = require('../../api/queries').useProduct as jest.Mock;
const mockUseShopsProducts = require('../../api/queries')
  .useShopsProducts as jest.Mock;
const mockUseLikeProduct = require('../../api/mutations')
  .useLikeProduct as jest.Mock;
const mockUseShareProduct = require('../../api/mutations')
  .useShareProduct as jest.Mock;
const mockUsePlayGame = require('../../api/mutations').usePlayGame as jest.Mock;
const mockUseBuyNow = require('../../api/mutations').useBuyNow as jest.Mock;

const mockProduct = {
  id: 'test-product',
  name: 'Test Product',
  description: 'Test product description',
  price: 99.99,
  currency: 'USD',
  images: ['https://example.com/image1.jpg', 'https://example.com/image2.jpg'],
  status: 'ACTIVE',
  stockQuantity: 10,
  category: 'Electronics',
  shopId: 'shop-1',
  shop: {
    id: 'shop-1',
    name: 'Test Shop',
    description: 'Test shop description',
    isVerified: true,
  },
  features: ['Feature 1', 'Feature 2'],
  specifications: {
    'Screen Size': '6.1 inches',
    Storage: '128GB',
  },
  reviews: [
    {
      id: '1',
      userId: 'user-1',
      userName: 'John Doe',
      rating: 5,
      comment: 'Great product!',
      createdAt: new Date('2024-01-01'),
    },
  ],
  averageRating: 5,
  totalReviews: 1,
  sizes: ['S', 'M', 'L', 'XL'],
};

const mockRelatedProducts = [
  {
    id: 'related-1',
    name: 'Related Product',
    price: 79.99,
    currency: 'USD',
    images: ['https://example.com/related1.jpg'],
    shop: { name: 'Test Shop' },
  },
];

describe('ProductDetailsPage', () => {
  const createTestQueryClient = () =>
    new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

  const renderComponent = () => {
    const queryClient = createTestQueryClient();
    return render(
      <QueryClientProvider client={queryClient}>
        <ProductDetailsPage />
      </QueryClientProvider>
    );
  };

  beforeAll(() => {
    // Mock navigator APIs once
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: jest.fn() },
      writable: true,
      configurable: true,
    });
    Object.defineProperty(navigator, 'share', {
      value: jest.fn(),
      writable: true,
      configurable: true,
    });
  });

  beforeEach(() => {
    jest.clearAllMocks();

    mockUseProduct.mockReturnValue({
      data: mockProduct,
      isLoading: false,
      error: null,
    });

    mockUseShopsProducts.mockReturnValue({
      data: mockRelatedProducts,
      isLoading: false,
      error: null,
    });

    mockUseLikeProduct.mockReturnValue({
      mutate: jest.fn(),
    });

    mockUseShareProduct.mockReturnValue({
      mutate: jest.fn(),
    });

    mockUsePlayGame.mockReturnValue({
      mutate: jest.fn(),
    });

    mockUseBuyNow.mockReturnValue({
      mutate: jest.fn(),
    });
  });

  it('renders product information correctly', () => {
    renderComponent();

    expect(screen.getByText('Test Product')).toBeInTheDocument();
    expect(screen.getByText(/Test product description/)).toBeInTheDocument();
    expect(screen.getByText(/\$99\.99/)).toBeInTheDocument();
    expect(screen.getByAltText('Test Product')).toBeInTheDocument();
  });

  it('shows product features', () => {
    renderComponent();

    expect(screen.getByText('Feature 1')).toBeInTheDocument();
    expect(screen.getByText('Feature 2')).toBeInTheDocument();
  });

  it('shows product specifications', async () => {
    const user = userEvent.setup();
    renderComponent();

    const specificationsTab = screen.getByText('product.specifications');
    await user.click(specificationsTab);

    expect(screen.getByText('Screen Size')).toBeInTheDocument();
    expect(screen.getByText('6.1 inches')).toBeInTheDocument();
  });

  it('handles loading state', () => {
    mockUseProduct.mockReturnValue({
      data: null,
      isLoading: true,
      error: null,
    });

    renderComponent();

    // Should show loading skeleton
    expect(document.querySelector('.animate-pulse')).toBeInTheDocument();
  });

  it('handles error state', () => {
    mockUseProduct.mockReturnValue({
      data: null,
      isLoading: false,
      error: new Error('Product not found'),
    });

    renderComponent();

    expect(screen.getByText('error.productNotFound')).toBeInTheDocument();
  });

  it('shows related products', () => {
    renderComponent();

    expect(screen.getByText('product.relatedProducts')).toBeInTheDocument();
    expect(screen.getByText('Related Product')).toBeInTheDocument();
  });

  it('shows size options', () => {
    renderComponent();

    expect(screen.getByText('S')).toBeInTheDocument();
    expect(screen.getByText('M')).toBeInTheDocument();
    expect(screen.getByText('L')).toBeInTheDocument();
    expect(screen.getByText('XL')).toBeInTheDocument();
  });
});
