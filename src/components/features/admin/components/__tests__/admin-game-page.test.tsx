import * as useApiHooks from '@/hooks/useApi';
import { useAuth } from '@/lib/contexts/AuthContext';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminGamesPage } from '../admin-game-page';

// Mock the hooks
jest.mock('@/lib/contexts/AuthContext');
jest.mock('@/hooks/useApi', () => ({
  useGames: jest.fn(),
  useCreateGame: jest.fn(),
  useUpdateGame: jest.fn(),
  useDeleteGame: jest.fn(),
  useCategories: jest.fn(),
  useShops: jest.fn(),
  useProducts: jest.fn(),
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

describe('AdminGamePage', () => {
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

  const mockGames = [
    {
      id: '1',
      title: 'Tech Lottery',
      description: 'Win amazing tech prizes',
      productId: 'product1',
      categoryId: 'cat1',
      shopId: 'shop1',
      currency: 'USD' as const,
      ticketPrice: 10,
      maxParticipants: 100,
      startDate: '2024-01-01T00:00:00Z',
      endDate: '2024-01-31T23:59:59Z',
      imageUrl: 'https://example.com/game1.jpg',
      status: 'active' as const,
      participantsCount: 45,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-15'),
    },
    {
      id: '2',
      title: 'Fashion Giveaway',
      description: 'Win designer clothes',
      productId: 'product2',
      categoryId: 'cat2',
      shopId: 'shop2',
      currency: 'USD' as const,
      ticketPrice: 5,
      maxParticipants: 50,
      startDate: '2024-01-15T00:00:00Z',
      endDate: '2024-02-15T23:59:59Z',
      imageUrl: 'https://example.com/game2.jpg',
      status: 'active' as const,
      participantsCount: 23,
      createdAt: new Date('2024-01-15'),
      updatedAt: new Date('2024-01-20'),
    },
  ];

  const mockCategories = [
    { id: 'cat1', name: 'Electronics', status: 'active' },
    { id: 'cat2', name: 'Fashion', status: 'active' },
    { id: 'cat3', name: 'Home & Garden', status: 'active' },
  ];

  const mockShops = [
    { id: 'shop1', name: 'Tech Store', status: 'active' },
    { id: 'shop2', name: 'Fashion Hub', status: 'active' },
  ];

  const mockProducts = [
    {
      id: 'product1',
      name: 'iPhone 15 Pro',
      price: 999,
      currency: 'USD',
      isAvailable: true,
    },
    {
      id: 'product2',
      name: 'Designer Jacket',
      price: 299,
      currency: 'USD',
      isAvailable: true,
    },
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
    (useApiHooks.useGames as jest.Mock).mockReturnValue({
      data: mockGames,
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

    (useApiHooks.useProducts as jest.Mock).mockReturnValue({
      data: mockProducts,
      isLoading: false,
      error: null,
    });

    (useApiHooks.useCreateGame as jest.Mock).mockReturnValue({
      mutate: jest.fn(),
      isLoading: false,
      error: null,
    });

    (useApiHooks.useUpdateGame as jest.Mock).mockReturnValue({
      mutate: jest.fn(),
      isLoading: false,
      error: null,
    });

    (useApiHooks.useDeleteGame as jest.Mock).mockReturnValue({
      mutate: jest.fn(),
      isLoading: false,
      error: null,
    });
  });

  it('renders loading state initially', () => {
    (useApiHooks.useGames as jest.Mock).mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
      refetch: jest.fn(),
    });

    render(<AdminGamesPage />);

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

    render(<AdminGamesPage />);

    await waitFor(() => {
      expect(mockRouter.replace).toHaveBeenCalledWith('/dashboard');
    });
  });

  it('renders games list for admin users', async () => {
    render(<AdminGamesPage />);

    await waitFor(() => {
      expect(screen.getByText('admin.games.title')).toBeInTheDocument();
      expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
      expect(screen.getByText('Fashion Giveaway')).toBeInTheDocument();
    });
  });

  it('displays game statistics correctly', async () => {
    render(<AdminGamesPage />);

    await waitFor(() => {
      expect(screen.getByText('admin.games.totalGames')).toBeInTheDocument();
      expect(screen.getByText('2')).toBeInTheDocument();
      expect(screen.getByText('admin.games.activeGames')).toBeInTheDocument();
      expect(
        screen.getByText('admin.games.totalParticipants')
      ).toBeInTheDocument();
    });
  });

  it('opens create game modal when create button is clicked', async () => {
    const user = userEvent.setup();
    render(<AdminGamesPage />);

    await waitFor(() => {
      expect(screen.getByText('admin.games.createGame')).toBeInTheDocument();
    });

    const createButton = screen.getByText('admin.games.createGame');
    await user.click(createButton);

    await waitFor(() => {
      expect(screen.getByText('admin.games.createGame')).toBeInTheDocument();
      expect(screen.getByLabelText('admin.games.title')).toBeInTheDocument();
      expect(
        screen.getByLabelText('admin.games.description')
      ).toBeInTheDocument();
    });
  });

  it('opens edit game modal when edit button is clicked', async () => {
    const user = userEvent.setup();
    render(<AdminGamesPage />);

    await waitFor(() => {
      expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
    });

    const editButtons = screen.getAllByText('admin.edit');
    await user.click(editButtons[0]);

    await waitFor(() => {
      expect(screen.getByText('admin.games.updateGame')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Tech Lottery')).toBeInTheDocument();
      expect(
        screen.getByDisplayValue('Win amazing tech prizes')
      ).toBeInTheDocument();
    });
  });

  it('handles game creation form submission', async () => {
    const user = userEvent.setup();
    const mockCreateGame = jest.fn();
    (useApiHooks.useCreateGame as jest.Mock).mockReturnValue({
      mutate: mockCreateGame,
      isLoading: false,
      error: null,
    });

    render(<AdminGamesPage />);

    // Open create modal
    const createButton = screen.getByText('admin.games.createGame');
    await user.click(createButton);

    await waitFor(() => {
      expect(screen.getByLabelText('admin.games.title')).toBeInTheDocument();
    });

    // Fill form
    await user.type(screen.getByLabelText('admin.games.title'), 'New Game');
    await user.type(
      screen.getByLabelText('admin.games.description'),
      'New game description'
    );
    await user.type(screen.getByLabelText('admin.games.ticketPrice'), '15');

    // Submit form
    const submitButton = screen.getByText('admin.games.createGame');
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockCreateGame).toHaveBeenCalledWith({
        title: 'New Game',
        description: 'New game description',
        ticketPrice: 15,
        currency: 'USD',
        maxParticipants: 100,
        startDate: expect.any(String),
        endDate: expect.any(String),
        imageUrl: '',
        productId: '',
        categoryId: '',
        shopId: '',
      });
    });
  });

  it('handles game update form submission', async () => {
    const user = userEvent.setup();
    const mockUpdateGame = jest.fn();
    (useApiHooks.useUpdateGame as jest.Mock).mockReturnValue({
      mutate: mockUpdateGame,
      isLoading: false,
      error: null,
    });

    render(<AdminGamesPage />);

    // Open edit modal
    const editButtons = screen.getAllByText('admin.edit');
    await user.click(editButtons[0]);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Tech Lottery')).toBeInTheDocument();
    });

    // Update form
    const titleInput = screen.getByDisplayValue('Tech Lottery');
    await user.clear(titleInput);
    await user.type(titleInput, 'Updated Tech Lottery');

    // Submit form
    const submitButton = screen.getByText('admin.games.updateGame');
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockUpdateGame).toHaveBeenCalledWith({
        id: '1',
        data: expect.objectContaining({
          title: 'Updated Tech Lottery',
        }),
      });
    });
  });

  it('handles game deletion', async () => {
    const user = userEvent.setup();
    const mockDeleteGame = jest.fn();
    (useApiHooks.useDeleteGame as jest.Mock).mockReturnValue({
      mutate: mockDeleteGame,
      isLoading: false,
      error: null,
    });

    render(<AdminGamesPage />);

    await waitFor(() => {
      expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
    });

    // Click delete button
    const deleteButtons = screen.getAllByText('admin.delete');
    await user.click(deleteButtons[0]);

    // Confirm deletion
    await waitFor(() => {
      expect(
        screen.getByText('admin.games.deleteGameConfirmation')
      ).toBeInTheDocument();
    });

    const confirmButton = screen.getByText('admin.delete');
    await user.click(confirmButton);

    await waitFor(() => {
      expect(mockDeleteGame).toHaveBeenCalledWith('1');
    });
  });

  it('handles file upload for game image', async () => {
    const user = userEvent.setup();
    render(<AdminGamesPage />);

    // Open create modal
    const createButton = screen.getByText('admin.games.createGame');
    await user.click(createButton);

    await waitFor(() => {
      expect(screen.getByText('admin.games.gameImage')).toBeInTheDocument();
    });

    // Find image upload component
    const imageUpload = screen.getByTestId('file-upload');
    expect(imageUpload).toBeInTheDocument();
  });

  it('displays error state when games fail to load', async () => {
    (useApiHooks.useGames as jest.Mock).mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error('Failed to load games'),
      refetch: jest.fn(),
    });

    render(<AdminGamesPage />);

    await waitFor(() => {
      expect(screen.getByText('common.error')).toBeInTheDocument();
    });
  });

  it('handles search functionality', async () => {
    const user = userEvent.setup();
    render(<AdminGamesPage />);

    await waitFor(() => {
      expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
      expect(screen.getByText('Fashion Giveaway')).toBeInTheDocument();
    });

    // Search for "Tech"
    const searchInput = screen.getByPlaceholderText('common.search');
    await user.type(searchInput, 'Tech');

    await waitFor(() => {
      expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
      expect(screen.queryByText('Fashion Giveaway')).not.toBeInTheDocument();
    });
  });

  it('handles sorting functionality', async () => {
    const user = userEvent.setup();
    render(<AdminGamesPage />);

    await waitFor(() => {
      expect(screen.getByText('admin.sortBy')).toBeInTheDocument();
    });

    // Click sort dropdown
    const sortButton = screen.getByText('admin.sortBy');
    await user.click(sortButton);

    await waitFor(() => {
      expect(screen.getByText('admin.sortByOptions.title')).toBeInTheDocument();
      expect(
        screen.getByText('admin.sortByOptions.ticketPrice')
      ).toBeInTheDocument();
      expect(
        screen.getByText('admin.sortByOptions.participants')
      ).toBeInTheDocument();
    });
  });

  it('displays categories in dropdown', async () => {
    const user = userEvent.setup();
    render(<AdminGamesPage />);

    // Open create modal
    const createButton = screen.getByText('admin.games.createGame');
    await user.click(createButton);

    await waitFor(() => {
      expect(screen.getByText('admin.games.category')).toBeInTheDocument();
    });

    // Check if categories are loaded
    const categorySelect = screen.getByRole('combobox');
    expect(categorySelect).toBeInTheDocument();
  });

  it('displays shops in dropdown', async () => {
    const user = userEvent.setup();
    render(<AdminGamesPage />);

    // Open create modal
    const createButton = screen.getByText('admin.games.createGame');
    await user.click(createButton);

    await waitFor(() => {
      expect(screen.getByText('admin.games.shop')).toBeInTheDocument();
    });

    // Check if shops are loaded
    const shopSelect = screen.getByRole('combobox');
    expect(shopSelect).toBeInTheDocument();
  });

  it('displays products in dropdown', async () => {
    const user = userEvent.setup();
    render(<AdminGamesPage />);

    // Open create modal
    const createButton = screen.getByText('admin.games.createGame');
    await user.click(createButton);

    await waitFor(() => {
      expect(screen.getByText('admin.games.product')).toBeInTheDocument();
    });

    // Check if products are loaded
    const productSelect = screen.getByRole('combobox');
    expect(productSelect).toBeInTheDocument();
  });

  it('handles form validation', async () => {
    const user = userEvent.setup();
    render(<AdminGamesPage />);

    // Open create modal
    const createButton = screen.getByText('admin.games.createGame');
    await user.click(createButton);

    await waitFor(() => {
      expect(screen.getByLabelText('admin.games.title')).toBeInTheDocument();
    });

    // Try to submit without filling required fields
    const submitButton = screen.getByText('admin.games.createGame');
    await user.click(submitButton);

    // Should show validation errors
    await waitFor(() => {
      expect(
        screen.getByText('admin.validation.titleRequired')
      ).toBeInTheDocument();
    });
  });

  it('displays game details correctly', async () => {
    render(<AdminGamesPage />);

    await waitFor(() => {
      expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
      expect(screen.getByText('$10.00')).toBeInTheDocument();
      expect(screen.getByText('45/100')).toBeInTheDocument();
    });
  });

  it('handles date selection for start and end dates', async () => {
    const user = userEvent.setup();
    render(<AdminGamesPage />);

    // Open create modal
    const createButton = screen.getByText('admin.games.createGame');
    await user.click(createButton);

    await waitFor(() => {
      expect(screen.getByText('admin.games.startDate')).toBeInTheDocument();
      expect(screen.getByText('admin.games.endDate')).toBeInTheDocument();
    });

    // Check if date inputs are present
    const startDateInput = screen.getByLabelText('admin.games.startDate');
    const endDateInput = screen.getByLabelText('admin.games.endDate');
    expect(startDateInput).toBeInTheDocument();
    expect(endDateInput).toBeInTheDocument();
  });

  it('handles currency selection', async () => {
    const user = userEvent.setup();
    render(<AdminGamesPage />);

    // Open create modal
    const createButton = screen.getByText('admin.games.createGame');
    await user.click(createButton);

    await waitFor(() => {
      expect(screen.getByText('admin.games.currency')).toBeInTheDocument();
    });

    // Check if currency select is present
    const currencySelect = screen.getByRole('combobox');
    expect(currencySelect).toBeInTheDocument();
  });

  it('handles max participants input', async () => {
    const user = userEvent.setup();
    render(<AdminGamesPage />);

    // Open create modal
    const createButton = screen.getByText('admin.games.createGame');
    await user.click(createButton);

    await waitFor(() => {
      expect(
        screen.getByText('admin.games.maxParticipants')
      ).toBeInTheDocument();
    });

    // Check if max participants input is present
    const maxParticipantsInput = screen.getByLabelText(
      'admin.games.maxParticipants'
    );
    expect(maxParticipantsInput).toBeInTheDocument();
  });
});
