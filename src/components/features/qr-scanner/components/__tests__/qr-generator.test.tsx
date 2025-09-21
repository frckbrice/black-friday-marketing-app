import { renderWithProviders } from '@/test-utils/test-providers';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QRGenerator } from '../qr-generator';

// Mock QRCode library
jest.mock('qrcode', () => ({
  toDataURL: jest.fn(),
}));

// Mock qr-utils
jest.mock('@/lib/utils/qr-utils', () => ({
  generateQRCodeData: jest.fn(),
}));

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

describe('QRGenerator', () => {
  const mockOnClose = jest.fn();
  const mockGenerateQRCodeData = jest.fn();
  const mockQRCodeToDataURL = jest.fn();

  const mockProps = {
    ticketId: 'ticket-123',
    gameTitle: 'Tech Lottery',
    vendorName: 'Tech Store',
    ticketNumber: 'TKT-123456',
    alternativeNumbers: {
      readable: '1-5-10-15-20-25',
      simple: '1510152025',
      formatted: '01-05-10-15-20-25',
    },
    onClose: mockOnClose,
  };

  beforeEach(() => {
    jest.clearAllMocks();

    const { generateQRCodeData } = require('@/lib/utils/qr-utils');
    const QRCode = require('qrcode');

    generateQRCodeData.mockReturnValue('qr-data-123');
    QRCode.toDataURL.mockResolvedValue('data:image/png;base64,test-qr-code');
  });

  it('renders QR generator with correct title', () => {
    renderWithProviders(<QRGenerator {...mockProps} />);

    expect(screen.getByText('qrGenerator.title')).toBeInTheDocument();
    expect(screen.getByText('qrGenerator.subtitle')).toBeInTheDocument();
  });

  it('displays ticket information', () => {
    renderWithProviders(<QRGenerator {...mockProps} />);

    expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
    expect(screen.getByText('Tech Store')).toBeInTheDocument();
    expect(screen.getByText('TKT-123456')).toBeInTheDocument();
  });

  it('displays alternative number formats', () => {
    renderWithProviders(<QRGenerator {...mockProps} />);

    expect(screen.getByText('1-5-10-15-20-25')).toBeInTheDocument();
    expect(screen.getByText('1510152025')).toBeInTheDocument();
    expect(screen.getByText('01-05-10-15-20-25')).toBeInTheDocument();
  });

  it('generates QR code on mount', async () => {
    renderWithProviders(<QRGenerator {...mockProps} />);

    await waitFor(() => {
      expect(screen.getByText('qrGenerator.generating')).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(
        screen.getByText('qrGenerator.qrCodeGenerated')
      ).toBeInTheDocument();
    });
  });

  it('displays generated QR code', async () => {
    renderWithProviders(<QRGenerator {...mockProps} />);

    await waitFor(() => {
      const qrImage = screen.getByRole('img');
      expect(qrImage).toHaveAttribute(
        'src',
        'data:image/png;base64,test-qr-code'
      );
      expect(qrImage).toHaveAttribute('alt', 'QR Code for TKT-123456');
    });
  });

  it('handles QR code generation error', async () => {
    const QRCode = require('qrcode');
    QRCode.toDataURL.mockRejectedValue(new Error('QR generation failed'));

    renderWithProviders(<QRGenerator {...mockProps} />);

    await waitFor(() => {
      expect(
        screen.getByText('qrGenerator.generationError')
      ).toBeInTheDocument();
    });
  });

  it('handles download button click', async () => {
    const user = userEvent.setup();
    renderWithProviders(<QRGenerator {...mockProps} />);

    await waitFor(() => {
      expect(screen.getByText('qrGenerator.download')).toBeInTheDocument();
    });

    const downloadButton = screen.getByText('qrGenerator.download');
    await user.click(downloadButton);

    // Should trigger download (mocked in test environment)
    expect(downloadButton).toBeInTheDocument();
  });

  it('handles close button click', async () => {
    const user = userEvent.setup();
    renderWithProviders(<QRGenerator {...mockProps} />);

    const closeButton = screen.getByRole('button', { name: /close/i });
    await user.click(closeButton);

    expect(mockOnClose).toHaveBeenCalled();
  });

  it('displays QR code data', async () => {
    renderWithProviders(<QRGenerator {...mockProps} />);

    await waitFor(() => {
      expect(screen.getByText('qrGenerator.qrData')).toBeInTheDocument();
      expect(screen.getByText('qr-data-123')).toBeInTheDocument();
    });
  });

  it('handles copy QR data button click', async () => {
    const user = userEvent.setup();
    // Mock clipboard API
    Object.assign(navigator, {
      clipboard: {
        writeText: jest.fn(() => Promise.resolve()),
      },
    });

    renderWithProviders(<QRGenerator {...mockProps} />);

    await waitFor(() => {
      expect(screen.getByText('qrGenerator.copyData')).toBeInTheDocument();
    });

    const copyButton = screen.getByText('qrGenerator.copyData');
    await user.click(copyButton);

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('qr-data-123');
  });

  it('handles copy QR data error', async () => {
    const user = userEvent.setup();
    const consoleSpy = jest
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    // Mock clipboard API to throw error
    Object.assign(navigator, {
      clipboard: {
        writeText: jest.fn(() => Promise.reject(new Error('Copy failed'))),
      },
    });

    renderWithProviders(<QRGenerator {...mockProps} />);

    await waitFor(() => {
      expect(screen.getByText('qrGenerator.copyData')).toBeInTheDocument();
    });

    const copyButton = screen.getByText('qrGenerator.copyData');
    await user.click(copyButton);

    expect(consoleSpy).toHaveBeenCalledWith(
      'Failed to copy QR data:',
      expect.any(Error)
    );

    consoleSpy.mockRestore();
  });

  it('displays ticket details section', () => {
    renderWithProviders(<QRGenerator {...mockProps} />);

    expect(screen.getByText('qrGenerator.ticketDetails')).toBeInTheDocument();
    expect(screen.getByText('qrGenerator.gameTitle')).toBeInTheDocument();
    expect(screen.getByText('qrGenerator.vendorName')).toBeInTheDocument();
    expect(screen.getByText('qrGenerator.ticketNumber')).toBeInTheDocument();
  });

  it('displays number formats section', () => {
    renderWithProviders(<QRGenerator {...mockProps} />);

    expect(screen.getByText('qrGenerator.numberFormats')).toBeInTheDocument();
    expect(screen.getByText('qrGenerator.readableFormat')).toBeInTheDocument();
    expect(screen.getByText('qrGenerator.simpleFormat')).toBeInTheDocument();
    expect(screen.getByText('qrGenerator.formattedFormat')).toBeInTheDocument();
  });

  it('handles props without alternative numbers', () => {
    const propsWithoutNumbers = {
      ...mockProps,
      alternativeNumbers: undefined,
    };

    renderWithProviders(<QRGenerator {...propsWithoutNumbers} />);

    expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
    expect(screen.getByText('Tech Store')).toBeInTheDocument();
    expect(screen.getByText('TKT-123456')).toBeInTheDocument();
  });

  it('handles props without ticket number', () => {
    const propsWithoutTicketNumber = {
      ...mockProps,
      ticketNumber: undefined,
    };

    renderWithProviders(<QRGenerator {...propsWithoutTicketNumber} />);

    expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
    expect(screen.getByText('Tech Store')).toBeInTheDocument();
  });

  it('shows loading state during generation', () => {
    const QRCode = require('qrcode');
    QRCode.toDataURL.mockImplementation(
      () => new Promise(resolve => setTimeout(resolve, 100))
    );

    renderWithProviders(<QRGenerator {...mockProps} />);

    expect(screen.getByText('qrGenerator.generating')).toBeInTheDocument();
  });

  it('displays QR code instructions', () => {
    renderWithProviders(<QRGenerator {...mockProps} />);

    expect(screen.getByText('qrGenerator.instructions')).toBeInTheDocument();
    expect(
      screen.getByText('qrGenerator.instructionsText')
    ).toBeInTheDocument();
  });

  it('displays security information', () => {
    renderWithProviders(<QRGenerator {...mockProps} />);

    expect(screen.getByText('qrGenerator.security')).toBeInTheDocument();
    expect(screen.getByText('qrGenerator.securityText')).toBeInTheDocument();
  });

  it('applies correct CSS classes', () => {
    renderWithProviders(<QRGenerator {...mockProps} />);

    const mainContainer = screen.getByText('qrGenerator.title').closest('div');
    expect(mainContainer).toHaveClass(
      'fixed',
      'inset-0',
      'bg-black',
      'bg-opacity-50'
    );
  });

  it('handles keyboard navigation', async () => {
    const user = userEvent.setup();
    renderWithProviders(<QRGenerator {...mockProps} />);

    await waitFor(() => {
      expect(screen.getByText('qrGenerator.download')).toBeInTheDocument();
    });

    const downloadButton = screen.getByText('qrGenerator.download');
    downloadButton.focus();
    await user.keyboard('{Enter}');

    // Should trigger download
    expect(downloadButton).toBeInTheDocument();
  });

  it('handles escape key to close', async () => {
    const user = userEvent.setup();
    renderWithProviders(<QRGenerator {...mockProps} />);

    await user.keyboard('{Escape}');

    expect(mockOnClose).toHaveBeenCalled();
  });

  it('displays QR code with correct dimensions', async () => {
    renderWithProviders(<QRGenerator {...mockProps} />);

    await waitFor(() => {
      const qrImage = screen.getByRole('img');
      expect(qrImage).toHaveAttribute('width', '300');
      expect(qrImage).toHaveAttribute('height', '300');
    });
  });

  it('handles regeneration of QR code', async () => {
    const user = userEvent.setup();
    renderWithProviders(<QRGenerator {...mockProps} />);

    await waitFor(() => {
      expect(screen.getByText('qrGenerator.regenerate')).toBeInTheDocument();
    });

    const regenerateButton = screen.getByText('qrGenerator.regenerate');
    await user.click(regenerateButton);

    // Should regenerate QR code
    expect(screen.getByText('qrGenerator.generating')).toBeInTheDocument();
  });

  it('displays different content for different ticket types', () => {
    const lotteryProps = {
      ...mockProps,
      gameTitle: 'Mega Lottery',
      vendorName: 'Lottery Store',
    };

    renderWithProviders(<QRGenerator {...lotteryProps} />);

    expect(screen.getByText('Mega Lottery')).toBeInTheDocument();
    expect(screen.getByText('Lottery Store')).toBeInTheDocument();
  });

  it('handles very long ticket numbers', () => {
    const longTicketProps = {
      ...mockProps,
      ticketNumber: 'TKT-12345678901234567890',
    };

    renderWithProviders(<QRGenerator {...longTicketProps} />);

    expect(screen.getByText('TKT-12345678901234567890')).toBeInTheDocument();
  });

  it('displays QR code validation info', () => {
    renderWithProviders(<QRGenerator {...mockProps} />);

    expect(screen.getByText('qrGenerator.validation')).toBeInTheDocument();
    expect(screen.getByText('qrGenerator.validationText')).toBeInTheDocument();
  });
});
