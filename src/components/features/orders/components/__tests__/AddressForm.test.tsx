import { renderWithProviders } from '@/test-utils/test-providers';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AddressForm from '../AddressForm';

// Mock the orders API mutations
jest.mock('../../api/mutations', () => ({
  useCreateAddress: jest.fn(),
  useUpdateAddress: jest.fn(),
}));

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

// Mock the auth context
jest.mock('@/lib/contexts/AuthContext', () => ({
  useAuth: jest.fn(),
}));

describe('AddressForm', () => {
  const mockOnClose = jest.fn();
  const mockOnSuccess = jest.fn();
  const mockCreateAddress = jest.fn();
  const mockUpdateAddress = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();

    // Get the mocked function
    const { useAuth } = require('@/lib/contexts/AuthContext');

    // Default mock setup
    useAuth.mockReturnValue({
      user: {
        id: 'test-user-1',
        email: 'test@example.com',
        displayName: 'Test User',
      },
      loading: false,
    });
  });

  const mockAddress = {
    id: 'addr-1',
    userId: 'test-user-1',
    fullName: 'John Doe',
    phoneNumber: '+237123456789',
    streetAddress: '123 Main St',
    city: 'Douala',
    state: 'Littoral',
    postalCode: '1000',
    country: 'Cameroon',
    additionalInfo: 'Near the market',
    type: 'HOME' as const,
    isDefault: true,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  };

  beforeEach(() => {
    jest.clearAllMocks();

    const {
      useCreateAddress,
      useUpdateAddress,
    } = require('../../api/mutations');
    useCreateAddress.mockReturnValue({
      mutateAsync: mockCreateAddress,
    });
    useUpdateAddress.mockReturnValue({
      mutateAsync: mockUpdateAddress,
    });
  });

  it('renders add address form when no address provided', () => {
    renderWithProviders(
      <AddressForm onClose={mockOnClose} onSuccess={mockOnSuccess} />
    );

    expect(screen.getByText('addressForm.addTitle')).toBeInTheDocument();
    expect(screen.getByText('addressForm.saveAddress')).toBeInTheDocument();
  });

  it('renders edit address form when address provided', () => {
    renderWithProviders(
      <AddressForm
        address={mockAddress}
        onClose={mockOnClose}
        onSuccess={mockOnSuccess}
      />
    );

    expect(screen.getByText('addressForm.editTitle')).toBeInTheDocument();
    expect(screen.getByText('addressForm.updateAddress')).toBeInTheDocument();
  });

  it('pre-fills form with address data when editing', () => {
    renderWithProviders(
      <AddressForm
        address={mockAddress}
        onClose={mockOnClose}
        onSuccess={mockOnSuccess}
      />
    );

    expect(screen.getByDisplayValue('John Doe')).toBeInTheDocument();
    expect(screen.getByDisplayValue('+237123456789')).toBeInTheDocument();
    expect(screen.getByDisplayValue('123 Main St')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Douala')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Littoral')).toBeInTheDocument();
    expect(screen.getByDisplayValue('1000')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Cameroon')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Near the market')).toBeInTheDocument();
  });

  it('displays all form fields', () => {
    renderWithProviders(
      <AddressForm onClose={mockOnClose} onSuccess={mockOnSuccess} />
    );

    expect(screen.getByText('addressForm.type')).toBeInTheDocument();
    expect(screen.getByText(/addressForm\.fullName/)).toBeInTheDocument();
    expect(screen.getByText('addressForm.phoneNumber')).toBeInTheDocument();
    expect(screen.getByText('addressForm.streetAddress')).toBeInTheDocument();
    expect(screen.getByText('addressForm.city')).toBeInTheDocument();
    expect(screen.getByText('addressForm.state')).toBeInTheDocument();
    expect(screen.getByText('addressForm.postalCode')).toBeInTheDocument();
    expect(screen.getByText('addressForm.country')).toBeInTheDocument();
    expect(screen.getByText('addressForm.additionalInfo')).toBeInTheDocument();
  });

  it('displays address type options', () => {
    renderWithProviders(
      <AddressForm onClose={mockOnClose} onSuccess={mockOnSuccess} />
    );

    expect(screen.getByText('addressForm.types.home')).toBeInTheDocument();
    expect(screen.getByText('addressForm.types.work')).toBeInTheDocument();
    expect(screen.getByText('addressForm.types.other')).toBeInTheDocument();
  });

  it('displays Cameroon states in dropdown', () => {
    renderWithProviders(
      <AddressForm onClose={mockOnClose} onSuccess={mockOnSuccess} />
    );

    const stateSelect = screen.getByDisplayValue('addressForm.selectState');
    expect(stateSelect).toBeInTheDocument();

    // Check for some Cameroon states
    expect(screen.getByText('Adamawa')).toBeInTheDocument();
    expect(screen.getByText('Centre')).toBeInTheDocument();
    expect(screen.getByText('Littoral')).toBeInTheDocument();
  });

  it('handles form input changes', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <AddressForm onClose={mockOnClose} onSuccess={mockOnSuccess} />
    );

    const fullNameInput = screen.getByPlaceholderText(
      'addressForm.placeholders.fullName'
    );
    await user.type(fullNameInput, 'Jane Smith');

    expect(fullNameInput).toHaveValue('Jane Smith');
  });

  it('handles address type selection', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <AddressForm onClose={mockOnClose} onSuccess={mockOnSuccess} />
    );

    const workTypeButton = screen.getByText('addressForm.types.work');
    await user.click(workTypeButton);

    expect(workTypeButton).toHaveClass(
      'border-orange-600',
      'bg-orange-900/20',
      'text-orange-400'
    );
  });

  it('handles checkbox changes', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <AddressForm onClose={mockOnClose} onSuccess={mockOnSuccess} />
    );

    const defaultCheckbox = screen.getByLabelText('addressForm.setAsDefault');
    await user.click(defaultCheckbox);

    expect(defaultCheckbox).toBeChecked();
  });

  it('validates required fields', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <AddressForm onClose={mockOnClose} onSuccess={mockOnSuccess} />
    );

    const submitButton = screen.getByText('addressForm.saveAddress');
    await user.click(submitButton);

    expect(
      screen.getByText('addressForm.errors.fullNameRequired')
    ).toBeInTheDocument();
    expect(
      screen.getByText('addressForm.errors.phoneRequired')
    ).toBeInTheDocument();
    expect(
      screen.getByText('addressForm.errors.streetRequired')
    ).toBeInTheDocument();
    expect(
      screen.getByText('addressForm.errors.cityRequired')
    ).toBeInTheDocument();
    expect(
      screen.getByText('addressForm.errors.stateRequired')
    ).toBeInTheDocument();
    expect(
      screen.getByText('addressForm.errors.postalCodeRequired')
    ).toBeInTheDocument();
  });

  it('validates phone number format', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <AddressForm onClose={mockOnClose} onSuccess={mockOnSuccess} />
    );

    const phoneInput = screen.getByPlaceholderText('+237123456789');
    await user.type(phoneInput, '123456789'); // Invalid format

    const submitButton = screen.getByText('addressForm.saveAddress');
    await user.click(submitButton);

    expect(
      screen.getByText('addressForm.errors.phoneInvalid')
    ).toBeInTheDocument();
  });

  it('accepts valid phone number format', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <AddressForm onClose={mockOnClose} onSuccess={mockOnSuccess} />
    );

    const phoneInput = screen.getByPlaceholderText('+237123456789');
    await user.type(phoneInput, '+237123456789');

    const submitButton = screen.getByText('addressForm.saveAddress');
    await user.click(submitButton);

    expect(
      screen.queryByText('addressForm.errors.phoneInvalid')
    ).not.toBeInTheDocument();
  });

  it('clears field errors when user types', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <AddressForm onClose={mockOnClose} onSuccess={mockOnSuccess} />
    );

    // Trigger validation error
    const submitButton = screen.getByText('addressForm.saveAddress');
    await user.click(submitButton);

    expect(
      screen.getByText('addressForm.errors.fullNameRequired')
    ).toBeInTheDocument();

    // Type in the field
    const fullNameInput = screen.getByPlaceholderText(
      'addressForm.placeholders.fullName'
    );
    await user.type(fullNameInput, 'John Doe');

    // Error should be cleared
    expect(
      screen.queryByText('addressForm.errors.fullNameRequired')
    ).not.toBeInTheDocument();
  });

  it('handles form submission for new address', async () => {
    const user = userEvent.setup();
    mockCreateAddress.mockResolvedValue(mockAddress);

    renderWithProviders(
      <AddressForm onClose={mockOnClose} onSuccess={mockOnSuccess} />
    );

    // Fill required fields
    await user.type(
      screen.getByPlaceholderText('addressForm.placeholders.fullName'),
      'John Doe'
    );
    await user.type(
      screen.getByPlaceholderText('+237123456789'),
      '+237123456789'
    );
    await user.type(
      screen.getByPlaceholderText('addressForm.placeholders.streetAddress'),
      '123 Main St'
    );
    await user.type(
      screen.getByPlaceholderText('addressForm.placeholders.city'),
      'Douala'
    );
    await user.selectOptions(
      screen.getByDisplayValue('addressForm.selectState'),
      'Littoral'
    );
    await user.type(screen.getByPlaceholderText('1000'), '1000');

    const submitButton = screen.getByText('addressForm.saveAddress');
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockCreateAddress).toHaveBeenCalledWith({
        fullName: 'John Doe',
        phoneNumber: '+237123456789',
        streetAddress: '123 Main St',
        city: 'Douala',
        state: 'Littoral',
        postalCode: '1000',
        country: 'Cameroon',
        additionalInfo: '',
        type: 'HOME',
        isDefault: false,
        userId: 'test-user-1',
      });
    });

    expect(mockOnSuccess).toHaveBeenCalledWith(mockAddress);
    expect(mockOnClose).toHaveBeenCalled();
  });

  it('handles form submission for updating address', async () => {
    const user = userEvent.setup();
    mockUpdateAddress.mockResolvedValue(mockAddress);

    renderWithProviders(
      <AddressForm
        address={mockAddress}
        onClose={mockOnClose}
        onSuccess={mockOnSuccess}
      />
    );

    // Update a field
    const fullNameInput = screen.getByDisplayValue('John Doe');
    await user.clear(fullNameInput);
    await user.type(fullNameInput, 'Jane Smith');

    const submitButton = screen.getByText('addressForm.updateAddress');
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockUpdateAddress).toHaveBeenCalledWith({
        addressId: 'addr-1',
        updates: expect.objectContaining({
          fullName: 'Jane Smith',
        }),
      });
    });

    expect(mockOnSuccess).toHaveBeenCalledWith(mockAddress);
    expect(mockOnClose).toHaveBeenCalled();
  });

  it('handles form submission error', async () => {
    const user = userEvent.setup();
    const consoleSpy = jest
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    mockCreateAddress.mockRejectedValue(new Error('Save failed'));

    renderWithProviders(
      <AddressForm onClose={mockOnClose} onSuccess={mockOnSuccess} />
    );

    // Fill required fields
    await user.type(
      screen.getByPlaceholderText('addressForm.placeholders.fullName'),
      'John Doe'
    );
    await user.type(
      screen.getByPlaceholderText('+237123456789'),
      '+237123456789'
    );
    await user.type(
      screen.getByPlaceholderText('addressForm.placeholders.streetAddress'),
      '123 Main St'
    );
    await user.type(
      screen.getByPlaceholderText('addressForm.placeholders.city'),
      'Douala'
    );
    await user.selectOptions(
      screen.getByDisplayValue('addressForm.selectState'),
      'Littoral'
    );
    await user.type(screen.getByPlaceholderText('1000'), '1000');

    const submitButton = screen.getByText('addressForm.saveAddress');
    await user.click(submitButton);

    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith(
        'Address save error:',
        expect.any(Error)
      );
    });

    expect(mockOnSuccess).not.toHaveBeenCalled();
    expect(mockOnClose).not.toHaveBeenCalled();

    consoleSpy.mockRestore();
  });

  it('handles close button click', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <AddressForm onClose={mockOnClose} onSuccess={mockOnSuccess} />
    );

    const closeButton = screen.getAllByRole('button')[0]; // First button is the close button
    await user.click(closeButton);

    expect(mockOnClose).toHaveBeenCalled();
  });

  it('handles cancel button click', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <AddressForm onClose={mockOnClose} onSuccess={mockOnSuccess} />
    );

    const cancelButton = screen.getByText('addressForm.cancel');
    await user.click(cancelButton);

    expect(mockOnClose).toHaveBeenCalled();
  });

  it('shows loading state during submission', async () => {
    const user = userEvent.setup();
    mockCreateAddress.mockImplementation(
      () => new Promise(resolve => setTimeout(resolve, 100))
    );

    renderWithProviders(
      <AddressForm onClose={mockOnClose} onSuccess={mockOnSuccess} />
    );

    // Fill required fields
    await user.type(
      screen.getByPlaceholderText('addressForm.placeholders.fullName'),
      'John Doe'
    );
    await user.type(
      screen.getByPlaceholderText('+237123456789'),
      '+237123456789'
    );
    await user.type(
      screen.getByPlaceholderText('addressForm.placeholders.streetAddress'),
      '123 Main St'
    );
    await user.type(
      screen.getByPlaceholderText('addressForm.placeholders.city'),
      'Douala'
    );
    await user.selectOptions(
      screen.getByDisplayValue('addressForm.selectState'),
      'Littoral'
    );
    await user.type(screen.getByPlaceholderText('1000'), '1000');

    const submitButton = screen.getByText('addressForm.saveAddress');
    await user.click(submitButton);

    expect(screen.getByText('addressForm.saving')).toBeInTheDocument();
    expect(submitButton).toBeDisabled();
  });

  it('does not submit when no user', async () => {
    mockUseAuth.mockReturnValue({
      user: null,
      loading: false,
    });

    const user = userEvent.setup();
    renderWithProviders(
      <AddressForm onClose={mockOnClose} onSuccess={mockOnSuccess} />
    );

    // Fill required fields
    await user.type(
      screen.getByPlaceholderText('addressForm.placeholders.fullName'),
      'John Doe'
    );
    await user.type(
      screen.getByPlaceholderText('+237123456789'),
      '+237123456789'
    );
    await user.type(
      screen.getByPlaceholderText('addressForm.placeholders.streetAddress'),
      '123 Main St'
    );
    await user.type(
      screen.getByPlaceholderText('addressForm.placeholders.city'),
      'Douala'
    );
    await user.selectOptions(
      screen.getByDisplayValue('addressForm.selectState'),
      'Littoral'
    );
    await user.type(screen.getByPlaceholderText('1000'), '1000');

    const submitButton = screen.getByText('addressForm.saveAddress');
    await user.click(submitButton);

    expect(mockCreateAddress).not.toHaveBeenCalled();
  });

  it('applies correct CSS classes for validation errors', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <AddressForm onClose={mockOnClose} onSuccess={mockOnSuccess} />
    );

    const submitButton = screen.getByText('addressForm.saveAddress');
    await user.click(submitButton);

    const fullNameInput = screen.getByPlaceholderText(
      'addressForm.placeholders.fullName'
    );
    expect(fullNameInput).toHaveClass('border-red-500', 'focus:ring-red-500');
  });

  it('applies correct CSS classes for valid fields', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <AddressForm onClose={mockOnClose} onSuccess={mockOnSuccess} />
    );

    const fullNameInput = screen.getByPlaceholderText(
      'addressForm.placeholders.fullName'
    );
    await user.type(fullNameInput, 'John Doe');

    expect(fullNameInput).toHaveClass(
      'border-gray-600',
      'focus:ring-orange-500'
    );
  });
});
