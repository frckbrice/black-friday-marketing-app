import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as mutations from '../../api/mutations';
import { ReviewCard } from '../ReviewCard';

// Mock useAuth
jest.mock('@/lib/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 'test-user-1',
      email: 'test@example.com',
      displayName: 'Test User',
    },
    loading: false,
  }),
}));

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { hours?: number; days?: number }) => {
      if (options) {
        return key
          .replace('{hours}', String(options.hours || ''))
          .replace('{days}', String(options.days || ''));
      }
      return key;
    },
  }),
}));

// Mock sonner toast
jest.mock('sonner', () => ({
  toast: {
    error: jest.fn(),
  },
}));

// Mock useVoteReview mutation
jest.mock('../../api/mutations', () => ({
  useVoteReview: jest.fn(() => ({
    mutateAsync: jest.fn(),
    isPending: false,
  })),
}));

const mockReview = {
  id: 'review-1',
  userId: 'user-1',
  userName: 'John Doe',
  userAvatar: 'https://example.com/avatar.jpg',
  targetId: 'product-1',
  targetType: 'PRODUCT' as const,
  rating: 5,
  title: 'Great product!',
  content:
    'This is a really great product. I love it so much and would definitely recommend it to others.',
  images: ['https://example.com/image1.jpg', 'https://example.com/image2.jpg'],
  helpful: 10,
  notHelpful: 2,
  userVote: null,
  isVerifiedPurchase: true,
  status: 'PUBLISHED' as const,
  createdAt: Date.now() - 1000 * 60 * 60 * 24, // 1 day ago
  response: {
    content: 'Thank you for your feedback!',
    responderId: 'vendor-1',
    responderName: 'Vendor Name',
    respondedAt: Date.now() - 1000 * 60 * 60 * 12, // 12 hours ago
  },
};

describe('ReviewCard', () => {
  const createTestQueryClient = () =>
    new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

  const renderComponent = (props = {}) => {
    const queryClient = createTestQueryClient();
    const defaultProps = {
      review: mockReview,
      ...props,
    };

    return render(
      <QueryClientProvider client={queryClient}>
        <ReviewCard {...defaultProps} />
      </QueryClientProvider>
    );
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders review information correctly', () => {
    renderComponent();

    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('Great product!')).toBeInTheDocument();
    expect(
      screen.getByText(/This is a really great product/)
    ).toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument(); // helpful count
    expect(screen.getByText('2')).toBeInTheDocument(); // not helpful count
  });

  it('shows verified purchase badge', () => {
    renderComponent();

    expect(screen.getByText('social.verified')).toBeInTheDocument();
  });

  it('shows review images', () => {
    renderComponent();

    expect(screen.getByAltText('Review image 1')).toBeInTheDocument();
    expect(screen.getByAltText('Review image 2')).toBeInTheDocument();
  });

  it('shows vendor response', () => {
    renderComponent();

    expect(screen.getByText('social.vendorResponse')).toBeInTheDocument();
    expect(
      screen.getByText('Thank you for your feedback!')
    ).toBeInTheDocument();
  });

  it('handles helpful vote', async () => {
    const user = userEvent.setup();
    const mockMutateAsync = jest.fn();

    (mutations.useVoteReview as jest.Mock).mockReturnValue({
      mutateAsync: mockMutateAsync,
      isPending: false,
    });

    renderComponent();

    const helpfulButton = screen.getAllByRole('button')[1]; // Second button is helpful
    await user.click(helpfulButton);

    expect(mockMutateAsync).toHaveBeenCalledWith({
      userId: 'test-user-1',
      request: { reviewId: 'review-1', vote: 'HELPFUL' },
    });
  });

  it('handles not helpful vote', async () => {
    const user = userEvent.setup();
    const mockMutateAsync = jest.fn();

    (mutations.useVoteReview as jest.Mock).mockReturnValue({
      mutateAsync: mockMutateAsync,
      isPending: false,
    });

    renderComponent();

    const notHelpfulButton = screen.getAllByRole('button')[2]; // Third button is not helpful
    await user.click(notHelpfulButton);

    expect(mockMutateAsync).toHaveBeenCalledWith({
      userId: 'test-user-1',
      request: { reviewId: 'review-1', vote: 'NOT_HELPFUL' },
    });
  });

  it('handles reply action', async () => {
    const user = userEvent.setup();
    const mockOnReply = jest.fn();

    renderComponent({
      onReply: mockOnReply,
    });

    const replyButton = screen.getAllByRole('button')[3]; // Fourth button is reply
    await user.click(replyButton);

    expect(mockOnReply).toHaveBeenCalledWith('review-1');
  });

  it('handles report action', async () => {
    const user = userEvent.setup();
    const mockOnReport = jest.fn();

    renderComponent({
      onReport: mockOnReport,
    });

    const menuButton = screen.getAllByRole('button')[0]; // First button is menu
    await user.click(menuButton);

    const reportButton = screen.getByText('social.report');
    await user.click(reportButton);

    expect(mockOnReport).toHaveBeenCalledWith('review-1');
  });

  it('applies custom className', () => {
    renderComponent({
      className: 'custom-review-class',
    });

    // Check that the custom class is applied somewhere in the component
    expect(document.querySelector('.custom-review-class')).toBeInTheDocument();
  });

  it('handles review without images', () => {
    const reviewWithoutImages = {
      ...mockReview,
      images: [],
    };

    renderComponent({
      review: reviewWithoutImages,
    });

    expect(screen.queryByAltText('Review image 1')).not.toBeInTheDocument();
  });

  it('handles review without vendor response', () => {
    const reviewWithoutResponse = {
      ...mockReview,
      response: null,
    };

    renderComponent({
      review: reviewWithoutResponse,
    });

    expect(screen.queryByText('social.vendorResponse')).not.toBeInTheDocument();
  });
});
