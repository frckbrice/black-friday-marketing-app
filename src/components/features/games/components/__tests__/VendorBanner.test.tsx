import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { VendorBanner } from '../VendorBanner';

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

// Mock OptimizedImage
jest.mock('../../../performance/OptimizedImage', () => ({
  __esModule: true,
  default: ({ src, alt, className }: unknown) => (
    <img
      src={src}
      alt={alt}
      className={className}
      data-testid='optimized-image'
    />
  ),
}));

// Mock Button component
jest.mock('../../../globals', () => ({
  Button: ({ children, onClick, className, ...props }: unknown) => (
    <button onClick={onClick} className={className} {...props}>
      {children}
    </button>
  ),
}));

describe('VendorBanner', () => {
  const mockBanners = [
    {
      id: 'banner1',
      title: 'Special Offer',
      description: 'Get 50% off on all products',
      imageUrl: 'https://example.com/banner1.jpg',
      link: '/special-offer',
      isActive: true,
      priority: 1,
      startDate: Date.now() - 86400000, // 1 day ago
      endDate: Date.now() + 86400000, // 1 day from now
      createdAt: Date.now(),
      updatedAt: Date.now(),
      type: 'VENDOR_PROMOTION' as const,
    },
    {
      id: 'banner2',
      title: 'New Arrivals',
      description: 'Check out our latest products',
      imageUrl: 'https://example.com/banner2.jpg',
      link: '/new-arrivals',
      isActive: true,
      priority: 2,
      startDate: Date.now() - 172800000, // 2 days ago
      endDate: Date.now() + 172800000, // 2 days from now
      createdAt: Date.now(),
      updatedAt: Date.now(),
      type: 'PRODUCT_HIGHLIGHT' as const,
    },
  ];

  const defaultProps = {
    banners: mockBanners,
    onBannerClick: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('renders vendor banner with first banner', () => {
    render(<VendorBanner {...defaultProps} />);

    expect(screen.getByText('Special Offer')).toBeInTheDocument();
    expect(screen.getByText('Get 50% off on all products')).toBeInTheDocument();
    expect(screen.getByTestId('optimized-image')).toHaveAttribute(
      'src',
      'https://example.com/banner1.jpg'
    );
  });

  it('renders navigation arrows when multiple banners', () => {
    render(<VendorBanner {...defaultProps} />);

    expect(
      screen.getByRole('button', { name: /previous/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /next/i })).toBeInTheDocument();
  });

  it('navigates to next banner when next button is clicked', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    render(<VendorBanner {...defaultProps} />);

    // Initially shows first banner
    expect(screen.getByText('Special Offer')).toBeInTheDocument();

    // Click next button
    const nextButton = screen.getByRole('button', { name: /next/i });
    await user.click(nextButton);

    // Should show second banner
    expect(screen.getByText('New Arrivals')).toBeInTheDocument();
    expect(
      screen.getByText('Check out our latest products')
    ).toBeInTheDocument();
  });

  it('navigates to previous banner when previous button is clicked', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    render(<VendorBanner {...defaultProps} />);

    // Go to second banner first
    const nextButton = screen.getByRole('button', { name: /next/i });
    await user.click(nextButton);

    // Click previous button
    const prevButton = screen.getByRole('button', { name: /previous/i });
    await user.click(prevButton);

    // Should show first banner again
    expect(screen.getByText('Special Offer')).toBeInTheDocument();
  });

  it('auto-rotates banners every 5 seconds', async () => {
    render(<VendorBanner {...defaultProps} />);

    // Initially shows first banner
    expect(screen.getByText('Special Offer')).toBeInTheDocument();

    // Fast-forward 5 seconds
    jest.advanceTimersByTime(5000);

    await waitFor(() => {
      expect(screen.getByText('New Arrivals')).toBeInTheDocument();
    });
  });

  it('pauses auto-rotation on hover', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    render(<VendorBanner {...defaultProps} />);

    const bannerContainer = screen.getByText('Special Offer').closest('div');

    // Hover over banner
    await user.hover(bannerContainer!);

    // Fast-forward 5 seconds
    jest.advanceTimersByTime(5000);

    // Should still show first banner
    expect(screen.getByText('Special Offer')).toBeInTheDocument();
  });

  it('resumes auto-rotation on mouse leave', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    render(<VendorBanner {...defaultProps} />);

    const bannerContainer = screen.getByText('Special Offer').closest('div');

    // Hover and then leave
    await user.hover(bannerContainer!);
    await user.unhover(bannerContainer!);

    // Fast-forward 5 seconds
    jest.advanceTimersByTime(5000);

    await waitFor(() => {
      expect(screen.getByText('New Arrivals')).toBeInTheDocument();
    });
  });

  it('handles banner click', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    render(<VendorBanner {...defaultProps} />);

    const banner = screen.getByText('Special Offer');
    await user.click(banner);

    expect(defaultProps.onBannerClick).toHaveBeenCalledWith('banner1');
  });

  it('renders dots indicator for multiple banners', () => {
    render(<VendorBanner {...defaultProps} />);

    const dots = screen.getAllByRole('button');
    // Should have 2 dots + 2 navigation arrows = 4 buttons total
    expect(dots).toHaveLength(4);
  });

  it('handles single banner without navigation', () => {
    const singleBanner = [mockBanners[0]];
    render(<VendorBanner {...defaultProps} banners={singleBanner} />);

    expect(screen.getByText('Special Offer')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /previous/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /next/i })
    ).not.toBeInTheDocument();
  });

  it('handles empty banners array', () => {
    const { container } = render(
      <VendorBanner {...defaultProps} banners={[]} />
    );

    expect(container.firstChild).toBeNull();
  });

  it('applies custom className', () => {
    const { container } = render(
      <VendorBanner {...defaultProps} className='custom-class' />
    );

    expect(container.firstChild).toHaveClass('custom-class');
  });

  it('wraps around to first banner when going past last banner', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    render(<VendorBanner {...defaultProps} />);

    // Go to second banner
    const nextButton = screen.getByRole('button', { name: /next/i });
    await user.click(nextButton);
    expect(screen.getByText('New Arrivals')).toBeInTheDocument();

    // Click next again to wrap around
    await user.click(nextButton);
    expect(screen.getByText('Special Offer')).toBeInTheDocument();
  });

  it('wraps around to last banner when going before first banner', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    render(<VendorBanner {...defaultProps} />);

    // Click previous to wrap around to last banner
    const prevButton = screen.getByRole('button', { name: /previous/i });
    await user.click(prevButton);
    expect(screen.getByText('New Arrivals')).toBeInTheDocument();
  });

  it('shows correct banner information', () => {
    render(<VendorBanner {...defaultProps} />);

    expect(screen.getByText('Special Offer')).toBeInTheDocument();
    expect(screen.getByText('Get 50% off on all products')).toBeInTheDocument();
    expect(screen.getByTestId('optimized-image')).toHaveAttribute(
      'alt',
      'Special Offer'
    );
  });

  it('handles banner click with link', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    render(<VendorBanner {...defaultProps} />);

    const banner = screen.getByText('Special Offer');
    await user.click(banner);

    expect(defaultProps.onBannerClick).toHaveBeenCalledWith('banner1');
  });
});
