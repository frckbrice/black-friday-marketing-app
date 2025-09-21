import { renderWithProviders } from '@/test-utils/test-providers';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QRScanner } from '../qr-scanner';

// Mock jsQR
jest.mock('jsqr', () => jest.fn());

// Mock the QR scanner API mutations
jest.mock('../../api/mutations', () => ({
  useScanQRCode: jest.fn(),
  useManualQREntry: jest.fn(),
  useManualTicketValidation: jest.fn(),
}));

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

// Mock mediaDevices
if (!navigator.mediaDevices) {
  Object.defineProperty(navigator, 'mediaDevices', {
    value: {
      getUserMedia: jest.fn(),
    },
    writable: true,
  });
} else {
  navigator.mediaDevices.getUserMedia = jest.fn();
}

describe('QRScanner', () => {
  const mockOnScanResult = jest.fn();
  const mockOnClose = jest.fn();

  const mockScanQRCode = {
    mutate: jest.fn(),
    isPending: false,
  };

  const mockManualQREntry = {
    mutate: jest.fn(),
    isPending: false,
  };

  const mockManualTicketValidation = {
    mutate: jest.fn(),
    isPending: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();

    const {
      useScanQRCode,
      useManualQREntry,
      useManualTicketValidation,
    } = require('../../api/mutations');
    useScanQRCode.mockReturnValue(mockScanQRCode);
    useManualQREntry.mockReturnValue(mockManualQREntry);
    useManualTicketValidation.mockReturnValue(mockManualTicketValidation);

    // Mock successful camera access
    navigator.mediaDevices.getUserMedia.mockResolvedValue({
      getTracks: () => [{ stop: jest.fn() }],
    } as MediaStream);
  });

  it('renders QR scanner with correct title', () => {
    renderWithProviders(
      <QRScanner
        onScanResult={mockOnScanResult}
        onClose={mockOnClose}
        scannerType='player'
      />
    );

    expect(screen.getByText('qrScanner.title')).toBeInTheDocument();
    expect(screen.getByText('qrScanner.subtitle')).toBeInTheDocument();
  });

  it('displays camera access button', () => {
    renderWithProviders(
      <QRScanner
        onScanResult={mockOnScanResult}
        onClose={mockOnClose}
        scannerType='player'
      />
    );

    expect(screen.getByText('qrScanner.startScanning')).toBeInTheDocument();
  });

  it('displays manual entry option', () => {
    renderWithProviders(
      <QRScanner
        onScanResult={mockOnScanResult}
        onClose={mockOnClose}
        scannerType='player'
      />
    );

    expect(screen.getByText('qrScanner.manualEntry')).toBeInTheDocument();
  });

  it('displays file upload option', () => {
    renderWithProviders(
      <QRScanner
        onScanResult={mockOnScanResult}
        onClose={mockOnClose}
        scannerType='player'
      />
    );

    expect(screen.getByText('qrScanner.uploadImage')).toBeInTheDocument();
  });

  it('handles start scanning button click', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <QRScanner
        onScanResult={mockOnScanResult}
        onClose={mockOnClose}
        scannerType='player'
      />
    );

    const startButton = screen.getByText('qrScanner.startScanning');
    await user.click(startButton);

    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledWith({
      video: { facingMode: 'environment' },
    });
  });

  it('handles camera access error', async () => {
    const user = userEvent.setup();
    navigator.mediaDevices.getUserMedia.mockRejectedValue(
      new Error('Camera access denied')
    );

    renderWithProviders(
      <QRScanner
        onScanResult={mockOnScanResult}
        onClose={mockOnClose}
        scannerType='player'
      />
    );

    const startButton = screen.getByText('qrScanner.startScanning');
    await user.click(startButton);

    await waitFor(() => {
      expect(screen.getByText('qrScanner.cameraError')).toBeInTheDocument();
    });
  });

  it('handles manual entry button click', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <QRScanner
        onScanResult={mockOnScanResult}
        onClose={mockOnClose}
        scannerType='player'
      />
    );

    const manualButton = screen.getByText('qrScanner.manualEntry');
    await user.click(manualButton);

    expect(screen.getByText('qrScanner.enterCode')).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText('qrScanner.enterCodePlaceholder')
    ).toBeInTheDocument();
  });

  it('handles manual code entry', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <QRScanner
        onScanResult={mockOnScanResult}
        onClose={mockOnClose}
        scannerType='player'
      />
    );

    // Open manual entry
    const manualButton = screen.getByText('qrScanner.manualEntry');
    await user.click(manualButton);

    // Enter code
    const codeInput = screen.getByPlaceholderText(
      'qrScanner.enterCodePlaceholder'
    );
    await user.type(codeInput, 'TKT-123456');

    const submitButton = screen.getByText('qrScanner.validateCode');
    await user.click(submitButton);

    expect(mockManualQREntry.mutate).toHaveBeenCalledWith({
      code: 'TKT-123456',
    });
  });

  it('handles file upload', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <QRScanner
        onScanResult={mockOnScanResult}
        onClose={mockOnClose}
        scannerType='player'
      />
    );

    const fileInput = screen.getByLabelText('qrScanner.uploadImage');
    const file = new File(['test'], 'test.png', { type: 'image/png' });

    await user.upload(fileInput, file);

    // Should trigger file processing
    expect(fileInput.files[0]).toBe(file);
  });

  it('handles close button click', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <QRScanner
        onScanResult={mockOnScanResult}
        onClose={mockOnClose}
        scannerType='player'
      />
    );

    const closeButton = screen.getByRole('button', { name: /close/i });
    await user.click(closeButton);

    expect(mockOnClose).toHaveBeenCalled();
  });

  it('displays different content for vendor scanner type', () => {
    renderWithProviders(
      <QRScanner
        onScanResult={mockOnScanResult}
        onClose={mockOnClose}
        scannerType='vendor'
      />
    );

    expect(screen.getByText('qrScanner.vendorTitle')).toBeInTheDocument();
    expect(screen.getByText('qrScanner.vendorSubtitle')).toBeInTheDocument();
  });

  it('handles successful QR code scan', async () => {
    const user = userEvent.setup();
    const mockScanResult = {
      success: true,
      data: 'TKT-123456',
      type: 'TICKET',
    };

    mockScanQRCode.mutate.mockImplementation(({ onSuccess }) => {
      onSuccess(mockScanResult);
    });

    renderWithProviders(
      <QRScanner
        onScanResult={mockOnScanResult}
        onClose={mockOnClose}
        scannerType='player'
      />
    );

    // Start scanning
    const startButton = screen.getByText('qrScanner.startScanning');
    await user.click(startButton);

    // Simulate successful scan
    await waitFor(() => {
      expect(mockOnScanResult).toHaveBeenCalledWith('TKT-123456');
    });
  });

  it('handles failed QR code scan', async () => {
    const user = userEvent.setup();
    const mockError = {
      success: false,
      error: 'Invalid QR code',
    };

    mockScanQRCode.mutate.mockImplementation(({ onError }) => {
      onError(mockError);
    });

    renderWithProviders(
      <QRScanner
        onScanResult={mockOnScanResult}
        onClose={mockOnClose}
        scannerType='player'
      />
    );

    // Start scanning
    const startButton = screen.getByText('qrScanner.startScanning');
    await user.click(startButton);

    await waitFor(() => {
      expect(screen.getByText('Invalid QR code')).toBeInTheDocument();
    });
  });

  it('handles manual code validation success', async () => {
    const user = userEvent.setup();
    const mockValidationResult = {
      success: true,
      data: 'TKT-123456',
      type: 'TICKET',
    };

    mockManualQREntry.mutate.mockImplementation(({ onSuccess }) => {
      onSuccess(mockValidationResult);
    });

    renderWithProviders(
      <QRScanner
        onScanResult={mockOnScanResult}
        onClose={mockOnClose}
        scannerType='player'
      />
    );

    // Open manual entry
    const manualButton = screen.getByText('qrScanner.manualEntry');
    await user.click(manualButton);

    // Enter code
    const codeInput = screen.getByPlaceholderText(
      'qrScanner.enterCodePlaceholder'
    );
    await user.type(codeInput, 'TKT-123456');

    const submitButton = screen.getByText('qrScanner.validateCode');
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockOnScanResult).toHaveBeenCalledWith('TKT-123456');
    });
  });

  it('handles manual code validation error', async () => {
    const user = userEvent.setup();
    const mockError = {
      success: false,
      error: 'Invalid ticket code',
    };

    mockManualQREntry.mutate.mockImplementation(({ onError }) => {
      onError(mockError);
    });

    renderWithProviders(
      <QRScanner
        onScanResult={mockOnScanResult}
        onClose={mockOnClose}
        scannerType='player'
      />
    );

    // Open manual entry
    const manualButton = screen.getByText('qrScanner.manualEntry');
    await user.click(manualButton);

    // Enter code
    const codeInput = screen.getByPlaceholderText(
      'qrScanner.enterCodePlaceholder'
    );
    await user.type(codeInput, 'INVALID');

    const submitButton = screen.getByText('qrScanner.validateCode');
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Invalid ticket code')).toBeInTheDocument();
    });
  });

  it('shows loading state during processing', async () => {
    const user = userEvent.setup();
    mockManualQREntry.mutate.mockImplementation(
      () => new Promise(resolve => setTimeout(resolve, 100))
    );

    renderWithProviders(
      <QRScanner
        onScanResult={mockOnScanResult}
        onClose={mockOnClose}
        scannerType='player'
      />
    );

    // Open manual entry
    const manualButton = screen.getByText('qrScanner.manualEntry');
    await user.click(manualButton);

    // Enter code
    const codeInput = screen.getByPlaceholderText(
      'qrScanner.enterCodePlaceholder'
    );
    await user.type(codeInput, 'TKT-123456');

    const submitButton = screen.getByText('qrScanner.validateCode');
    await user.click(submitButton);

    expect(screen.getByText('qrScanner.validating')).toBeInTheDocument();
    expect(submitButton).toBeDisabled();
  });

  it('handles stop scanning', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <QRScanner
        onScanResult={mockOnScanResult}
        onClose={mockOnClose}
        scannerType='player'
      />
    );

    // Start scanning
    const startButton = screen.getByText('qrScanner.startScanning');
    await user.click(startButton);

    // Stop scanning
    const stopButton = screen.getByText('qrScanner.stopScanning');
    await user.click(stopButton);

    expect(screen.getByText('qrScanner.startScanning')).toBeInTheDocument();
  });

  it('displays camera preview when scanning', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <QRScanner
        onScanResult={mockOnScanResult}
        onClose={mockOnClose}
        scannerType='player'
      />
    );

    // Start scanning
    const startButton = screen.getByText('qrScanner.startScanning');
    await user.click(startButton);

    await waitFor(() => {
      expect(screen.getByText('qrScanner.scanning')).toBeInTheDocument();
    });
  });

  it('handles no camera available', () => {
    navigator.mediaDevices.getUserMedia.mockRejectedValue(
      new Error('No camera')
    );

    renderWithProviders(
      <QRScanner
        onScanResult={mockOnScanResult}
        onClose={mockOnClose}
        scannerType='player'
      />
    );

    expect(screen.getByText('qrScanner.noCamera')).toBeInTheDocument();
  });

  it('applies correct CSS classes', () => {
    renderWithProviders(
      <QRScanner
        onScanResult={mockOnScanResult}
        onClose={mockOnClose}
        scannerType='player'
      />
    );

    const mainContainer = screen.getByText('qrScanner.title').closest('div');
    expect(mainContainer).toHaveClass(
      'fixed',
      'inset-0',
      'bg-black',
      'bg-opacity-50'
    );
  });

  it('handles keyboard navigation', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <QRScanner
        onScanResult={mockOnScanResult}
        onClose={mockOnClose}
        scannerType='player'
      />
    );

    const startButton = screen.getByText('qrScanner.startScanning');
    startButton.focus();
    await user.keyboard('{Enter}');

    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalled();
  });

  it('handles escape key to close', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <QRScanner
        onScanResult={mockOnScanResult}
        onClose={mockOnClose}
        scannerType='player'
      />
    );

    await user.keyboard('{Escape}');

    expect(mockOnClose).toHaveBeenCalled();
  });
});
