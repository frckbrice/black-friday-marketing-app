import { TestWrapper, mockUser } from '@/test-utils/test-providers';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FollowButton } from '../FollowButton';

// Mock the social API
jest.mock('@/features/social/api', () => ({
  useFollow: jest.fn(),
  useUnfollow: jest.fn(),
  useFollowStats: jest.fn(),
  useFollowStatus: jest.fn(),
  useFollowUser: jest.fn(),
  useUnfollowUser: jest.fn(),
}));

describe('FollowButton', () => {
  const mockFollowStats = {
    isFollowing: false,
    followersCount: 150,
    followingCount: 75,
  };

  const mockFollowStatus = {
    isFollowing: false,
    isFollowedBy: false,
    isBlocked: false,
    isMuted: false,
    followersCount: 150,
    followingCount: 75,
  };

  beforeEach(() => {
    jest.clearAllMocks();

    const {
      useFollow,
      useUnfollow,
      useFollowStats,
      useFollowStatus,
      useFollowUser,
      useUnfollowUser,
    } = require('@/features/social/api');

    useFollow.mockReturnValue({
      mutateAsync: jest.fn(),
      isPending: false,
      error: null,
    });
    useUnfollow.mockReturnValue({
      mutateAsync: jest.fn(),
      isPending: false,
      error: null,
    });
    useFollowStats.mockReturnValue({
      data: mockFollowStats,
      isLoading: false,
      error: null,
    });
    useFollowStatus.mockReturnValue({
      data: mockFollowStatus,
      isLoading: false,
      error: null,
    });
    useFollowUser.mockReturnValue({
      mutate: jest.fn(),
      isLoading: false,
      error: null,
    });
    useUnfollowUser.mockReturnValue({
      mutate: jest.fn(),
      isLoading: false,
      error: null,
    });
  });

  it('renders follow button', async () => {
    render(<FollowButton targetId='user1' targetType='USER' />, {
      wrapper: ({ children }) => (
        <TestWrapper authContext={{ user: mockUser }}>{children}</TestWrapper>
      ),
    });

    await waitFor(() => {
      expect(screen.getByText('social.followUser')).toBeInTheDocument();
    });
  });

  it('shows follow button when not following', async () => {
    render(<FollowButton targetId='user1' targetType='USER' />, {
      wrapper: ({ children }) => (
        <TestWrapper authContext={{ user: mockUser }}>{children}</TestWrapper>
      ),
    });

    await waitFor(() => {
      expect(screen.getByText('social.follow')).toBeInTheDocument();
      expect(screen.queryByText('social.unfollow')).not.toBeInTheDocument();
    });
  });

  it('shows unfollow button when following', async () => {
    const { useFollowStatus } = require('@/features/social/api');
    useFollowStatus.mockReturnValue({
      data: { ...mockFollowStatus, isFollowing: true },
      isLoading: false,
      error: null,
    });

    render(<FollowButton targetId='user1' targetType='USER' />, {
      wrapper: ({ children }) => (
        <TestWrapper authContext={{ user: mockUser }}>{children}</TestWrapper>
      ),
    });

    await waitFor(() => {
      expect(screen.getByText('social.unfollow')).toBeInTheDocument();
      expect(screen.queryByText('social.follow')).not.toBeInTheDocument();
    });
  });

  it('handles follow action', async () => {
    const user = userEvent.setup();
    const mockFollowUser = jest.fn();
    const { useFollowUser } = require('@/features/social/api');
    useFollowUser.mockReturnValue({
      mutate: mockFollowUser,
      isLoading: false,
      error: null,
    });

    render(<FollowButton targetId='user1' targetType='USER' />, {
      wrapper: ({ children }) => (
        <TestWrapper authContext={{ user: mockUser }}>{children}</TestWrapper>
      ),
    });

    await waitFor(() => {
      expect(screen.getByText('social.follow')).toBeInTheDocument();
    });

    const followButton = screen.getByText('social.follow');
    await user.click(followButton);

    expect(mockFollowUser).toHaveBeenCalledWith('user1');
  });

  it('handles unfollow action', async () => {
    const user = userEvent.setup();
    const mockUnfollowUser = jest.fn();
    const {
      useFollowStatus,
      useUnfollowUser,
    } = require('@/features/social/api');
    useFollowStatus.mockReturnValue({
      data: { ...mockFollowStatus, isFollowing: true },
      isLoading: false,
      error: null,
    });
    useUnfollowUser.mockReturnValue({
      mutate: mockUnfollowUser,
      isLoading: false,
      error: null,
    });

    render(<FollowButton targetId='user1' targetType='USER' />, {
      wrapper: ({ children }) => (
        <TestWrapper authContext={{ user: mockUser }}>{children}</TestWrapper>
      ),
    });

    await waitFor(() => {
      expect(screen.getByText('social.unfollow')).toBeInTheDocument();
    });

    const unfollowButton = screen.getByText('social.unfollow');
    await user.click(unfollowButton);

    expect(mockUnfollowUser).toHaveBeenCalledWith('user1');
  });

  it('shows loading state during follow', async () => {
    const { useFollowUser } = require('@/features/social/api');
    useFollowUser.mockReturnValue({
      mutate: jest.fn(),
      isLoading: true,
      error: null,
    });

    render(<FollowButton targetId='user1' targetType='USER' />, {
      wrapper: ({ children }) => (
        <TestWrapper authContext={{ user: mockUser }}>{children}</TestWrapper>
      ),
    });

    await waitFor(() => {
      expect(screen.getByText('social.following')).toBeInTheDocument();
    });
  });

  it('shows loading state during unfollow', async () => {
    const {
      useFollowStatus,
      useUnfollowUser,
    } = require('@/features/social/api');
    useFollowStatus.mockReturnValue({
      data: { ...mockFollowStatus, isFollowing: true },
      isLoading: false,
      error: null,
    });
    useUnfollowUser.mockReturnValue({
      mutate: jest.fn(),
      isLoading: true,
      error: null,
    });

    render(<FollowButton targetId='user1' targetType='USER' />, {
      wrapper: ({ children }) => (
        <TestWrapper authContext={{ user: mockUser }}>{children}</TestWrapper>
      ),
    });

    await waitFor(() => {
      expect(screen.getByText('social.unfollowing')).toBeInTheDocument();
    });
  });

  it('handles follow error', async () => {
    const { useFollowUser } = require('@/features/social/api');
    useFollowUser.mockReturnValue({
      mutate: jest.fn(),
      isLoading: false,
      error: new Error('Failed to follow user'),
    });

    render(<FollowButton targetId='user1' targetType='USER' />, {
      wrapper: ({ children }) => (
        <TestWrapper authContext={{ user: mockUser }}>{children}</TestWrapper>
      ),
    });

    await waitFor(() => {
      expect(screen.getByText('social.followError')).toBeInTheDocument();
    });
  });

  it('handles unfollow error', async () => {
    const {
      useFollowStatus,
      useUnfollowUser,
    } = require('@/features/social/api');
    useFollowStatus.mockReturnValue({
      data: { ...mockFollowStatus, isFollowing: true },
      isLoading: false,
      error: null,
    });
    useUnfollowUser.mockReturnValue({
      mutate: jest.fn(),
      isLoading: false,
      error: new Error('Failed to unfollow user'),
    });

    render(<FollowButton targetId='user1' targetType='USER' />, {
      wrapper: ({ children }) => (
        <TestWrapper authContext={{ user: mockUser }}>{children}</TestWrapper>
      ),
    });

    await waitFor(() => {
      expect(screen.getByText('social.unfollowError')).toBeInTheDocument();
    });
  });

  it('shows mutual follow indicator', async () => {
    const { useFollowStatus } = require('@/features/social/api');
    useFollowStatus.mockReturnValue({
      data: { ...mockFollowStatus, isFollowedBy: true },
      isLoading: false,
      error: null,
    });

    render(<FollowButton targetId='user1' targetType='USER' />, {
      wrapper: ({ children }) => (
        <TestWrapper authContext={{ user: mockUser }}>{children}</TestWrapper>
      ),
    });

    await waitFor(() => {
      expect(screen.getByText('social.mutualFollow')).toBeInTheDocument();
    });
  });

  it('shows blocked user indicator', async () => {
    const { useFollowStatus } = require('@/features/social/api');
    useFollowStatus.mockReturnValue({
      data: { ...mockFollowStatus, isBlocked: true },
      isLoading: false,
      error: null,
    });

    render(<FollowButton targetId='user1' targetType='USER' />, {
      wrapper: ({ children }) => (
        <TestWrapper authContext={{ user: mockUser }}>{children}</TestWrapper>
      ),
    });

    await waitFor(() => {
      expect(screen.getByText('social.blocked')).toBeInTheDocument();
    });
  });

  it('shows muted user indicator', async () => {
    const { useFollowStatus } = require('@/features/social/api');
    useFollowStatus.mockReturnValue({
      data: { ...mockFollowStatus, isMuted: true },
      isLoading: false,
      error: null,
    });

    render(<FollowButton targetId='user1' targetType='USER' />, {
      wrapper: ({ children }) => (
        <TestWrapper authContext={{ user: mockUser }}>{children}</TestWrapper>
      ),
    });

    await waitFor(() => {
      expect(screen.getByText('social.muted')).toBeInTheDocument();
    });
  });

  it('displays follower count', async () => {
    render(
      <FollowButton targetId='user1' targetType='USER' showCount={true} />,
      {
        wrapper: ({ children }) => (
          <TestWrapper authContext={{ user: mockUser }}>{children}</TestWrapper>
        ),
      }
    );

    await waitFor(() => {
      expect(screen.getByText('150')).toBeInTheDocument();
      expect(screen.getByText('social.followers')).toBeInTheDocument();
    });
  });

  it('displays following count', async () => {
    render(
      <FollowButton targetId='user1' targetType='USER' showCount={true} />,
      {
        wrapper: ({ children }) => (
          <TestWrapper authContext={{ user: mockUser }}>{children}</TestWrapper>
        ),
      }
    );

    await waitFor(() => {
      expect(screen.getByText('75')).toBeInTheDocument();
      expect(screen.getByText('social.following')).toBeInTheDocument();
    });
  });

  it('handles follow confirmation', async () => {
    const user = userEvent.setup();
    render(<FollowButton targetId='user1' targetType='USER' />, {
      wrapper: ({ children }) => (
        <TestWrapper authContext={{ user: mockUser }}>{children}</TestWrapper>
      ),
    });

    await waitFor(() => {
      expect(screen.getByText('social.follow')).toBeInTheDocument();
    });

    const followButton = screen.getByText('social.follow');
    await user.click(followButton);

    await waitFor(() => {
      expect(screen.getByText('social.confirmFollow')).toBeInTheDocument();
    });
  });

  it('handles unfollow confirmation', async () => {
    const user = userEvent.setup();
    const { useFollowStatus } = require('@/features/social/api');
    useFollowStatus.mockReturnValue({
      data: { ...mockFollowStatus, isFollowing: true },
      isLoading: false,
      error: null,
    });

    render(<FollowButton targetId='user1' targetType='USER' />, {
      wrapper: ({ children }) => (
        <TestWrapper authContext={{ user: mockUser }}>{children}</TestWrapper>
      ),
    });

    await waitFor(() => {
      expect(screen.getByText('social.unfollow')).toBeInTheDocument();
    });

    const unfollowButton = screen.getByText('social.unfollow');
    await user.click(unfollowButton);

    await waitFor(() => {
      expect(screen.getByText('social.confirmUnfollow')).toBeInTheDocument();
    });
  });

  it('shows follow success message', async () => {
    const user = userEvent.setup();
    const mockFollowUser = jest.fn();
    const { useFollowUser } = require('@/features/social/api');
    useFollowUser.mockReturnValue({
      mutate: mockFollowUser,
      isLoading: false,
      error: null,
    });

    render(<FollowButton targetId='user1' targetType='USER' />, {
      wrapper: ({ children }) => (
        <TestWrapper authContext={{ user: mockUser }}>{children}</TestWrapper>
      ),
    });

    await waitFor(() => {
      expect(screen.getByText('social.follow')).toBeInTheDocument();
    });

    const followButton = screen.getByText('social.follow');
    await user.click(followButton);

    await waitFor(() => {
      expect(screen.getByText('social.followSuccess')).toBeInTheDocument();
    });
  });

  it('shows unfollow success message', async () => {
    const user = userEvent.setup();
    const mockUnfollowUser = jest.fn();
    const {
      useFollowStatus,
      useUnfollowUser,
    } = require('@/features/social/api');
    useFollowStatus.mockReturnValue({
      data: { ...mockFollowStatus, isFollowing: true },
      isLoading: false,
      error: null,
    });
    useUnfollowUser.mockReturnValue({
      mutate: mockUnfollowUser,
      isLoading: false,
      error: null,
    });

    render(<FollowButton targetId='user1' targetType='USER' />, {
      wrapper: ({ children }) => (
        <TestWrapper authContext={{ user: mockUser }}>{children}</TestWrapper>
      ),
    });

    await waitFor(() => {
      expect(screen.getByText('social.unfollow')).toBeInTheDocument();
    });

    const unfollowButton = screen.getByText('social.unfollow');
    await user.click(unfollowButton);

    await waitFor(() => {
      expect(screen.getByText('social.unfollowSuccess')).toBeInTheDocument();
    });
  });

  it('handles disabled state', async () => {
    render(<FollowButton targetId='user1' targetType='USER' />, {
      wrapper: ({ children }) => (
        <TestWrapper authContext={{ user: mockUser }}>{children}</TestWrapper>
      ),
    });

    await waitFor(() => {
      const button = screen.getByText('social.follow');
      expect(button).toHaveAttribute('disabled');
    });
  });

  it('shows custom button text', async () => {
    render(<FollowButton targetId='user1' targetType='USER' />, {
      wrapper: ({ children }) => (
        <TestWrapper authContext={{ user: mockUser }}>{children}</TestWrapper>
      ),
    });

    await waitFor(() => {
      expect(screen.getByText('Follow User')).toBeInTheDocument();
    });
  });

  it('handles button size variants', async () => {
    render(
      <FollowButton targetId='user1' targetType='USER' variant='compact' />,
      {
        wrapper: ({ children }) => (
          <TestWrapper authContext={{ user: mockUser }}>{children}</TestWrapper>
        ),
      }
    );

    await waitFor(() => {
      const button = screen.getByText('social.follow');
      expect(button).toHaveClass('btn-sm');
    });
  });

  it('handles button style variants', async () => {
    render(<FollowButton targetId='user1' targetType='USER' />, {
      wrapper: ({ children }) => (
        <TestWrapper authContext={{ user: mockUser }}>{children}</TestWrapper>
      ),
    });

    await waitFor(() => {
      const button = screen.getByText('social.follow');
      expect(button).toHaveClass('btn-outline');
    });
  });
});
