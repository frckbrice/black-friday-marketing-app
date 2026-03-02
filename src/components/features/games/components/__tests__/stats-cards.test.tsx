import { render, screen } from '@testing-library/react';
import { DollarSign, Trophy, Users } from 'lucide-react';
import StatsCard from '../stats-cards';

describe('StatsCard', () => {
  const defaultProps = {
    icon: <Users className='w-6 h-6' />,
    number: '1,234',
    label: 'Total Users',
    trend: '+12.5%',
    trendValue: 12.5,
  };

  it('renders stats card with correct content', () => {
    render(<StatsCard {...defaultProps} />);

    expect(screen.getByText('1,234')).toBeInTheDocument();
    expect(screen.getByText('Total Users')).toBeInTheDocument();
    expect(screen.getByText('+12.5%')).toBeInTheDocument();
  });

  it('renders icon correctly', () => {
    render(<StatsCard {...defaultProps} />);

    const iconElement = screen.getByRole('img', { hidden: true });
    expect(iconElement).toBeInTheDocument();
  });

  it('shows positive trend with green color', () => {
    render(<StatsCard {...defaultProps} trendValue={12.5} />);

    const trendElement = screen.getByText('+12.5%');
    expect(trendElement).toHaveClass('text-green-500');
  });

  it('shows negative trend with red color', () => {
    render(<StatsCard {...defaultProps} trend='-5.2%' trendValue={-5.2} />);

    const trendElement = screen.getByText('-5.2%');
    expect(trendElement).toHaveClass('text-red-500');
  });

  it('shows neutral trend with gray color', () => {
    render(<StatsCard {...defaultProps} trend='0%' trendValue={0} />);

    const trendElement = screen.getByText('0%');
    expect(trendElement).toHaveClass('text-gray-500');
  });

  it('shows loading state when isLoading is true', () => {
    render(<StatsCard {...defaultProps} isLoading={true} />);

    expect(screen.getByText('Loading...')).toBeInTheDocument();
    expect(screen.queryByText('1,234')).not.toBeInTheDocument();
  });

  it('applies custom className', () => {
    const { container } = render(
      <StatsCard {...defaultProps} className='custom-class' />
    );

    expect(container.firstChild).toHaveClass('custom-class');
  });

  it('renders with different icons', () => {
    const { rerender } = render(
      <StatsCard {...defaultProps} icon={<DollarSign className='w-6 h-6' />} />
    );

    expect(screen.getByText('1,234')).toBeInTheDocument();

    rerender(
      <StatsCard {...defaultProps} icon={<Trophy className='w-6 h-6' />} />
    );

    expect(screen.getByText('1,234')).toBeInTheDocument();
  });

  it('handles large numbers correctly', () => {
    render(
      <StatsCard {...defaultProps} number='1,234,567' label='Large Number' />
    );

    expect(screen.getByText('1,234,567')).toBeInTheDocument();
    expect(screen.getByText('Large Number')).toBeInTheDocument();
  });

  it('handles long labels correctly', () => {
    render(
      <StatsCard
        {...defaultProps}
        label='Very Long Label That Should Wrap Correctly'
      />
    );

    expect(
      screen.getByText('Very Long Label That Should Wrap Correctly')
    ).toBeInTheDocument();
  });

  it('renders trend icon correctly for positive trend', () => {
    render(<StatsCard {...defaultProps} trendValue={12.5} />);

    // Should show trending up icon
    const trendIcon = screen.getByTestId('trending-up-icon');
    expect(trendIcon).toBeInTheDocument();
  });

  it('renders trend icon correctly for negative trend', () => {
    render(<StatsCard {...defaultProps} trend='-5.2%' trendValue={-5.2} />);

    // Should show trending down icon
    const trendIcon = screen.getByTestId('trending-down-icon');
    expect(trendIcon).toBeInTheDocument();
  });

  it('renders trend icon correctly for neutral trend', () => {
    render(<StatsCard {...defaultProps} trend='0%' trendValue={0} />);

    // Should show minus icon
    const trendIcon = screen.getByTestId('minus-icon');
    expect(trendIcon).toBeInTheDocument();
  });

  it('handles missing trendValue gracefully', () => {
    render(<StatsCard {...defaultProps} trendValue={undefined} />);

    expect(screen.getByText('+12.5%')).toBeInTheDocument();
    // Should default to positive trend styling
    const trendElement = screen.getByText('+12.5%');
    expect(trendElement).toHaveClass('text-green-500');
  });

  it('applies correct CSS classes for card styling', () => {
    const { container } = render(<StatsCard {...defaultProps} />);

    const cardElement = container.firstChild as HTMLElement;
    expect(cardElement).toHaveClass(
      'bg-white',
      'dark:bg-gray-800',
      'rounded-lg',
      'shadow-sm'
    );
  });

  it('applies correct CSS classes for icon container', () => {
    const { container } = render(<StatsCard {...defaultProps} />);

    const iconContainer = container.querySelector('.bg-gradient-to-br');
    expect(iconContainer).toHaveClass(
      'from-orange-500',
      'to-red-500',
      'rounded-lg'
    );
  });

  it('handles empty string values', () => {
    render(<StatsCard {...defaultProps} number='' label='' trend='' />);

    expect(screen.getByText('')).toBeInTheDocument();
  });

  it('renders with different trend formats', () => {
    const { rerender } = render(
      <StatsCard {...defaultProps} trend='+100%' trendValue={100} />
    );

    expect(screen.getByText('+100%')).toBeInTheDocument();

    rerender(<StatsCard {...defaultProps} trend='-50%' trendValue={-50} />);

    expect(screen.getByText('-50%')).toBeInTheDocument();

    rerender(<StatsCard {...defaultProps} trend='No change' trendValue={0} />);

    expect(screen.getByText('No change')).toBeInTheDocument();
  });
});
