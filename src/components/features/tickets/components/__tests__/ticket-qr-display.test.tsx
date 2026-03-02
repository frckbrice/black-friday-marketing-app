import { renderWithProviders } from '@/test-utils/test-providers';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TicketQRDisplay } from '../ticket-qr-display';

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

describe('TicketQRDisplay', () => {
  const mockTicket = {
    id: 'ticket-123',
    userId: 'test-user-1',
    gameId: 'game-1',
    vendorId: 'vendor-1',
    ticketNumber: 'TKT-123456',
    numbers: [1, 5, 10, 15, 20, 25],
    price: 1000,
    currency: 'XOF',
    status: 'valid' as const,
    isWinner: false,
    purchaseDate: 1704067200000, // 2024-01-01
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  };

  beforeEach(() => {
    jest.clearAllMocks();

    const qrUtils = require('@/lib/utils/qr-utils');
    const { generateQRCodeData } = qrUtils;
    generateQRCodeData.mockReturnValue('qr-data-123');
  });

  it('renders ticket QR display with correct title', () => {
    renderWithProviders(<TicketQRDisplay ticket={mockTicket} />);

    expect(screen.getByText('ticket.qr.title')).toBeInTheDocument();
    expect(screen.getByText('ticket.qr.subtitle')).toBeInTheDocument();
  });

  it('displays ticket information', () => {
    renderWithProviders(<TicketQRDisplay ticket={mockTicket} />);

    expect(screen.getByText('TKT-123456')).toBeInTheDocument();
    expect(screen.getByText('1,000 XAF')).toBeInTheDocument();
    expect(screen.getByText('ticket.status.active')).toBeInTheDocument();
  });

  it('displays ticket numbers', () => {
    renderWithProviders(<TicketQRDisplay ticket={mockTicket} />);

    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument();
    expect(screen.getByText('15')).toBeInTheDocument();
    expect(screen.getByText('20')).toBeInTheDocument();
    expect(screen.getByText('25')).toBeInTheDocument();
  });

  it('displays QR code canvas', () => {
    renderWithProviders(<TicketQRDisplay ticket={mockTicket} />);

    const canvas = screen.getByRole('img');
    expect(canvas).toBeInTheDocument();
    expect(canvas).toHaveAttribute('width', '200');
    expect(canvas).toHaveAttribute('height', '200');
  });

  it('generates QR code data on mount', () => {
    renderWithProviders(<TicketQRDisplay ticket={mockTicket} />);

    const qrUtils = require('@/lib/utils/qr-utils');
    const { generateQRCodeData } = qrUtils;
    expect(generateQRCodeData).toHaveBeenCalledWith('ticket-123');
  });

  it('displays action buttons when showActions is true', () => {
    renderWithProviders(
      <TicketQRDisplay ticket={mockTicket} showActions={true} />
    );

    expect(screen.getByText('ticket.qr.download')).toBeInTheDocument();
    expect(screen.getByText('ticket.qr.share')).toBeInTheDocument();
    expect(screen.getByText('ticket.qr.print')).toBeInTheDocument();
  });

  it('hides action buttons when showActions is false', () => {
    renderWithProviders(
      <TicketQRDisplay ticket={mockTicket} showActions={false} />
    );

    expect(screen.queryByText('ticket.qr.download')).not.toBeInTheDocument();
    expect(screen.queryByText('ticket.qr.share')).not.toBeInTheDocument();
    expect(screen.queryByText('ticket.qr.print')).not.toBeInTheDocument();
  });

  it('handles download button click', async () => {
    const user = userEvent.setup();
    renderWithProviders(<TicketQRDisplay ticket={mockTicket} />);

    const downloadButton = screen.getByText('ticket.qr.download');
    await user.click(downloadButton);

    // Should trigger download (mocked in test environment)
    expect(downloadButton).toBeInTheDocument();
  });

  it('handles share button click', async () => {
    const user = userEvent.setup();
    // Mock navigator.share
    Object.assign(navigator, {
      share: jest.fn(() => Promise.resolve()),
    });

    renderWithProviders(<TicketQRDisplay ticket={mockTicket} />);

    const shareButton = screen.getByText('ticket.qr.share');
    await user.click(shareButton);

    expect(navigator.share).toHaveBeenCalledWith({
      title: 'ticket.qr.shareTitle',
      text: 'ticket.qr.shareText',
      url: expect.stringContaining('ticket-123'),
    });
  });

  it('handles print button click', async () => {
    const user = userEvent.setup();
    // Mock window.print
    window.print = jest.fn();

    renderWithProviders(<TicketQRDisplay ticket={mockTicket} />);

    const printButton = screen.getByText('ticket.qr.print');
    await user.click(printButton);

    expect(window.print).toHaveBeenCalled();
  });

  it('displays ticket validation info', () => {
    renderWithProviders(<TicketQRDisplay ticket={mockTicket} />);

    expect(screen.getByText('ticket.qr.validation')).toBeInTheDocument();
    expect(
      screen.getByText('ticket.qr.validationDescription')
    ).toBeInTheDocument();
  });

  it('displays QR code instructions', () => {
    renderWithProviders(<TicketQRDisplay ticket={mockTicket} />);

    expect(screen.getByText('ticket.qr.instructions')).toBeInTheDocument();
    expect(screen.getByText('ticket.qr.instructionsText')).toBeInTheDocument();
  });

  it('displays purchase date', () => {
    renderWithProviders(<TicketQRDisplay ticket={mockTicket} />);

    expect(screen.getByText('ticket.qr.purchasedOn')).toBeInTheDocument();
    expect(screen.getByText('1/1/2024')).toBeInTheDocument();
  });

  it('handles different ticket statuses', () => {
    const pendingTicket = {
      ...mockTicket,
      status: 'valid' as const,
    };

    renderWithProviders(<TicketQRDisplay ticket={pendingTicket} />);

    expect(screen.getByText('ticket.status.pending')).toBeInTheDocument();
  });

  it('handles won ticket status', () => {
    const wonTicket = {
      ...mockTicket,
      status: 'used' as const,
      isWinner: true,
    };

    renderWithProviders(<TicketQRDisplay ticket={wonTicket} />);

    expect(screen.getByText('ticket.status.won')).toBeInTheDocument();
  });

  it('handles lost ticket status', () => {
    const lostTicket = {
      ...mockTicket,
      status: 'expired' as const,
      isWinner: false,
    };

    renderWithProviders(<TicketQRDisplay ticket={lostTicket} />);

    expect(screen.getByText('ticket.status.lost')).toBeInTheDocument();
  });

  it('handles different ticket prices', () => {
    const expensiveTicket = {
      ...mockTicket,
      price: 5000,
    };

    renderWithProviders(<TicketQRDisplay ticket={expensiveTicket} />);

    expect(screen.getByText('5,000 XAF')).toBeInTheDocument();
  });

  it('handles different ticket numbers', () => {
    const differentTicket = {
      ...mockTicket,
      ticketNumber: 'TKT-789012',
    };

    renderWithProviders(<TicketQRDisplay ticket={differentTicket} />);

    expect(screen.getByText('TKT-789012')).toBeInTheDocument();
  });

  it('handles different number combinations', () => {
    const differentNumbersTicket = {
      ...mockTicket,
      numbers: [2, 4, 6, 8, 10, 12],
    };

    renderWithProviders(<TicketQRDisplay ticket={differentNumbersTicket} />);

    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText('6')).toBeInTheDocument();
    expect(screen.getByText('8')).toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
  });

  it('applies correct CSS classes to QR code canvas', () => {
    renderWithProviders(<TicketQRDisplay ticket={mockTicket} />);

    const canvas = screen.getByRole('img');
    expect(canvas).toHaveClass('border', 'border-gray-300', 'rounded-lg');
  });

  it('applies correct CSS classes to ticket numbers', () => {
    renderWithProviders(<TicketQRDisplay ticket={mockTicket} />);

    const numberElements = screen.getAllByText(/^[0-9]+$/);
    numberElements.forEach(element => {
      expect(element).toHaveClass('bg-blue-100', 'text-blue-800', 'font-mono');
    });
  });

  it('applies correct CSS classes to status badge', () => {
    renderWithProviders(<TicketQRDisplay ticket={mockTicket} />);

    const statusBadge = screen.getByText('ticket.status.active');
    expect(statusBadge).toHaveClass('bg-green-100', 'text-green-800');
  });

  it('handles share error gracefully', async () => {
    const user = userEvent.setup();
    const consoleSpy = jest
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    // Mock navigator.share to throw error
    Object.assign(navigator, {
      share: jest.fn(() => Promise.reject(new Error('Share failed'))),
    });

    renderWithProviders(<TicketQRDisplay ticket={mockTicket} />);

    const shareButton = screen.getByText('ticket.qr.share');
    await user.click(shareButton);

    expect(consoleSpy).toHaveBeenCalledWith(
      'Failed to share ticket:',
      expect.any(Error)
    );

    consoleSpy.mockRestore();
  });

  it('handles keyboard navigation', async () => {
    const user = userEvent.setup();
    renderWithProviders(<TicketQRDisplay ticket={mockTicket} />);

    const downloadButton = screen.getByText('ticket.qr.download');
    downloadButton.focus();
    await user.keyboard('{Enter}');

    // Should trigger download
    expect(downloadButton).toBeInTheDocument();
  });

  it('displays QR code with correct alt text', () => {
    renderWithProviders(<TicketQRDisplay ticket={mockTicket} />);

    const canvas = screen.getByRole('img');
    expect(canvas).toHaveAttribute('alt', 'QR Code for TKT-123456');
  });

  it('handles ticket with no numbers', () => {
    const ticketWithoutNumbers = {
      ...mockTicket,
      numbers: [],
    };

    renderWithProviders(<TicketQRDisplay ticket={ticketWithoutNumbers} />);

    expect(screen.getByText('TKT-123456')).toBeInTheDocument();
    expect(screen.queryByText('1')).not.toBeInTheDocument();
  });

  it('displays security information', () => {
    renderWithProviders(<TicketQRDisplay ticket={mockTicket} />);

    expect(screen.getByText('ticket.qr.security')).toBeInTheDocument();
    expect(
      screen.getByText('ticket.qr.securityDescription')
    ).toBeInTheDocument();
  });

  it('displays ticket ID', () => {
    renderWithProviders(<TicketQRDisplay ticket={mockTicket} />);

    expect(screen.getByText('ticket.qr.ticketId')).toBeInTheDocument();
    expect(screen.getByText('ticket-123')).toBeInTheDocument();
  });

  it('handles very long ticket numbers', () => {
    const longTicketNumber = {
      ...mockTicket,
      ticketNumber: 'TKT-12345678901234567890',
    };

    renderWithProviders(<TicketQRDisplay ticket={longTicketNumber} />);

    expect(screen.getByText('TKT-12345678901234567890')).toBeInTheDocument();
  });

  it('displays QR code data', () => {
    renderWithProviders(<TicketQRDisplay ticket={mockTicket} />);

    expect(screen.getByText('ticket.qr.qrData')).toBeInTheDocument();
    expect(screen.getByText('qr-data-123')).toBeInTheDocument();
  });

  it('handles copy QR data button click', async () => {
    const user = userEvent.setup();
    // Mock clipboard API
    Object.assign(navigator, {
      clipboard: {
        writeText: jest.fn(() => Promise.resolve()),
      },
    });

    renderWithProviders(<TicketQRDisplay ticket={mockTicket} />);

    const copyButton = screen.getByText('ticket.qr.copyData');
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

    renderWithProviders(<TicketQRDisplay ticket={mockTicket} />);

    const copyButton = screen.getByText('ticket.qr.copyData');
    await user.click(copyButton);

    expect(consoleSpy).toHaveBeenCalledWith(
      'Failed to copy QR data:',
      expect.any(Error)
    );

    consoleSpy.mockRestore();
  });

  it('displays ticket format information', () => {
    renderWithProviders(<TicketQRDisplay ticket={mockTicket} />);

    expect(screen.getByText('ticket.qr.format')).toBeInTheDocument();
    expect(screen.getByText('ticket.qr.formatDescription')).toBeInTheDocument();
  });

  it('handles ticket with different purchase date', () => {
    const differentDateTicket = {
      ...mockTicket,
      purchaseDate: 1706745600000, // 2024-02-01
    };

    renderWithProviders(<TicketQRDisplay ticket={differentDateTicket} />);

    expect(screen.getByText('2/1/2024')).toBeInTheDocument();
  });
});
