import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QRDemo } from '../qr-demo';

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
  }),
}));

// Mock the QR components
jest.mock('../qr-generator', () => ({
  QRGenerator: ({ onGenerate }: unknown) => (
    <div data-testid='qr-generator'>
      <button onClick={() => onGenerate('test-qr-data')}>Generate QR</button>
    </div>
  ),
}));

jest.mock('../qr-scanner', () => ({
  QRScanner: ({ onScan }: unknown) => (
    <div data-testid='qr-scanner'>
      <button onClick={() => onScan('test-scan-result')}>Scan QR</button>
    </div>
  ),
}));

// Mock ticket utils
jest.mock('@/lib/utils/ticket-utils', () => ({
  generateAllTicketNumbers: jest.fn(() => ({
    ticketNumber: 'TKT-123456',
    gameId: 'game-123',
    vendorId: 'vendor-123',
  })),
}));

describe('QRDemo', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders QR demo component', () => {
    render(<QRDemo />);

    expect(screen.getByText('qr.qrCodeDemo')).toBeInTheDocument();
  });

  it('renders mode selection buttons', () => {
    render(<QRDemo />);

    expect(screen.getByText('Generate QR Code')).toBeInTheDocument();
    expect(screen.getByText('Scan QR Code')).toBeInTheDocument();
  });

  it('switches to generator mode when generate button is clicked', async () => {
    const user = userEvent.setup();
    render(<QRDemo />);

    const generateButton = screen.getByText('Generate QR Code');
    await user.click(generateButton);

    expect(screen.getByTestId('qr-generator')).toBeInTheDocument();
    expect(screen.queryByTestId('qr-scanner')).not.toBeInTheDocument();
  });

  it('switches to scanner mode when scan button is clicked', async () => {
    const user = userEvent.setup();
    render(<QRDemo />);

    const scanButton = screen.getByText('Scan QR Code');
    await user.click(scanButton);

    expect(screen.getByTestId('qr-scanner')).toBeInTheDocument();
    expect(screen.queryByTestId('qr-generator')).not.toBeInTheDocument();
  });

  it('shows no component initially', () => {
    render(<QRDemo />);

    expect(screen.queryByTestId('qr-generator')).not.toBeInTheDocument();
    expect(screen.queryByTestId('qr-scanner')).not.toBeInTheDocument();
  });

  it('handles QR generation', async () => {
    const user = userEvent.setup();
    render(<QRDemo />);

    // Switch to generator mode
    const generateButton = screen.getByText('Generate QR Code');
    await user.click(generateButton);

    // Click generate button in QRGenerator
    const generateQRButton = screen.getByText('Generate QR');
    await user.click(generateQRButton);

    // Should show scan result
    expect(screen.getByText('QR Code Generated:')).toBeInTheDocument();
    expect(screen.getByText('test-qr-data')).toBeInTheDocument();
  });

  it('handles QR scanning', async () => {
    const user = userEvent.setup();
    render(<QRDemo />);

    // Switch to scanner mode
    const scanButton = screen.getByText('Scan QR Code');
    await user.click(scanButton);

    // Click scan button in QRScanner
    const scanQRButton = screen.getByText('Scan QR');
    await user.click(scanQRButton);

    // Should show scan result
    expect(screen.getByText('QR Scan Result:')).toBeInTheDocument();
    expect(screen.getByText('test-scan-result')).toBeInTheDocument();
  });

  it('switches between modes correctly', async () => {
    const user = userEvent.setup();
    render(<QRDemo />);

    // Start with generator mode
    const generateButton = screen.getByText('Generate QR Code');
    await user.click(generateButton);
    expect(screen.getByTestId('qr-generator')).toBeInTheDocument();

    // Switch to scanner mode
    const scanButton = screen.getByText('Scan QR Code');
    await user.click(scanButton);
    expect(screen.getByTestId('qr-scanner')).toBeInTheDocument();
    expect(screen.queryByTestId('qr-generator')).not.toBeInTheDocument();

    // Switch back to generator mode
    await user.click(generateButton);
    expect(screen.getByTestId('qr-generator')).toBeInTheDocument();
    expect(screen.queryByTestId('qr-scanner')).not.toBeInTheDocument();
  });

  it('renders with correct button variants', async () => {
    const user = userEvent.setup();
    render(<QRDemo />);

    const generateButton = screen.getByText('Generate QR Code');
    const scanButton = screen.getByText('Scan QR Code');

    // Initially both should be outline variant
    expect(generateButton).toHaveClass('outline');
    expect(scanButton).toHaveClass('outline');

    // Click generate button
    await user.click(generateButton);
    expect(generateButton).toHaveClass('default');
    expect(scanButton).toHaveClass('outline');

    // Click scan button
    await user.click(scanButton);
    expect(generateButton).toHaveClass('outline');
    expect(scanButton).toHaveClass('default');
  });

  it('renders mock ticket data correctly', () => {
    render(<QRDemo />);

    // The component should render without errors
    expect(screen.getByText('qr.qrCodeDemo')).toBeInTheDocument();
  });

  it('handles multiple scan results', async () => {
    const user = userEvent.setup();
    render(<QRDemo />);

    // Switch to scanner mode
    const scanButton = screen.getByText('Scan QR Code');
    await user.click(scanButton);

    // Click scan button multiple times
    const scanQRButton = screen.getByText('Scan QR');
    await user.click(scanQRButton);
    await user.click(scanQRButton);

    // Should show the latest scan result
    expect(screen.getByText('QR Scan Result:')).toBeInTheDocument();
    expect(screen.getByText('test-scan-result')).toBeInTheDocument();
  });

  it('handles multiple generation results', async () => {
    const user = userEvent.setup();
    render(<QRDemo />);

    // Switch to generator mode
    const generateButton = screen.getByText('Generate QR Code');
    await user.click(generateButton);

    // Click generate button multiple times
    const generateQRButton = screen.getByText('Generate QR');
    await user.click(generateQRButton);
    await user.click(generateQRButton);

    // Should show the latest generation result
    expect(screen.getByText('QR Code Generated:')).toBeInTheDocument();
    expect(screen.getByText('test-qr-data')).toBeInTheDocument();
  });

  it('renders with correct grid layout', () => {
    const { container } = render(<QRDemo />);

    const gridContainer = container.querySelector('.grid');
    expect(gridContainer).toHaveClass('grid-cols-1', 'md:grid-cols-2');
  });

  it('renders with correct spacing', () => {
    const { container } = render(<QRDemo />);

    const mainContainer = container.querySelector('.space-y-6');
    expect(mainContainer).toBeInTheDocument();
  });

  it('handles console logging of scan results', async () => {
    const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
    const user = userEvent.setup();
    render(<QRDemo />);

    // Switch to scanner mode
    const scanButton = screen.getByText('Scan QR Code');
    await user.click(scanButton);

    // Click scan button
    const scanQRButton = screen.getByText('Scan QR');
    await user.click(scanQRButton);

    expect(consoleSpy).toHaveBeenCalledWith(
      'QR Scan Result:',
      'test-scan-result'
    );

    consoleSpy.mockRestore();
  });
});
