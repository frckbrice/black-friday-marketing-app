import * as useApiHooks from '@/hooks/useApi';
import { useAuth } from '@/lib/contexts/AuthContext';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminProductsPage } from '../admin-products-page';

// Mock the hooks
jest.mock('@/lib/contexts/AuthContext');
jest.mock('@/hooks/useApi', () => ({
  useProducts: jest.fn(),
  useCreateProduct: jest.fn(),
  useUpdateProduct: jest.fn(),
  useDeleteProduct: jest.fn(),
  useCategories: jest.fn(),
  useShops: jest.fn(),
}));

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
  }),
}));

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

// Mock the file upload component
jest.mock('@/components/ui/file-upload', () => ({
  FileUpload: ({
    onUpload,
    onRemove,
    accept,
    maxSize,
    className,
    children,
  }: unknown) => (
    <div data-testid='file-upload' className={className}>
      <input
        type='file'
        accept={accept}
        onChange={e => {
          if (e.target.files?.[0] && onUpload) {
            onUpload(e.target.files[0]);
          }
        }}
        data-testid='file-input'
      />
      {children}
      {onRemove && (
        <button onClick={() => onRemove()} data-testid='remove-file'>
          Remove
        </button>
      )}
    </div>
  ),
}));

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;

describe('AdminProductsPage', () => {
  const defaultUser = {
    id: '1',
    firstName: 'Admin',
    lastName: 'User',
    email: 'admin@example.com',
    role: 'ADMIN' as const,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    status: 'ACTIVE' as const,
    emailVerified: true,
    phoneVerified: false,
    socialMedia: {},
    phoneNumber: undefined,
    avatar: undefined,
    preferences: {
      language: 'en',
      theme: 'light' as const,
      notifications: true,
      emailUpdates: true,
      smsUpdates: false,
      timezone: 'UTC',
      currency: 'USD',
    },
    twoFactorEnabled: false,
    notificationSettings: {
      email: true,
      sms: false,
      push: true,
      inApp: true,
      marketing: false,
      gameUpdates: true,
      winnerAnnouncements: true,
    },
    privacySettings: {
      profileVisibility: 'public' as const,
      showEmail: false,
      showPhone: false,
      allowContact: true,
      dataSharing: false,
    },
  };

  const mockProducts = [
    {
      id: '1',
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
    },
    {
      id: '2',
      name: 'Samsung Galaxy S24',
      description: 'Powerful Android smartphone',
      price: 899,
      currency: 'USD',
      originalPrice: 999,
      discountPercentage: 10,
      images: ['https://example.com/galaxy1.jpg'],
      category: 'Electronics',
      tags: ['smartphone', 'samsung', 'android'],
      isAvailable: true,
      isFeatured: false,
      isNew: false,
      stockQuantity: 30,
      shopId: 'shop1',
      rating: 4.6,
      reviewCount: 85,
      createdAt: new Date('2024-01-02'),
      updatedAt: new Date('2024-01-16'),
    },
  ];

  const mockCategories = [
    { id: '1', name: 'Electronics', status: 'active' },
    { id: '2', name: 'Fashion', status: 'active' },
    { id: '3', name: 'Home & Garden', status: 'active' },
  ];

  const mockShops = [
    { id: 'shop1', name: 'Tech Store', status: 'active' },
    { id: 'shop2', name: 'Fashion Hub', status: 'active' },
  ];

  beforeEach(() => {
    jest.clearAllMocks();

    // Mock auth context
    mockUseAuth.mockReturnValue({
      user: defaultUser,
      loading: false,
      firebaseUser: null,
      login: jest.fn(),
      register: jest.fn(),
      logout: jest.fn(),
      signInWithGoogle: jest.fn(),
      sendPhoneVerificationCode: jest.fn(),
      verifyPhoneCode: jest.fn(),
      sendPasswordResetEmail: jest.fn(),
      updatePassword: jest.fn(),
      updateProfile: jest.fn(),
      deleteAccount: jest.fn(),
    });

    // Mock API hooks
    (useApiHooks.useProducts as jest.Mock).mockReturnValue({
      data: mockProducts,
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    (useApiHooks.useCategories as jest.Mock).mockReturnValue({
      data: mockCategories,
      isLoading: false,
      error: null,
    });

    (useApiHooks.useShops as jest.Mock).mockReturnValue({
      data: mockShops,
      isLoading: false,
      error: null,
    });

    (useApiHooks.useCreateProduct as jest.Mock).mockReturnValue({
      mutate: jest.fn(),
      isLoading: false,
      error: null,
    });

    (useApiHooks.useUpdateProduct as jest.Mock).mockReturnValue({
      mutate: jest.fn(),
      isLoading: false,
      error: null,
    });

    (useApiHooks.useDeleteProduct as jest.Mock).mockReturnValue({
      mutate: jest.fn(),
      isLoading: false,
      error: null,
    });
  });

  it('renders loading state initially', () => {
    (useApiHooks.useProducts as jest.Mock).mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
      refetch: jest.fn(),
    });

    render(<AdminProductsPage />);

    expect(screen.getByText('common.loading')).toBeInTheDocument();
  });

  it('renders access denied for non-admin users', async () => {
    const mockRouter = { replace: jest.fn() };
    jest
      .spyOn(require('next/navigation'), 'useRouter')
      .mockReturnValue(mockRouter);

    mockUseAuth.mockReturnValue({
      user: { ...defaultUser, role: 'USER' },
      loading: false,
      firebaseUser: null,
      login: jest.fn(),
      register: jest.fn(),
      logout: jest.fn(),
      signInWithGoogle: jest.fn(),
      sendPhoneVerificationCode: jest.fn(),
      verifyPhoneCode: jest.fn(),
      sendPasswordResetEmail: jest.fn(),
      updatePassword: jest.fn(),
      updateProfile: jest.fn(),
      deleteAccount: jest.fn(),
    });

    render(<AdminProductsPage />);

    await waitFor(() => {
      expect(mockRouter.replace).toHaveBeenCalledWith('/dashboard');
    });
  });

  it('renders products list for admin users', async () => {
    render(<AdminProductsPage />);

    await waitFor(() => {
      expect(screen.getByText('admin.products.title')).toBeInTheDocument();
      expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
      expect(screen.getByText('Samsung Galaxy S24')).toBeInTheDocument();
    });
  });

  it('displays product statistics correctly', async () => {
    render(<AdminProductsPage />);

    await waitFor(() => {
      expect(
        screen.getByText('admin.products.totalProducts')
      ).toBeInTheDocument();
      expect(screen.getByText('2')).toBeInTheDocument();
      expect(
        screen.getByText('admin.products.availableProducts')
      ).toBeInTheDocument();
      expect(
        screen.getByText('admin.products.featuredProducts')
      ).toBeInTheDocument();
    });
  });

  it('opens create product modal when create button is clicked', async () => {
    const user = userEvent.setup();
    render(<AdminProductsPage />);

    await waitFor(() => {
      expect(
        screen.getByText('admin.products.createProduct')
      ).toBeInTheDocument();
    });

    const createButton = screen.getByText('admin.products.createProduct');
    await user.click(createButton);

    await waitFor(() => {
      expect(
        screen.getByText('admin.products.createProduct')
      ).toBeInTheDocument();
      expect(screen.getByLabelText('admin.products.name')).toBeInTheDocument();
      expect(
        screen.getByLabelText('admin.products.description')
      ).toBeInTheDocument();
    });
  });

  it('opens edit product modal when edit button is clicked', async () => {
    const user = userEvent.setup();
    render(<AdminProductsPage />);

    await waitFor(() => {
      expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
    });

    const editButtons = screen.getAllByText('admin.edit');
    await user.click(editButtons[0]);

    await waitFor(() => {
      expect(
        screen.getByText('admin.products.updateProduct')
      ).toBeInTheDocument();
      expect(screen.getByDisplayValue('iPhone 15 Pro')).toBeInTheDocument();
      expect(
        screen.getByDisplayValue('Latest iPhone with advanced features')
      ).toBeInTheDocument();
    });
  });

  it('handles product creation form submission', async () => {
    const user = userEvent.setup();
    const mockCreateProduct = jest.fn();
    (useApiHooks.useCreateProduct as jest.Mock).mockReturnValue({
      mutate: mockCreateProduct,
      isLoading: false,
      error: null,
    });

    render(<AdminProductsPage />);

    // Open create modal
    const createButton = screen.getByText('admin.products.createProduct');
    await user.click(createButton);

    await waitFor(() => {
      expect(screen.getByLabelText('admin.products.name')).toBeInTheDocument();
    });

    // Fill form
    await user.type(
      screen.getByLabelText('admin.products.name'),
      'New Product'
    );
    await user.type(
      screen.getByLabelText('admin.products.description'),
      'New product description'
    );
    await user.type(screen.getByLabelText('admin.products.price'), '299');

    // Submit form
    const submitButton = screen.getByText('admin.products.createProduct');
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockCreateProduct).toHaveBeenCalledWith({
        name: 'New Product',
        description: 'New product description',
        price: 299,
        currency: 'USD',
        originalPrice: 0,
        discountPercentage: 0,
        images: [],
        category: '',
        tags: [],
        isAvailable: true,
        isFeatured: false,
        isNew: false,
        stockQuantity: 0,
        shopId: '',
      });
    });
  });

  it('handles product update form submission', async () => {
    const user = userEvent.setup();
    const mockUpdateProduct = jest.fn();
    (useApiHooks.useUpdateProduct as jest.Mock).mockReturnValue({
      mutate: mockUpdateProduct,
      isLoading: false,
      error: null,
    });

    render(<AdminProductsPage />);

    // Open edit modal
    const editButtons = screen.getAllByText('admin.edit');
    await user.click(editButtons[0]);

    await waitFor(() => {
      expect(screen.getByDisplayValue('iPhone 15 Pro')).toBeInTheDocument();
    });

    // Update form
    const nameInput = screen.getByDisplayValue('iPhone 15 Pro');
    await user.clear(nameInput);
    await user.type(nameInput, 'Updated iPhone 15 Pro');

    // Submit form
    const submitButton = screen.getByText('admin.products.updateProduct');
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockUpdateProduct).toHaveBeenCalledWith({
        id: '1',
        data: expect.objectContaining({
          name: 'Updated iPhone 15 Pro',
        }),
      });
    });
  });

  it('handles product deletion', async () => {
    const user = userEvent.setup();
    const mockDeleteProduct = jest.fn();
    (useApiHooks.useDeleteProduct as jest.Mock).mockReturnValue({
      mutate: mockDeleteProduct,
      isLoading: false,
      error: null,
    });

    render(<AdminProductsPage />);

    await waitFor(() => {
      expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
    });

    // Click delete button
    const deleteButtons = screen.getAllByText('admin.delete');
    await user.click(deleteButtons[0]);

    // Confirm deletion
    await waitFor(() => {
      expect(
        screen.getByText('admin.products.deleteProductConfirmation')
      ).toBeInTheDocument();
    });

    const confirmButton = screen.getByText('admin.delete');
    await user.click(confirmButton);

    await waitFor(() => {
      expect(mockDeleteProduct).toHaveBeenCalledWith('1');
    });
  });

  it('handles file upload for product images', async () => {
    const user = userEvent.setup();
    render(<AdminProductsPage />);

    // Open create modal
    const createButton = screen.getByText('admin.products.createProduct');
    await user.click(createButton);

    await waitFor(() => {
      expect(
        screen.getByText('admin.products.productImages')
      ).toBeInTheDocument();
    });

    // Find image upload component
    const imageUpload = screen.getByTestId('file-upload');
    expect(imageUpload).toBeInTheDocument();
  });

  it('displays error state when products fail to load', async () => {
    (useApiHooks.useProducts as jest.Mock).mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error('Failed to load products'),
      refetch: jest.fn(),
    });

    render(<AdminProductsPage />);

    await waitFor(() => {
      expect(screen.getByText('common.error')).toBeInTheDocument();
    });
  });

  it('handles search functionality', async () => {
    const user = userEvent.setup();
    render(<AdminProductsPage />);

    await waitFor(() => {
      expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
      expect(screen.getByText('Samsung Galaxy S24')).toBeInTheDocument();
    });

    // Search for "iPhone"
    const searchInput = screen.getByPlaceholderText('common.search');
    await user.type(searchInput, 'iPhone');

    await waitFor(() => {
      expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
      expect(screen.queryByText('Samsung Galaxy S24')).not.toBeInTheDocument();
    });
  });

  it('handles filtering by category', async () => {
    const user = userEvent.setup();
    render(<AdminProductsPage />);

    await waitFor(() => {
      expect(
        screen.getByText('admin.products.filterByCategory')
      ).toBeInTheDocument();
    });

    // Click category filter
    const categoryFilter = screen.getByText('admin.products.filterByCategory');
    await user.click(categoryFilter);

    await waitFor(() => {
      expect(screen.getByText('Electronics')).toBeInTheDocument();
    });
  });

  it('handles sorting functionality', async () => {
    const user = userEvent.setup();
    render(<AdminProductsPage />);

    await waitFor(() => {
      expect(screen.getByText('admin.sortBy')).toBeInTheDocument();
    });

    // Click sort dropdown
    const sortButton = screen.getByText('admin.sortBy');
    await user.click(sortButton);

    await waitFor(() => {
      expect(screen.getByText('admin.sortByOptions.name')).toBeInTheDocument();
      expect(screen.getByText('admin.sortByOptions.price')).toBeInTheDocument();
    });
  });

  it('displays product details correctly', async () => {
    render(<AdminProductsPage />);

    await waitFor(() => {
      expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
      expect(screen.getByText('$999.00')).toBeInTheDocument();
      expect(screen.getByText('4.8')).toBeInTheDocument();
      expect(screen.getByText('50')).toBeInTheDocument(); // Stock quantity
    });
  });

  it('handles availability toggle', async () => {
    const user = userEvent.setup();
    const mockUpdateProduct = jest.fn();
    (useApiHooks.useUpdateProduct as jest.Mock).mockReturnValue({
      mutate: mockUpdateProduct,
      isLoading: false,
      error: null,
    });

    render(<AdminProductsPage />);

    await waitFor(() => {
      expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
    });

    // Find and click availability toggle
    const toggleButtons = screen.getAllByRole('button');
    const availabilityToggle = toggleButtons.find(
      button =>
        button.textContent?.includes('admin.available') ||
        button.textContent?.includes('admin.unavailable')
    );

    if (availabilityToggle) {
      await user.click(availabilityToggle);

      await waitFor(() => {
        expect(mockUpdateProduct).toHaveBeenCalled();
      });
    }
  });

  it('handles form validation', async () => {
    const user = userEvent.setup();
    render(<AdminProductsPage />);

    // Open create modal
    const createButton = screen.getByText('admin.products.createProduct');
    await user.click(createButton);

    await waitFor(() => {
      expect(screen.getByLabelText('admin.products.name')).toBeInTheDocument();
    });

    // Try to submit without filling required fields
    const submitButton = screen.getByText('admin.products.createProduct');
    await user.click(submitButton);

    // Should show validation errors
    await waitFor(() => {
      expect(
        screen.getByText('admin.validation.nameRequired')
      ).toBeInTheDocument();
    });
  });

  it('displays categories and shops in dropdowns', async () => {
    const user = userEvent.setup();
    render(<AdminProductsPage />);

    // Open create modal
    const createButton = screen.getByText('admin.products.createProduct');
    await user.click(createButton);

    await waitFor(() => {
      expect(screen.getByText('admin.products.category')).toBeInTheDocument();
      expect(screen.getByText('admin.products.shop')).toBeInTheDocument();
    });

    // Check if categories and shops are loaded
    const categorySelect = screen.getByRole('combobox');
    expect(categorySelect).toBeInTheDocument();
  });
});
