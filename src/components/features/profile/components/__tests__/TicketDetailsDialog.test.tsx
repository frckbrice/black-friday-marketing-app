import { renderWithProviders } from '@/test-utils/test-providers';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TicketDetailsDialog from '../TicketDetailsDialog';

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

describe('TicketDetailsDialog', () => {
  const mockOnOpenChange = jest.fn();
  const mockOnDownload = jest.fn();
  const mockFormatCurrency = jest.fn(
    (amount: number) => `${amount.toLocaleString()} XAF`
  );
  const mockFormatDate = jest.fn((timestamp: number) =>
    new Date(timestamp).toLocaleDateString()
  );

  const mockTicket = {
    id: 'ticket-1',
    userId: 'test-user-1',
    gameId: 'game-1',
    ticketNumber: 'TKT-123456',
    numbers: [1, 5, 10, 15, 20, 25],
    price: 1000,
    status: 'ACTIVE',
    purchaseDate: 1704067200000, // 2024-01-01
    game: {
      id: 'game-1',
      title: 'Tech Lottery',
      description: 'Win amazing tech prizes',
      drawDate: 1706745600000, // 2024-02-01
      status: 'ACTIVE',
      ticketPrice: 1000,
      maxParticipants: 1000,
      participantsCount: 500,
    },
    formattedPrice: '1,000 XAF',
    formattedPurchaseDate: '1/1/2024',
    statusColor: 'bg-green-100 text-green-800',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders ticket details dialog when open', () => {
    renderWithProviders(
      <TicketDetailsDialog
        ticket={mockTicket}
        open={true}
        onOpenChange={mockOnOpenChange}
        onDownload={mockOnDownload}
        formatCurrency={mockFormatCurrency}
        formatDate={mockFormatDate}
      />
    );

    expect(screen.getByText('ticket.details.title')).toBeInTheDocument();
    expect(screen.getByText('ticket.details.subtitle')).toBeInTheDocument();
  });

  it('does not render when closed', () => {
    renderWithProviders(
      <TicketDetailsDialog
        ticket={mockTicket}
        open={false}
        onOpenChange={mockOnOpenChange}
        onDownload={mockOnDownload}
        formatCurrency={mockFormatCurrency}
        formatDate={mockFormatDate}
      />
    );

    expect(screen.queryByText('ticket.details.title')).not.toBeInTheDocument();
  });

  it('displays ticket information', () => {
    renderWithProviders(
      <TicketDetailsDialog
        ticket={mockTicket}
        open={true}
        onOpenChange={mockOnOpenChange}
        onDownload={mockOnDownload}
        formatCurrency={mockFormatCurrency}
        formatDate={mockFormatDate}
      />
    );

    expect(screen.getByText('TKT-123456')).toBeInTheDocument();
    expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
    expect(screen.getByText('1,000 XAF')).toBeInTheDocument();
    expect(screen.getByText('1/1/2024')).toBeInTheDocument();
  });

  it('displays ticket numbers', () => {
    renderWithProviders(
      <TicketDetailsDialog
        ticket={mockTicket}
        open={true}
        onOpenChange={mockOnOpenChange}
        onDownload={mockOnDownload}
        formatCurrency={mockFormatCurrency}
        formatDate={mockFormatDate}
      />
    );

    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument();
    expect(screen.getByText('15')).toBeInTheDocument();
    expect(screen.getByText('20')).toBeInTheDocument();
    expect(screen.getByText('25')).toBeInTheDocument();
  });

  it('displays ticket status', () => {
    renderWithProviders(
      <TicketDetailsDialog
        ticket={mockTicket}
        open={true}
        onOpenChange={mockOnOpenChange}
        onDownload={mockOnDownload}
        formatCurrency={mockFormatCurrency}
        formatDate={mockFormatDate}
      />
    );

    expect(screen.getByText('ticket.status.active')).toBeInTheDocument();
  });

  it('displays game information', () => {
    renderWithProviders(
      <TicketDetailsDialog
        ticket={mockTicket}
        open={true}
        onOpenChange={mockOnOpenChange}
        onDownload={mockOnDownload}
        formatCurrency={mockFormatCurrency}
        formatDate={mockFormatDate}
      />
    );

    expect(screen.getByText('ticket.details.game')).toBeInTheDocument();
    expect(screen.getByText('Tech Lottery')).toBeInTheDocument();
    expect(screen.getByText('Win amazing tech prizes')).toBeInTheDocument();
  });

  it('displays draw date', () => {
    renderWithProviders(
      <TicketDetailsDialog
        ticket={mockTicket}
        open={true}
        onOpenChange={mockOnOpenChange}
        onDownload={mockOnDownload}
        formatCurrency={mockFormatCurrency}
        formatDate={mockFormatDate}
      />
    );

    expect(screen.getByText('ticket.details.drawDate')).toBeInTheDocument();
    expect(screen.getByText('2/1/2024')).toBeInTheDocument();
  });

  it('displays participants count', () => {
    renderWithProviders(
      <TicketDetailsDialog
        ticket={mockTicket}
        open={true}
        onOpenChange={mockOnOpenChange}
        onDownload={mockOnDownload}
        formatCurrency={mockFormatCurrency}
        formatDate={mockFormatDate}
      />
    );

    expect(screen.getByText('ticket.details.participants')).toBeInTheDocument();
    expect(screen.getByText('500 / 1,000')).toBeInTheDocument();
  });

  it('handles download button click', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <TicketDetailsDialog
        ticket={mockTicket}
        open={true}
        onOpenChange={mockOnOpenChange}
        onDownload={mockOnDownload}
        formatCurrency={mockFormatCurrency}
        formatDate={mockFormatDate}
      />
    );

    const downloadButton = screen.getByText('ticket.details.download');
    await user.click(downloadButton);

    expect(mockOnDownload).toHaveBeenCalledWith(mockTicket);
  });

  it('handles close button click', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <TicketDetailsDialog
        ticket={mockTicket}
        open={true}
        onOpenChange={mockOnOpenChange}
        onDownload={mockOnDownload}
        formatCurrency={mockFormatCurrency}
        formatDate={mockFormatDate}
      />
    );

    const closeButton = screen.getByRole('button', { name: /close/i });
    await user.click(closeButton);

    expect(mockOnOpenChange).toHaveBeenCalledWith(false);
  });

  it('handles dialog overlay click', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <TicketDetailsDialog
        ticket={mockTicket}
        open={true}
        onOpenChange={mockOnOpenChange}
        onDownload={mockOnDownload}
        formatCurrency={mockFormatCurrency}
        formatDate={mockFormatDate}
      />
    );

    const dialog = screen.getByRole('dialog');
    await user.click(dialog);

    // Should not close on dialog content click
    expect(mockOnOpenChange).not.toHaveBeenCalled();
  });

  it('displays QR code section', () => {
    renderWithProviders(
      <TicketDetailsDialog
        ticket={mockTicket}
        open={true}
        onOpenChange={mockOnOpenChange}
        onDownload={mockOnDownload}
        formatCurrency={mockFormatCurrency}
        formatDate={mockFormatDate}
      />
    );

    expect(screen.getByText('ticket.details.qrCode')).toBeInTheDocument();
    expect(
      screen.getByText('ticket.details.qrDescription')
    ).toBeInTheDocument();
  });

  it('displays ticket validation info', () => {
    renderWithProviders(
      <TicketDetailsDialog
        ticket={mockTicket}
        open={true}
        onOpenChange={mockOnOpenChange}
        onDownload={mockOnDownload}
        formatCurrency={mockFormatCurrency}
        formatDate={mockFormatDate}
      />
    );

    expect(screen.getByText('ticket.details.validation')).toBeInTheDocument();
    expect(
      screen.getByText('ticket.details.validationDescription')
    ).toBeInTheDocument();
  });

  it('handles different ticket statuses', () => {
    const pendingTicket = {
      ...mockTicket,
      status: 'PENDING',
      statusColor: 'bg-yellow-100 text-yellow-800',
    };

    renderWithProviders(
      <TicketDetailsDialog
        ticket={pendingTicket}
        open={true}
        onOpenChange={mockOnOpenChange}
        onDownload={mockOnDownload}
        formatCurrency={mockFormatCurrency}
        formatDate={mockFormatDate}
      />
    );

    expect(screen.getByText('ticket.status.pending')).toBeInTheDocument();
  });

  it('handles won ticket status', () => {
    const wonTicket = {
      ...mockTicket,
      status: 'WON',
      statusColor: 'bg-green-100 text-green-800',
    };

    renderWithProviders(
      <TicketDetailsDialog
        ticket={wonTicket}
        open={true}
        onOpenChange={mockOnOpenChange}
        onDownload={mockOnDownload}
        formatCurrency={mockFormatCurrency}
        formatDate={mockFormatDate}
      />
    );

    expect(screen.getByText('ticket.status.won')).toBeInTheDocument();
  });

  it('handles lost ticket status', () => {
    const lostTicket = {
      ...mockTicket,
      status: 'LOST',
      statusColor: 'bg-red-100 text-red-800',
    };

    renderWithProviders(
      <TicketDetailsDialog
        ticket={lostTicket}
        open={true}
        onOpenChange={mockOnOpenChange}
        onDownload={mockOnDownload}
        formatCurrency={mockFormatCurrency}
        formatDate={mockFormatDate}
      />
    );

    expect(screen.getByText('ticket.status.lost')).toBeInTheDocument();
  });

  it('handles ticket without game data', () => {
    const ticketWithoutGame = {
      ...mockTicket,
      game: undefined,
    };

    renderWithProviders(
      <TicketDetailsDialog
        ticket={ticketWithoutGame}
        open={true}
        onOpenChange={mockOnOpenChange}
        onDownload={mockOnDownload}
        formatCurrency={mockFormatCurrency}
        formatDate={mockFormatDate}
      />
    );

    expect(screen.getByText('ticket.details.game')).toBeInTheDocument();
    expect(screen.getByText('ticket.details.gameNotFound')).toBeInTheDocument();
  });

  it('applies correct CSS classes to status badge', () => {
    renderWithProviders(
      <TicketDetailsDialog
        ticket={mockTicket}
        open={true}
        onOpenChange={mockOnOpenChange}
        onDownload={mockOnDownload}
        formatCurrency={mockFormatCurrency}
        formatDate={mockFormatDate}
      />
    );

    const statusBadge = screen.getByText('ticket.status.active');
    expect(statusBadge).toHaveClass('bg-green-100', 'text-green-800');
  });

  it('applies correct CSS classes to ticket numbers', () => {
    renderWithProviders(
      <TicketDetailsDialog
        ticket={mockTicket}
        open={true}
        onOpenChange={mockOnOpenChange}
        onDownload={mockOnDownload}
        formatCurrency={mockFormatCurrency}
        formatDate={mockFormatDate}
      />
    );

    const numberElements = screen.getAllByText(/^[0-9]+$/);
    numberElements.forEach(element => {
      expect(element).toHaveClass('bg-blue-100', 'text-blue-800', 'font-mono');
    });
  });

  it('displays ticket price with correct formatting', () => {
    renderWithProviders(
      <TicketDetailsDialog
        ticket={mockTicket}
        open={true}
        onOpenChange={mockOnOpenChange}
        onDownload={mockOnDownload}
        formatCurrency={mockFormatCurrency}
        formatDate={mockFormatDate}
      />
    );

    expect(mockFormatCurrency).toHaveBeenCalledWith(1000);
    expect(screen.getByText('1,000 XAF')).toBeInTheDocument();
  });

  it('displays purchase date with correct formatting', () => {
    renderWithProviders(
      <TicketDetailsDialog
        ticket={mockTicket}
        open={true}
        onOpenChange={mockOnOpenChange}
        onDownload={mockOnDownload}
        formatCurrency={mockFormatCurrency}
        formatDate={mockFormatDate}
      />
    );

    expect(mockFormatDate).toHaveBeenCalledWith(1704067200000);
    expect(screen.getByText('1/1/2024')).toBeInTheDocument();
  });

  it('handles keyboard navigation', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <TicketDetailsDialog
        ticket={mockTicket}
        open={true}
        onOpenChange={mockOnOpenChange}
        onDownload={mockOnDownload}
        formatCurrency={mockFormatCurrency}
        formatDate={mockFormatDate}
      />
    );

    const downloadButton = screen.getByText('ticket.details.download');
    downloadButton.focus();
    await user.keyboard('{Enter}');

    expect(mockOnDownload).toHaveBeenCalledWith(mockTicket);
  });

  it('handles escape key to close dialog', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <TicketDetailsDialog
        ticket={mockTicket}
        open={true}
        onOpenChange={mockOnOpenChange}
        onDownload={mockOnDownload}
        formatCurrency={mockFormatCurrency}
        formatDate={mockFormatDate}
      />
    );

    await user.keyboard('{Escape}');

    expect(mockOnOpenChange).toHaveBeenCalledWith(false);
  });

  it('displays correct dialog title with icon', () => {
    renderWithProviders(
      <TicketDetailsDialog
        ticket={mockTicket}
        open={true}
        onOpenChange={mockOnOpenChange}
        onDownload={mockOnDownload}
        formatCurrency={mockFormatCurrency}
        formatDate={mockFormatDate}
      />
    );

    const title = screen.getByText('ticket.details.title');
    expect(title).toBeInTheDocument();

    // Check for QR code icon
    const qrIcon = title.closest('div')?.querySelector('svg');
    expect(qrIcon).toBeInTheDocument();
  });

  it('handles ticket with different number of numbers', () => {
    const ticketWithDifferentNumbers = {
      ...mockTicket,
      numbers: [1, 2, 3],
    };

    renderWithProviders(
      <TicketDetailsDialog
        ticket={ticketWithDifferentNumbers}
        open={true}
        onOpenChange={mockOnOpenChange}
        onDownload={mockOnDownload}
        formatCurrency={mockFormatCurrency}
        formatDate={mockFormatDate}
      />
    );

    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.queryByText('5')).not.toBeInTheDocument();
  });
});
