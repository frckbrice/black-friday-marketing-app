import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { EnhancedVendorDashboard } from '../enhanced-vendor-dashboard';

// Mock useAuth
jest.mock('@/lib/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 'test-vendor-1',
      firstName: 'John',
      email: 'vendor@example.com',
    },
    loading: false,
  }),
}));

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

// Mock all the vendor API hooks
jest.mock('@/hooks/useApi', () => ({
  useVendorGames: jest.fn(),
  useVendorStats: jest.fn(),
}));

jest.mock('@/hooks/useVendorApi', () => ({
  useVendorAnalytics: jest.fn(),
  useVendorOrders: jest.fn(),
  useVendorParticipationChart: jest.fn(),
  useVendorProducts: jest.fn(),
  useVendorRevenueChart: jest.fn(),
  useVendorShopStats: jest.fn(),
}));

// Mock Next.js Link
jest.mock('next/link', () => {
  return ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  );
});

// Mock Recharts components
jest.mock('recharts', () => ({
  Area: () => <div data-testid='area-chart' />,
  AreaChart: ({ children }: { children: React.ReactNode }) => (
    <div data-testid='area-chart'>{children}</div>
  ),
  Bar: () => <div data-testid='bar-chart' />,
  BarChart: ({ children }: { children: React.ReactNode }) => (
    <div data-testid='bar-chart'>{children}</div>
  ),
  CartesianGrid: () => <div data-testid='cartesian-grid' />,
  Line: () => <div data-testid='line-chart' />,
  LineChart: ({ children }: { children: React.ReactNode }) => (
    <div data-testid='line-chart'>{children}</div>
  ),
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid='responsive-container'>{children}</div>
  ),
  Tooltip: () => <div data-testid='tooltip' />,
  XAxis: () => <div data-testid='x-axis' />,
  YAxis: () => <div data-testid='y-axis' />,
}));

// Mock the API hooks
const mockUseVendorShopStats = require('@/hooks/useVendorApi')
  .useVendorShopStats as jest.Mock;
const mockUseVendorProducts = require('@/hooks/useVendorApi')
  .useVendorProducts as jest.Mock;
const mockUseVendorOrders = require('@/hooks/useVendorApi')
  .useVendorOrders as jest.Mock;
const mockUseVendorAnalytics = require('@/hooks/useVendorApi')
  .useVendorAnalytics as jest.Mock;
const mockUseVendorStats = require('@/hooks/useApi')
  .useVendorStats as jest.Mock;
const mockUseVendorGames = require('@/hooks/useApi')
  .useVendorGames as jest.Mock;
const mockUseVendorRevenueChart = require('@/hooks/useVendorApi')
  .useVendorRevenueChart as jest.Mock;
const mockUseVendorParticipationChart = require('@/hooks/useVendorApi')
  .useVendorParticipationChart as jest.Mock;

const mockShopStats = {
  totalRevenue: 50000,
  monthlyRevenue: 5000,
  totalProducts: 25,
  totalOrders: 150,
  shopName: 'Test Shop',
  shopRating: 4.5,
  followersCount: 1200,
  totalViews: 50000,
  conversionRate: 3.2,
  activeProducts: 20,
  totalLikes: 500,
  monthlyOrders: 25,
};

const mockGameStats = {
  totalGames: 10,
  activeGames: 5,
  totalRevenue: 30000,
  monthlyRevenue: 3000,
  totalParticipants: 500,
};

const mockProducts = {
  data: [
    {
      id: 'product-1',
      name: 'Test Product 1',
      price: 99.99,
    },
  ],
};

const mockOrders = {
  data: [
    {
      id: 'order-1',
      orderNumber: 'ORD-001',
      total: 199.99,
      status: 'delivered',
      createdAt: new Date('2024-01-01'),
    },
  ],
};

const mockAnalytics = {
  revenueChart: [
    { date: '2024-01-01', revenue: 1000 },
    { date: '2024-01-02', revenue: 1500 },
  ],
  participationChart: [
    { date: '2024-01-01', orders: 10 },
    { date: '2024-01-02', orders: 15 },
  ],
};

const mockRevenueData = [
  { date: '2024-01-01', revenue: 2000 },
  { date: '2024-01-02', revenue: 2500 },
];

const mockParticipationData = [
  { date: '2024-01-01', participants: 50 },
  { date: '2024-01-02', participants: 75 },
];

describe('EnhancedVendorDashboard', () => {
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
        <EnhancedVendorDashboard />
      </QueryClientProvider>
    );
  };

  beforeEach(() => {
    jest.clearAllMocks();

    mockUseVendorShopStats.mockReturnValue({
      data: mockShopStats,
      isLoading: false,
    });

    mockUseVendorProducts.mockReturnValue({
      data: mockProducts,
      isLoading: false,
    });

    mockUseVendorOrders.mockReturnValue({
      data: mockOrders,
      isLoading: false,
    });

    mockUseVendorAnalytics.mockReturnValue({
      data: mockAnalytics,
      isLoading: false,
    });

    mockUseVendorStats.mockReturnValue({
      data: mockGameStats,
      isLoading: false,
    });

    mockUseVendorGames.mockReturnValue({
      data: [],
      isLoading: false,
    });

    mockUseVendorRevenueChart.mockReturnValue({
      data: mockRevenueData,
      isLoading: false,
    });

    mockUseVendorParticipationChart.mockReturnValue({
      data: mockParticipationData,
      isLoading: false,
    });
  });

  it('renders dashboard header correctly', () => {
    renderComponent();

    expect(
      screen.getByText(/vendor\.welcomeMessage.*John/)
    ).toBeInTheDocument();
    expect(screen.getByText('Test Shop')).toBeInTheDocument();
  });

  it('displays action buttons', () => {
    renderComponent();

    expect(screen.getByText('vendor.createGame')).toBeInTheDocument();
    expect(screen.getByText('vendor.addProduct')).toBeInTheDocument();
  });

  it('shows tab navigation', () => {
    renderComponent();

    expect(screen.getByText('vendor.overview')).toBeInTheDocument();
    expect(screen.getByText('vendor.shop')).toBeInTheDocument();
    expect(screen.getByText('vendor.games')).toBeInTheDocument();
  });

  it('displays overview stats correctly', () => {
    renderComponent();

    // Total revenue (shop + games)
    expect(screen.getByText('$80,000')).toBeInTheDocument(); // 50000 + 30000
    expect(screen.getByText('vendor.totalRevenue')).toBeInTheDocument();

    // Monthly revenue
    expect(screen.getByText('$8,000')).toBeInTheDocument(); // 5000 + 3000
    expect(screen.getByText('vendor.monthlyRevenue')).toBeInTheDocument();

    // Total items
    expect(screen.getByText('35')).toBeInTheDocument(); // 25 + 10
    expect(screen.getByText('vendor.totalItems')).toBeInTheDocument();

    // Total orders
    expect(screen.getByText('150')).toBeInTheDocument();
    expect(screen.getByText('vendor.totalOrders')).toBeInTheDocument();
  });

  it('displays shop rating and followers', () => {
    renderComponent();

    expect(screen.getByText('4.5')).toBeInTheDocument();
    expect(screen.getByText('vendor.shopRating')).toBeInTheDocument();
    expect(screen.getByText('vendor.followers')).toBeInTheDocument();
  });

  it('shows charts in overview tab', () => {
    renderComponent();

    expect(screen.getByText('vendor.revenueChart')).toBeInTheDocument();
    expect(screen.getByText('vendor.ordersChart')).toBeInTheDocument();
    expect(screen.getAllByTestId('area-chart')).toHaveLength(2);
    expect(screen.getAllByTestId('line-chart')).toHaveLength(2);
  });

  it('switches to shop tab and shows shop stats', async () => {
    const user = userEvent.setup();
    renderComponent();

    const shopTab = screen.getByText('vendor.shop');
    await user.click(shopTab);

    expect(screen.getByText('vendor.shopRevenue')).toBeInTheDocument();
    expect(screen.getByText('vendor.activeProducts')).toBeInTheDocument();
    expect(screen.getByText('vendor.totalLikes')).toBeInTheDocument();
    expect(screen.getByText('vendor.monthlyOrders')).toBeInTheDocument();
  });

  it('shows recent orders in shop tab', async () => {
    const user = userEvent.setup();
    renderComponent();

    const shopTab = screen.getByText('vendor.shop');
    await user.click(shopTab);

    expect(screen.getByText('vendor.recentOrders')).toBeInTheDocument();
    expect(screen.getByText('#ORD-001')).toBeInTheDocument();
    expect(screen.getByText('$199.99')).toBeInTheDocument();
  });

  it('switches to games tab and shows game stats', async () => {
    const user = userEvent.setup();
    renderComponent();

    const gamesTab = screen.getByText('vendor.games');
    await user.click(gamesTab);

    expect(screen.getByText('vendor.totalGames')).toBeInTheDocument();
    expect(screen.getByText('vendor.activeGames')).toBeInTheDocument();
    expect(screen.getByText('vendor.gameRevenue')).toBeInTheDocument();
    expect(screen.getByText('vendor.totalParticipants')).toBeInTheDocument();
  });

  it('shows game revenue chart in games tab', async () => {
    const user = userEvent.setup();
    renderComponent();

    const gamesTab = screen.getByText('vendor.games');
    await user.click(gamesTab);

    expect(screen.getByText('vendor.gameRevenueChart')).toBeInTheDocument();
    expect(screen.getAllByTestId('bar-chart')).toHaveLength(2);
  });

  it('handles loading state', () => {
    mockUseVendorShopStats.mockReturnValue({
      data: null,
      isLoading: true,
    });

    renderComponent();

    // Should show loading skeletons
    expect(document.querySelectorAll('.animate-pulse')).toHaveLength(10); // 8 cards + 2 charts
  });

  it('handles missing shop stats gracefully', () => {
    mockUseVendorShopStats.mockReturnValue({
      data: null,
      isLoading: false,
    });

    renderComponent();

    // Should still render with default values
    expect(
      screen.getByText('vendor.welcomeMessage, John!')
    ).toBeInTheDocument();
  });

  it('handles missing analytics data', () => {
    mockUseVendorAnalytics.mockReturnValue({
      data: null,
      isLoading: false,
    });

    renderComponent();

    // Should render without charts
    expect(screen.queryByText('vendor.revenueChart')).not.toBeInTheDocument();
    expect(screen.queryByText('vendor.ordersChart')).not.toBeInTheDocument();
  });

  it('handles empty orders data', () => {
    mockUseVendorOrders.mockReturnValue({
      data: { data: [] },
      isLoading: false,
    });

    renderComponent();

    const shopTab = screen.getByText('vendor.shop');
    userEvent.click(shopTab);

    // Should not show recent orders section
    expect(screen.queryByText('vendor.recentOrders')).not.toBeInTheDocument();
  });
});
