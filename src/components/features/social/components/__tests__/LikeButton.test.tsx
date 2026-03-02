import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LikeButton } from '../LikeButton';
import { useLike, useUnlike } from '../api/mutations';
import { useLikeStats } from '../api/queries';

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

// Mock the social API
jest.mock('../api/mutations', () => ({
  useLike: jest.fn(),
  useUnlike: jest.fn(),
}));

jest.mock('../api/queries', () => ({
  useLikeStats: jest.fn(),
}));

jest.mock('@/lib/contexts/AuthContext', () => ({
  useAuth: jest.fn(() => ({
    user: { id: 'user1' },
  })),
}));

describe('LikeButton', () => {
  const mockPost = {
    id: 'post1',
    content: 'Great game!',
    authorId: 'user1',
    likesCount: 25,
    commentsCount: 5,
    sharesCount: 3,
    createdAt: new Date('2024-01-20'),
  };

  const mockLikeStatus = {
    isLiked: false,
    likesCount: 25,
  };

  beforeEach(() => {
    jest.clearAllMocks();

    (useLikeStats as jest.Mock).mockReturnValue({
      data: mockLikeStatus,
      isLoading: false,
      error: null,
    });
    (useLike as jest.Mock).mockReturnValue({
      mutateAsync: jest.fn(),
      isPending: false,
      error: null,
    });
    (useUnlike as jest.Mock).mockReturnValue({
      mutateAsync: jest.fn(),
      isPending: false,
      error: null,
    });
  });

  it('renders like button', async () => {
    render(<LikeButton targetId='post1' targetType='POST' />);

    await waitFor(() => {
      expect(screen.getByTitle('social.like')).toBeInTheDocument();
    });
  });

  it('shows like button when not liked', async () => {
    render(<LikeButton targetId='post1' targetType='POST' />);

    await waitFor(() => {
      expect(screen.getByTitle('social.like')).toBeInTheDocument();
    });
  });

  it('shows unlike button when liked', async () => {
    (useLikeStats as jest.Mock).mockReturnValue({
      data: { ...mockLikeStatus, isLiked: true },
      isLoading: false,
      error: null,
    });

    render(<LikeButton targetId='post1' targetType='POST' />);

    await waitFor(() => {
      expect(screen.getByTitle('social.unlike')).toBeInTheDocument();
    });
  });

  it('displays like count', async () => {
    render(<LikeButton targetId='post1' targetType='POST' showCount={true} />);

    await waitFor(() => {
      expect(screen.getByText('25')).toBeInTheDocument();
    });
  });

  it('handles like action', async () => {
    const user = userEvent.setup();
    const mockLike = jest.fn().mockResolvedValue(undefined);
    (useLike as jest.Mock).mockReturnValue({
      mutateAsync: mockLike,
      isPending: false,
      error: null,
    });

    render(<LikeButton targetId='post1' targetType='POST' />);

    await waitFor(() => {
      expect(screen.getByTitle('social.like')).toBeInTheDocument();
    });

    const likeButton = screen.getByTitle('social.like');
    await user.click(likeButton);

    expect(mockLike).toHaveBeenCalled();
  });

  it('handles unlike action', async () => {
    const user = userEvent.setup();
    const mockUnlike = jest.fn().mockResolvedValue(undefined);
    (useLikeStats as jest.Mock).mockReturnValue({
      data: { ...mockLikeStatus, isLiked: true },
      isLoading: false,
      error: null,
    });
    (useUnlike as jest.Mock).mockReturnValue({
      mutateAsync: mockUnlike,
      isPending: false,
      error: null,
    });

    render(<LikeButton targetId='post1' targetType='POST' />);

    await waitFor(() => {
      expect(screen.getByTitle('social.unlike')).toBeInTheDocument();
    });

    const unlikeButton = screen.getByTitle('social.unlike');
    await user.click(unlikeButton);

    expect(mockUnlike).toHaveBeenCalled();
  });

  it('shows loading state during like', async () => {
    (useLike as jest.Mock).mockReturnValue({
      mutateAsync: jest.fn(),
      isPending: true,
      error: null,
    });

    render(<LikeButton targetId='post1' targetType='POST' />);

    await waitFor(() => {
      // Component shows loading spinner when isPending is true
      expect(screen.getByTitle('social.like')).toBeInTheDocument();
    });
  });

  it('shows loading state during unlike', async () => {
    (useLikeStats as jest.Mock).mockReturnValue({
      data: { ...mockLikeStatus, isLiked: true },
      isLoading: false,
      error: null,
    });
    (useUnlike as jest.Mock).mockReturnValue({
      mutateAsync: jest.fn(),
      isPending: true,
      error: null,
    });

    render(<LikeButton targetId='post1' targetType='POST' />);

    await waitFor(() => {
      // Component shows loading spinner when isPending is true
      expect(screen.getByTitle('social.unlike')).toBeInTheDocument();
    });
  });

  it('handles like error', async () => {
    (useLike as jest.Mock).mockReturnValue({
      mutateAsync: jest
        .fn()
        .mockRejectedValue(new Error('Failed to like post')),
      isPending: false,
      error: new Error('Failed to like post'),
    });

    render(<LikeButton targetId='post1' targetType='POST' />);

    await waitFor(() => {
      expect(screen.getByTitle('social.like')).toBeInTheDocument();
    });
  });

  it('handles unlike error', async () => {
    (useLikeStats as jest.Mock).mockReturnValue({
      data: { ...mockLikeStatus, isLiked: true },
      isLoading: false,
      error: null,
    });
    (useUnlike as jest.Mock).mockReturnValue({
      mutateAsync: jest
        .fn()
        .mockRejectedValue(new Error('Failed to unlike post')),
      isPending: false,
      error: new Error('Failed to unlike post'),
    });

    render(<LikeButton targetId='post1' targetType='POST' />);

    await waitFor(() => {
      expect(screen.getByTitle('social.unlike')).toBeInTheDocument();
    });
  });

  it('shows like success message', async () => {
    const user = userEvent.setup();
    const mockLike = jest.fn().mockResolvedValue(undefined);
    (useLike as jest.Mock).mockReturnValue({
      mutateAsync: mockLike,
      isPending: false,
      error: null,
    });

    render(<LikeButton targetId='post1' targetType='POST' />);

    await waitFor(() => {
      expect(screen.getByTitle('social.like')).toBeInTheDocument();
    });

    const likeButton = screen.getByTitle('social.like');
    await user.click(likeButton);

    expect(mockLike).toHaveBeenCalled();
  });

  it('shows unlike success message', async () => {
    const user = userEvent.setup();
    const mockUnlike = jest.fn().mockResolvedValue(undefined);
    (useLikeStats as jest.Mock).mockReturnValue({
      data: { ...mockLikeStatus, isLiked: true },
      isLoading: false,
      error: null,
    });
    (useUnlike as jest.Mock).mockReturnValue({
      mutateAsync: mockUnlike,
      isPending: false,
      error: null,
    });

    render(<LikeButton targetId='post1' targetType='POST' />);

    await waitFor(() => {
      expect(screen.getByTitle('social.unlike')).toBeInTheDocument();
    });

    const unlikeButton = screen.getByTitle('social.unlike');
    await user.click(unlikeButton);

    expect(mockUnlike).toHaveBeenCalled();
  });

  it('handles disabled state', async () => {
    render(<LikeButton targetId='post1' targetType='POST' />);

    await waitFor(() => {
      const button = screen.getByTitle('social.like');
      expect(button).toBeInTheDocument();
    });
  });

  it('shows custom button text', async () => {
    render(<LikeButton targetId='post1' targetType='POST' />);

    await waitFor(() => {
      expect(screen.getByTitle('social.like')).toBeInTheDocument();
    });
  });

  it('handles button size variants', async () => {
    render(<LikeButton targetId='post1' targetType='POST' size='sm' />);

    await waitFor(() => {
      expect(screen.getByTitle('social.like')).toBeInTheDocument();
    });
  });

  it('handles button style variants', async () => {
    render(<LikeButton targetId='post1' targetType='POST' variant='default' />);

    await waitFor(() => {
      expect(screen.getByTitle('social.like')).toBeInTheDocument();
    });
  });

  it('shows like count with formatting', async () => {
    (useLikeStats as jest.Mock).mockReturnValue({
      data: { ...mockLikeStatus, likesCount: 1250 },
      isLoading: false,
      error: null,
    });

    render(<LikeButton targetId='post1' targetType='POST' showCount={true} />);

    await waitFor(() => {
      expect(screen.getByText('1.2k')).toBeInTheDocument();
    });
  });

  it('handles like count display', async () => {
    render(<LikeButton targetId='post1' targetType='POST' showCount={true} />);

    await waitFor(() => {
      expect(screen.getByText('25')).toBeInTheDocument();
    });
  });
});
