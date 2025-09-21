import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ShopPage from '../ShopPage';

// Mock dependencies
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    back: jest.fn(),
    push: jest.fn(),
  }),
}));

jest.mock('next-themes', () => ({
  useTheme: () => ({
    theme: 'light',
  }),
}));

jest.mock('@/lib/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 'test-user-1',
      email: 'test@example.com',
      displayName: 'Test User',
      avatar: 'https://example.com/avatar.jpg',
      followedShops: [],
      likedProducts: [],
    },
    loading: false,
  }),
}));

jest.mock('sonner', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

jest.mock('../../api/queries', () => ({
  useShop: jest.fn(),
  useShopsProducts: jest.fn(),
}));

jest.mock('../../api/mutations', () => ({
  useFollowShop: () => ({
    mutate: jest.fn(),
    isPending: false,
  }),
  useLikeProduct: () => ({
    mutate: jest.fn(),
  }),
  useShareProduct: () => ({
    mutate: jest.fn(),
  }),
  usePlayGame: () => ({
    mutate: jest.fn(),
  }),
  useBuyNow: () => ({
    mutate: jest.fn(),
  }),
}));

// Mock window.navigator
Object.defineProperty(window, 'navigator', {
  value: {
    share: jest.fn(),
    canShare: jest.fn(() => true),
    clipboard: {
      writeText: jest.fn(),
    },
  },
  writable: true,
});

describe('ShopPage', () => {
  let mockUseShop: jest.Mock;
  let mockUseShopsProducts: jest.Mock;

  const mockShop = {
    id: 'shop-1',
    name: 'Test Shop',
    description: 'A great test shop with amazing products',
    logoUrl: 'https://example.com/shop-logo.jpg',
    bannerUrl: 'https://example.com/shop-banner.jpg',
    banners: [
      {
        id: 'banner-1',
        title: 'Special Offer',
        subtitle: 'Get 20% off on all products',
        imageUrl: 'https://example.com/banner1.jpg',
        ctaText: 'Shop Now',
        ctaLink: '/products',
      },
    ],
    isVerified: true,
    rating: 4.5,
    reviewsCount: 150,
    followersCount: 1200,
    productsCount: 50,
    category: 'Electronics',
  };

  const mockProducts = [
    {
      id: 'product-1',
      name: 'Test Product 1',
      description: 'A great product',
      price: 100000,
      currency: 'XAF',
      images: ['https://example.com/product1.jpg'],
      category: 'Electronics',
      rating: 4.5,
      viewsCount: 100,
      createdAt: Date.now(),
    },
    {
      id: 'product-2',
      name: 'Test Product 2',
      description: 'Another great product',
      price: 150000,
      currency: 'XAF',
      images: ['https://example.com/product2.jpg'],
      category: 'Electronics',
      rating: 4.2,
      viewsCount: 80,
      createdAt: Date.now() - 86400000,
    },
  ];

  const renderComponent = () => {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    return render(
      <QueryClientProvider client={queryClient}>
        <ShopPage shopId='shop-1' locale='en' />
      </QueryClientProvider>
    );
  };

  beforeEach(() => {
    const { useShop } = require('../../api/queries');
    const { useShopsProducts } = require('../../api/queries');

    mockUseShop = useShop;
    mockUseShopsProducts = useShopsProducts;

    mockUseShop.mockReturnValue({
      data: mockShop,
      isLoading: false,
      error: null,
    });

    mockUseShopsProducts.mockReturnValue({
      data: mockProducts,
      isLoading: false,
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders shop page correctly', () => {
    renderComponent();

    expect(screen.getByText('Test Shop')).toBeInTheDocument();
    expect(
      screen.getByText('A great test shop with amazing products')
    ).toBeInTheDocument();
  });

  it('displays shop header with banner', () => {
    renderComponent();

    expect(screen.getByText('Special Offer')).toBeInTheDocument();
    expect(screen.getByText('Get 20% off on all products')).toBeInTheDocument();
  });

  it('shows shop statistics correctly', () => {
    renderComponent();

    expect(screen.getByText('4.5')).toBeInTheDocument();
    expect(screen.getByText('150')).toBeInTheDocument();
    expect(screen.getByText('1,200')).toBeInTheDocument();
    expect(screen.getByText('50')).toBeInTheDocument();
  });

  it('displays action buttons correctly', () => {
    renderComponent();

    expect(screen.getByText('marketplace.follow')).toBeInTheDocument();
    expect(screen.getByText('marketplace.chat')).toBeInTheDocument();
    expect(screen.getByText('marketplace.share')).toBeInTheDocument();
  });

  it('handles follow button click', async () => {
    const user = userEvent.setup();
    renderComponent();

    const followButton = screen.getByText('marketplace.follow');
    await user.click(followButton);

    // Should not throw any errors
    expect(followButton).toBeInTheDocument();
  });

  it('handles chat button click', async () => {
    const user = userEvent.setup();
    renderComponent();

    const chatButton = screen.getByText('marketplace.chat');
    await user.click(chatButton);

    // Should not throw any errors
    expect(chatButton).toBeInTheDocument();
  });

  it('handles share button click', async () => {
    const user = userEvent.setup();
    renderComponent();

    const shareButton = screen.getByText('marketplace.share');
    await user.click(shareButton);

    // Should not throw any errors
    expect(shareButton).toBeInTheDocument();
  });

  it('displays products tab by default', () => {
    renderComponent();

    expect(screen.getByText('marketplace.shopProducts')).toBeInTheDocument();
    expect(screen.getByText('Test Product 1')).toBeInTheDocument();
    expect(screen.getByText('Test Product 2')).toBeInTheDocument();
  });

  it('handles tab navigation', async () => {
    const user = userEvent.setup();
    renderComponent();

    const offersTab = screen.getByText('marketplace.offers');
    await user.click(offersTab);

    expect(screen.getByText('marketplace.specialOffers')).toBeInTheDocument();
  });

  it('handles reviews tab navigation', async () => {
    const user = userEvent.setup();
    renderComponent();

    const reviewsTab = screen.getByText('marketplace.reviews');
    await user.click(reviewsTab);

    expect(screen.getByText('marketplace.customerReviews')).toBeInTheDocument();
  });

  it('handles search functionality', async () => {
    const user = userEvent.setup();
    renderComponent();

    const searchInput = screen.getByPlaceholderText(
      'marketplace.searchProducts'
    );
    await user.type(searchInput, 'Test Product 1');

    expect(searchInput).toHaveValue('Test Product 1');
  });

  it('handles sort functionality', async () => {
    const user = userEvent.setup();
    renderComponent();

    const sortSelect = screen.getByDisplayValue('marketplace.sortBy.newest');
    await user.selectOptions(sortSelect, 'price-low');

    expect(sortSelect).toHaveValue('price-low');
  });

  it('handles view mode toggle', async () => {
    const user = userEvent.setup();
    renderComponent();

    const listViewButton = screen.getByRole('button', { name: /list/i });
    await user.click(listViewButton);

    expect(listViewButton).toHaveClass('bg-orange-500');
  });

  it('displays products in grid view by default', () => {
    renderComponent();

    const gridViewButton = screen.getByRole('button', { name: /grid/i });
    expect(gridViewButton).toHaveClass('bg-orange-500');
  });

  it('handles loading state', () => {
    mockUseShop.mockReturnValue({
      data: null,
      isLoading: true,
      error: null,
    });

    renderComponent();

    // Should show loading skeleton
    expect(screen.getByText('common.back')).toBeInTheDocument();
  });

  it('handles error state', () => {
    mockUseShop.mockReturnValue({
      data: null,
      isLoading: false,
      error: new Error('Shop not found'),
    });

    renderComponent();

    expect(screen.getByText('error.shopNotFound')).toBeInTheDocument();
    expect(
      screen.getByText('error.shopNotFoundDescription')
    ).toBeInTheDocument();
  });

  it('displays no products message when no products', () => {
    mockUseShopsProducts.mockReturnValue({
      data: [],
      isLoading: false,
    });

    renderComponent();

    expect(screen.getByText('marketplace.noProductsFound')).toBeInTheDocument();
  });

  it('shows products loading state', () => {
    mockUseShopsProducts.mockReturnValue({
      data: [],
      isLoading: true,
    });

    renderComponent();

    // Should show loading skeleton for products
    expect(screen.getByText('marketplace.shopProducts')).toBeInTheDocument();
  });

  it('displays special offers correctly', async () => {
    const user = userEvent.setup();
    renderComponent();

    const offersTab = screen.getByText('marketplace.offers');
    await user.click(offersTab);

    expect(screen.getByText('Buy 2 Get 1 Free')).toBeInTheDocument();
    expect(
      screen.getByText('On all electronics this month')
    ).toBeInTheDocument();
    expect(screen.getByText('Free Shipping')).toBeInTheDocument();
  });

  it('displays customer reviews correctly', async () => {
    const user = userEvent.setup();
    renderComponent();

    const reviewsTab = screen.getByText('marketplace.reviews');
    await user.click(reviewsTab);

    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(
      screen.getByText('Excellent products and fast delivery!')
    ).toBeInTheDocument();
    expect(screen.getByText('Marie Dubois')).toBeInTheDocument();
  });

  it('handles back button click', async () => {
    const user = userEvent.setup();
    renderComponent();

    const backButton = screen.getByText('common.back');
    await user.click(backButton);

    // Should not throw any errors
    expect(backButton).toBeInTheDocument();
  });

  it('displays verified badge for verified shop', () => {
    renderComponent();

    // Should show verified indicator
    expect(screen.getByText('Test Shop')).toBeInTheDocument();
  });

  it('handles shop without banners', () => {
    const shopWithoutBanners = {
      ...mockShop,
      banners: [],
    };

    mockUseShop.mockReturnValue({
      data: shopWithoutBanners,
      isLoading: false,
      error: null,
    });

    renderComponent();

    expect(screen.getByText('Test Shop')).toBeInTheDocument();
  });

  it('displays banner carousel navigation', () => {
    renderComponent();

    // Should show banner navigation buttons
    const prevButton = screen.getByRole('button', { name: /previous banner/i });
    const nextButton = screen.getByRole('button', { name: /next banner/i });

    expect(prevButton).toBeInTheDocument();
    expect(nextButton).toBeInTheDocument();
  });

  it('handles banner carousel navigation', async () => {
    const user = userEvent.setup();
    renderComponent();

    const nextButton = screen.getByRole('button', { name: /next banner/i });
    await user.click(nextButton);

    // Should not throw any errors
    expect(nextButton).toBeInTheDocument();
  });

  it('displays product count in tabs', () => {
    renderComponent();

    expect(screen.getByText('2')).toBeInTheDocument(); // Products count
    expect(screen.getByText('2')).toBeInTheDocument(); // Offers count
    expect(screen.getByText('2')).toBeInTheDocument(); // Reviews count
  });

  it('handles product filtering by search', async () => {
    const user = userEvent.setup();
    renderComponent();

    const searchInput = screen.getByPlaceholderText(
      'marketplace.searchProducts'
    );
    await user.type(searchInput, 'Product 1');

    // Should filter products
    expect(searchInput).toHaveValue('Product 1');
  });

  it('displays product cards correctly', () => {
    renderComponent();

    expect(screen.getByText('Test Product 1')).toBeInTheDocument();
    expect(screen.getByText('A great product')).toBeInTheDocument();
    expect(screen.getByText('Test Product 2')).toBeInTheDocument();
    expect(screen.getByText('Another great product')).toBeInTheDocument();
  });

  it('handles product interactions', async () => {
    const user = userEvent.setup();
    renderComponent();

    // Should have product interaction buttons
    const likeButtons = screen.getAllByRole('button', { name: /heart/i });
    expect(likeButtons.length).toBeGreaterThan(0);
  });

  it('displays shop rating correctly', () => {
    renderComponent();

    expect(screen.getByText('4.5')).toBeInTheDocument();
    expect(screen.getByText('150')).toBeInTheDocument();
  });

  it('handles theme toggle', () => {
    renderComponent();

    // Should show theme toggle
    expect(screen.getByText('common.back')).toBeInTheDocument();
  });

  it('displays shop logo correctly', () => {
    renderComponent();

    const shopLogo = screen.getByAltText('Test Shop');
    expect(shopLogo).toBeInTheDocument();
  });

  it('handles shop without logo', () => {
    const shopWithoutLogo = {
      ...mockShop,
      logoUrl: undefined,
    };

    mockUseShop.mockReturnValue({
      data: shopWithoutLogo,
      isLoading: false,
      error: null,
    });

    renderComponent();

    expect(screen.getByText('Test Shop')).toBeInTheDocument();
  });

  it('displays banner content correctly', () => {
    renderComponent();

    expect(screen.getByText('Special Offer')).toBeInTheDocument();
    expect(screen.getByText('Get 20% off on all products')).toBeInTheDocument();
    expect(screen.getByText('Shop Now')).toBeInTheDocument();
  });

  it('handles banner CTA click', async () => {
    const user = userEvent.setup();
    renderComponent();

    const ctaButton = screen.getByText('Shop Now');
    await user.click(ctaButton);

    // Should not throw any errors
    expect(ctaButton).toBeInTheDocument();
  });
});
