import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LikeButton } from '../LikeButton';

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
jest.mock('@/features/social/api', () => ({
  useLikePost: jest.fn(),
  useUnlikePost: jest.fn(),
  useLikeStatus: jest.fn(),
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

    const {
      useLikePost,
      useUnlikePost,
      useLikeStatus,
    } = require('@/features/social/api');
    useLikePost.mockReturnValue({
      mutate: jest.fn(),
      isLoading: false,
      error: null,
    });
    useUnlikePost.mockReturnValue({
      mutate: jest.fn(),
      isLoading: false,
      error: null,
    });
    useLikeStatus.mockReturnValue({
      data: mockLikeStatus,
      isLoading: false,
      error: null,
    });
  });

  it('renders like button', async () => {
    render(<LikeButton postId='post1' />);

    await waitFor(() => {
      expect(screen.getByText('social.like')).toBeInTheDocument();
    });
  });

  it('shows like button when not liked', async () => {
    render(<LikeButton postId='post1' />);

    await waitFor(() => {
      expect(screen.getByText('social.like')).toBeInTheDocument();
      expect(screen.queryByText('social.unlike')).not.toBeInTheDocument();
    });
  });

  it('shows unlike button when liked', async () => {
    const { useLikeStatus } = require('@/features/social/api');
    useLikeStatus.mockReturnValue({
      data: { ...mockLikeStatus, isLiked: true },
      isLoading: false,
      error: null,
    });

    render(<LikeButton postId='post1' />);

    await waitFor(() => {
      expect(screen.getByText('social.unlike')).toBeInTheDocument();
      expect(screen.queryByText('social.like')).not.toBeInTheDocument();
    });
  });

  it('displays like count', async () => {
    render(<LikeButton postId='post1' showCount={true} />);

    await waitFor(() => {
      expect(screen.getByText('25')).toBeInTheDocument();
    });
  });

  it('handles like action', async () => {
    const user = userEvent.setup();
    const mockLikePost = jest.fn();
    const { useLikePost } = require('@/features/social/api');
    useLikePost.mockReturnValue({
      mutate: mockLikePost,
      isLoading: false,
      error: null,
    });

    render(<LikeButton postId='post1' />);

    await waitFor(() => {
      expect(screen.getByText('social.like')).toBeInTheDocument();
    });

    const likeButton = screen.getByText('social.like');
    await user.click(likeButton);

    expect(mockLikePost).toHaveBeenCalledWith('post1');
  });

  it('handles unlike action', async () => {
    const user = userEvent.setup();
    const mockUnlikePost = jest.fn();
    const { useLikeStatus, useUnlikePost } = require('@/features/social/api');
    useLikeStatus.mockReturnValue({
      data: { ...mockLikeStatus, isLiked: true },
      isLoading: false,
      error: null,
    });
    useUnlikePost.mockReturnValue({
      mutate: mockUnlikePost,
      isLoading: false,
      error: null,
    });

    render(<LikeButton postId='post1' />);

    await waitFor(() => {
      expect(screen.getByText('social.unlike')).toBeInTheDocument();
    });

    const unlikeButton = screen.getByText('social.unlike');
    await user.click(unlikeButton);

    expect(mockUnlikePost).toHaveBeenCalledWith('post1');
  });

  it('shows loading state during like', async () => {
    const { useLikePost } = require('@/features/social/api');
    useLikePost.mockReturnValue({
      mutate: jest.fn(),
      isLoading: true,
      error: null,
    });

    render(<LikeButton postId='post1' />);

    await waitFor(() => {
      expect(screen.getByText('social.liking')).toBeInTheDocument();
    });
  });

  it('shows loading state during unlike', async () => {
    const { useLikeStatus, useUnlikePost } = require('@/features/social/api');
    useLikeStatus.mockReturnValue({
      data: { ...mockLikeStatus, isLiked: true },
      isLoading: false,
      error: null,
    });
    useUnlikePost.mockReturnValue({
      mutate: jest.fn(),
      isLoading: true,
      error: null,
    });

    render(<LikeButton postId='post1' />);

    await waitFor(() => {
      expect(screen.getByText('social.unliking')).toBeInTheDocument();
    });
  });

  it('handles like error', async () => {
    const { useLikePost } = require('@/features/social/api');
    useLikePost.mockReturnValue({
      mutate: jest.fn(),
      isLoading: false,
      error: new Error('Failed to like post'),
    });

    render(<LikeButton postId='post1' />);

    await waitFor(() => {
      expect(screen.getByText('social.likeError')).toBeInTheDocument();
    });
  });

  it('handles unlike error', async () => {
    const { useLikeStatus, useUnlikePost } = require('@/features/social/api');
    useLikeStatus.mockReturnValue({
      data: { ...mockLikeStatus, isLiked: true },
      isLoading: false,
      error: null,
    });
    useUnlikePost.mockReturnValue({
      mutate: jest.fn(),
      isLoading: false,
      error: new Error('Failed to unlike post'),
    });

    render(<LikeButton postId='post1' />);

    await waitFor(() => {
      expect(screen.getByText('social.unlikeError')).toBeInTheDocument();
    });
  });

  it('shows like success message', async () => {
    const user = userEvent.setup();
    const mockLikePost = jest.fn();
    const { useLikePost } = require('@/features/social/api');
    useLikePost.mockReturnValue({
      mutate: mockLikePost,
      isLoading: false,
      error: null,
    });

    render(<LikeButton postId='post1' showSuccessMessage={true} />);

    await waitFor(() => {
      expect(screen.getByText('social.like')).toBeInTheDocument();
    });

    const likeButton = screen.getByText('social.like');
    await user.click(likeButton);

    await waitFor(() => {
      expect(screen.getByText('social.likeSuccess')).toBeInTheDocument();
    });
  });

  it('shows unlike success message', async () => {
    const user = userEvent.setup();
    const mockUnlikePost = jest.fn();
    const { useLikeStatus, useUnlikePost } = require('@/features/social/api');
    useLikeStatus.mockReturnValue({
      data: { ...mockLikeStatus, isLiked: true },
      isLoading: false,
      error: null,
    });
    useUnlikePost.mockReturnValue({
      mutate: mockUnlikePost,
      isLoading: false,
      error: null,
    });

    render(<LikeButton postId='post1' showSuccessMessage={true} />);

    await waitFor(() => {
      expect(screen.getByText('social.unlike')).toBeInTheDocument();
    });

    const unlikeButton = screen.getByText('social.unlike');
    await user.click(unlikeButton);

    await waitFor(() => {
      expect(screen.getByText('social.unlikeSuccess')).toBeInTheDocument();
    });
  });

  it('handles disabled state', async () => {
    render(<LikeButton postId='post1' disabled={true} />);

    await waitFor(() => {
      const button = screen.getByText('social.like');
      expect(button).toBeDisabled();
    });
  });

  it('shows custom button text', async () => {
    render(
      <LikeButton
        postId='post1'
        likeText='Like Post'
        unlikeText='Unlike Post'
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Like Post')).toBeInTheDocument();
    });
  });

  it('handles button size variants', async () => {
    render(<LikeButton postId='post1' size='small' />);

    await waitFor(() => {
      const button = screen.getByText('social.like');
      expect(button).toHaveClass('btn-sm');
    });
  });

  it('handles button style variants', async () => {
    render(<LikeButton postId='post1' variant='outline' />);

    await waitFor(() => {
      const button = screen.getByText('social.like');
      expect(button).toHaveClass('btn-outline');
    });
  });

  it('shows like animation', async () => {
    const user = userEvent.setup();
    render(<LikeButton postId='post1' showAnimation={true} />);

    await waitFor(() => {
      expect(screen.getByText('social.like')).toBeInTheDocument();
    });

    const likeButton = screen.getByText('social.like');
    await user.click(likeButton);

    await waitFor(() => {
      expect(screen.getByText('social.likeAnimation')).toBeInTheDocument();
    });
  });

  it('handles double click to like', async () => {
    const user = userEvent.setup();
    const mockLikePost = jest.fn();
    const { useLikePost } = require('@/features/social/api');
    useLikePost.mockReturnValue({
      mutate: mockLikePost,
      isLoading: false,
      error: null,
    });

    render(<LikeButton postId='post1' doubleClickToLike={true} />);

    await waitFor(() => {
      expect(screen.getByText('social.like')).toBeInTheDocument();
    });

    const likeButton = screen.getByText('social.like');
    await user.dblClick(likeButton);

    expect(mockLikePost).toHaveBeenCalledWith('post1');
  });

  it('shows like tooltip', async () => {
    render(<LikeButton postId='post1' showTooltip={true} />);

    await waitFor(() => {
      expect(screen.getByText('social.likeTooltip')).toBeInTheDocument();
    });
  });

  it('handles like confirmation', async () => {
    const user = userEvent.setup();
    render(<LikeButton postId='post1' requireConfirmation={true} />);

    await waitFor(() => {
      expect(screen.getByText('social.like')).toBeInTheDocument();
    });

    const likeButton = screen.getByText('social.like');
    await user.click(likeButton);

    await waitFor(() => {
      expect(screen.getByText('social.confirmLike')).toBeInTheDocument();
    });
  });

  it('shows like count with formatting', async () => {
    const { useLikeStatus } = require('@/features/social/api');
    useLikeStatus.mockReturnValue({
      data: { ...mockLikeStatus, likesCount: 1250 },
      isLoading: false,
      error: null,
    });

    render(<LikeButton postId='post1' showCount={true} />);

    await waitFor(() => {
      expect(screen.getByText('1.2K')).toBeInTheDocument();
    });
  });

  it('handles like count update', async () => {
    const user = userEvent.setup();
    const mockLikePost = jest.fn();
    const { useLikePost } = require('@/features/social/api');
    useLikePost.mockReturnValue({
      mutate: mockLikePost,
      isLoading: false,
      error: null,
    });

    render(<LikeButton postId='post1' showCount={true} />);

    await waitFor(() => {
      expect(screen.getByText('25')).toBeInTheDocument();
    });

    const likeButton = screen.getByText('social.like');
    await user.click(likeButton);

    await waitFor(() => {
      expect(screen.getByText('26')).toBeInTheDocument();
    });
  });
});
