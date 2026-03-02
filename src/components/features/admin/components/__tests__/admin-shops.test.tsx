import * as useApiHooks from '@/hooks/useApi';
import { useAuth } from '@/lib/contexts/AuthContext';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminShopsPage } from '../admin-shops';

// Mock the hooks
jest.mock('@/lib/contexts/AuthContext');
jest.mock('@/hooks/useApi', () => ({
  useShops: jest.fn(),
  useCreateShop: jest.fn(),
  useUpdateShop: jest.fn(),
  useDeleteShop: jest.fn(),
  useCategories: jest.fn(),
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

describe('AdminShopsPage', () => {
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

  const mockShops = [
    {
      id: '1',
      name: 'Tech Store',
      description: 'Electronics and gadgets',
      logoUrl: 'https://example.com/logo1.jpg',
      bannerUrl: 'https://example.com/banner1.jpg',
      ownerId: 'user1',
      status: 'active',
      rating: 4.5,
      followersCount: 1200,
      categories: ['Electronics', 'Gadgets'],
      tags: ['tech', 'electronics'],
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-15'),
    },
    {
      id: '2',
      name: 'Fashion Hub',
      description: 'Clothing and accessories',
      logoUrl: 'https://example.com/logo2.jpg',
      bannerUrl: 'https://example.com/banner2.jpg',
      ownerId: 'user2',
      status: 'active',
      rating: 4.2,
      followersCount: 800,
      categories: ['Fashion', 'Clothing'],
      tags: ['fashion', 'clothing'],
      createdAt: new Date('2024-01-02'),
      updatedAt: new Date('2024-01-16'),
    },
  ];

  const mockCategories = [
    { id: '1', name: 'Electronics', status: 'active' },
    { id: '2', name: 'Fashion', status: 'active' },
    { id: '3', name: 'Home & Garden', status: 'active' },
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
    (useApiHooks.useShops as jest.Mock).mockReturnValue({
      data: mockShops,
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    (useApiHooks.useCategories as jest.Mock).mockReturnValue({
      data: mockCategories,
      isLoading: false,
      error: null,
    });

    (useApiHooks.useCreateShop as jest.Mock).mockReturnValue({
      mutate: jest.fn(),
      isLoading: false,
      error: null,
    });

    (useApiHooks.useUpdateShop as jest.Mock).mockReturnValue({
      mutate: jest.fn(),
      isLoading: false,
      error: null,
    });

    (useApiHooks.useDeleteShop as jest.Mock).mockReturnValue({
      mutate: jest.fn(),
      isLoading: false,
      error: null,
    });
  });

  it('renders loading state initially', () => {
    (useApiHooks.useShops as jest.Mock).mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
      refetch: jest.fn(),
    });

    render(<AdminShopsPage />);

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

    render(<AdminShopsPage />);

    await waitFor(() => {
      expect(mockRouter.replace).toHaveBeenCalledWith('/dashboard');
    });
  });

  it('renders shops list for admin users', async () => {
    render(<AdminShopsPage />);

    await waitFor(() => {
      expect(screen.getByText('admin.shops.title')).toBeInTheDocument();
      expect(screen.getByText('Tech Store')).toBeInTheDocument();
      expect(screen.getByText('Fashion Hub')).toBeInTheDocument();
    });
  });

  it('displays shop statistics correctly', async () => {
    render(<AdminShopsPage />);

    await waitFor(() => {
      expect(screen.getByText('admin.shops.totalShops')).toBeInTheDocument();
      expect(screen.getByText('2')).toBeInTheDocument();
      expect(screen.getByText('admin.shops.activeShops')).toBeInTheDocument();
      expect(screen.getByText('admin.shops.verifiedShops')).toBeInTheDocument();
    });
  });

  it('opens create shop modal when create button is clicked', async () => {
    const user = userEvent.setup();
    render(<AdminShopsPage />);

    await waitFor(() => {
      expect(screen.getByText('admin.shops.createShop')).toBeInTheDocument();
    });

    const createButton = screen.getByText('admin.shops.createShop');
    await user.click(createButton);

    await waitFor(() => {
      expect(screen.getByText('admin.shops.createShop')).toBeInTheDocument();
      expect(screen.getByLabelText('admin.shops.name')).toBeInTheDocument();
      expect(
        screen.getByLabelText('admin.shops.description')
      ).toBeInTheDocument();
    });
  });

  it('opens edit shop modal when edit button is clicked', async () => {
    const user = userEvent.setup();
    render(<AdminShopsPage />);

    await waitFor(() => {
      expect(screen.getByText('Tech Store')).toBeInTheDocument();
    });

    const editButtons = screen.getAllByText('admin.edit');
    await user.click(editButtons[0]);

    await waitFor(() => {
      expect(screen.getByText('admin.shops.updateShop')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Tech Store')).toBeInTheDocument();
      expect(
        screen.getByDisplayValue('Electronics and gadgets')
      ).toBeInTheDocument();
    });
  });

  it('handles shop creation form submission', async () => {
    const user = userEvent.setup();
    const mockCreateShop = jest.fn();
    (useApiHooks.useCreateShop as jest.Mock).mockReturnValue({
      mutate: mockCreateShop,
      isLoading: false,
      error: null,
    });

    render(<AdminShopsPage />);

    // Open create modal
    const createButton = screen.getByText('admin.shops.createShop');
    await user.click(createButton);

    await waitFor(() => {
      expect(screen.getByLabelText('admin.shops.name')).toBeInTheDocument();
    });

    // Fill form
    await user.type(screen.getByLabelText('admin.shops.name'), 'New Shop');
    await user.type(
      screen.getByLabelText('admin.shops.description'),
      'New shop description'
    );

    // Submit form
    const submitButton = screen.getByText('admin.shops.createShop');
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockCreateShop).toHaveBeenCalledWith({
        name: 'New Shop',
        description: 'New shop description',
        logoUrl: '',
        bannerUrl: '',
        categories: [],
        tags: [],
      });
    });
  });

  it('handles shop update form submission', async () => {
    const user = userEvent.setup();
    const mockUpdateShop = jest.fn();
    (useApiHooks.useUpdateShop as jest.Mock).mockReturnValue({
      mutate: mockUpdateShop,
      isLoading: false,
      error: null,
    });

    render(<AdminShopsPage />);

    // Open edit modal
    const editButtons = screen.getAllByText('admin.edit');
    await user.click(editButtons[0]);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Tech Store')).toBeInTheDocument();
    });

    // Update form
    const nameInput = screen.getByDisplayValue('Tech Store');
    await user.clear(nameInput);
    await user.type(nameInput, 'Updated Tech Store');

    // Submit form
    const submitButton = screen.getByText('admin.shops.updateShop');
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockUpdateShop).toHaveBeenCalledWith({
        id: '1',
        data: expect.objectContaining({
          name: 'Updated Tech Store',
        }),
      });
    });
  });

  it('handles shop deletion', async () => {
    const user = userEvent.setup();
    const mockDeleteShop = jest.fn();
    (useApiHooks.useDeleteShop as jest.Mock).mockReturnValue({
      mutate: mockDeleteShop,
      isLoading: false,
      error: null,
    });

    render(<AdminShopsPage />);

    await waitFor(() => {
      expect(screen.getByText('Tech Store')).toBeInTheDocument();
    });

    // Click delete button
    const deleteButtons = screen.getAllByText('admin.delete');
    await user.click(deleteButtons[0]);

    // Confirm deletion
    await waitFor(() => {
      expect(
        screen.getByText('admin.shops.deleteShopConfirmation')
      ).toBeInTheDocument();
    });

    const confirmButton = screen.getByText('admin.delete');
    await user.click(confirmButton);

    await waitFor(() => {
      expect(mockDeleteShop).toHaveBeenCalledWith('1');
    });
  });

  it('handles file upload for logo', async () => {
    const user = userEvent.setup();
    render(<AdminShopsPage />);

    // Open create modal
    const createButton = screen.getByText('admin.shops.createShop');
    await user.click(createButton);

    await waitFor(() => {
      expect(screen.getByText('admin.shops.logoUpload')).toBeInTheDocument();
    });

    // Find logo upload component
    const logoUpload = screen.getByTestId('file-upload');
    expect(logoUpload).toBeInTheDocument();
  });

  it('handles file upload for banner', async () => {
    const user = userEvent.setup();
    render(<AdminShopsPage />);

    // Open create modal
    const createButton = screen.getByText('admin.shops.createShop');
    await user.click(createButton);

    await waitFor(() => {
      expect(screen.getByText('admin.shops.bannerUpload')).toBeInTheDocument();
    });

    // Find banner upload component
    const bannerUploads = screen.getAllByTestId('file-upload');
    expect(bannerUploads).toHaveLength(2); // Logo and banner
  });

  it('displays error state when shops fail to load', async () => {
    (useApiHooks.useShops as jest.Mock).mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error('Failed to load shops'),
      refetch: jest.fn(),
    });

    render(<AdminShopsPage />);

    await waitFor(() => {
      expect(screen.getByText('common.error')).toBeInTheDocument();
    });
  });

  it('handles search functionality', async () => {
    const user = userEvent.setup();
    render(<AdminShopsPage />);

    await waitFor(() => {
      expect(screen.getByText('Tech Store')).toBeInTheDocument();
      expect(screen.getByText('Fashion Hub')).toBeInTheDocument();
    });

    // Search for "Tech"
    const searchInput = screen.getByPlaceholderText('common.search');
    await user.type(searchInput, 'Tech');

    await waitFor(() => {
      expect(screen.getByText('Tech Store')).toBeInTheDocument();
      expect(screen.queryByText('Fashion Hub')).not.toBeInTheDocument();
    });
  });

  it('handles sorting functionality', async () => {
    const user = userEvent.setup();
    render(<AdminShopsPage />);

    await waitFor(() => {
      expect(screen.getByText('admin.sortBy')).toBeInTheDocument();
    });

    // Click sort dropdown
    const sortButton = screen.getByText('admin.sortBy');
    await user.click(sortButton);

    await waitFor(() => {
      expect(screen.getByText('admin.sortByOptions.name')).toBeInTheDocument();
      expect(
        screen.getByText('admin.sortByOptions.rating')
      ).toBeInTheDocument();
    });
  });

  it('displays categories in edit modal', async () => {
    const user = userEvent.setup();
    render(<AdminShopsPage />);

    // Open edit modal
    const editButtons = screen.getAllByText('admin.edit');
    await user.click(editButtons[0]);

    await waitFor(() => {
      expect(screen.getByText('admin.shops.categories')).toBeInTheDocument();
    });

    // Check if categories are loaded
    const categorySelect = screen.getByRole('combobox');
    expect(categorySelect).toBeInTheDocument();
  });

  it('handles form validation', async () => {
    const user = userEvent.setup();
    render(<AdminShopsPage />);

    // Open create modal
    const createButton = screen.getByText('admin.shops.createShop');
    await user.click(createButton);

    await waitFor(() => {
      expect(screen.getByLabelText('admin.shops.name')).toBeInTheDocument();
    });

    // Try to submit without filling required fields
    const submitButton = screen.getByText('admin.shops.createShop');
    await user.click(submitButton);

    // Should show validation errors
    await waitFor(() => {
      expect(
        screen.getByText('admin.validation.nameRequired')
      ).toBeInTheDocument();
    });
  });
});
