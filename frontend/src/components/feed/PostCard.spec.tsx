import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PostCard } from '@components/feed/PostCard';
import { interactionApi } from '@/api/interaction.api';
import { profileApi } from '@/api/profile.api';
import type { Post } from '@/types/feed.types';

vi.mock('@hooks/useAuth', () => ({
  useAuth: () => ({ user: { id: 'viewer-1', role: 'designer' }, isAuthenticated: true }),
}));

vi.mock('@/api/profile.api', () => ({
  profileApi: {
    getPublicProfileById: vi.fn(),
  },
}));

vi.mock('@/api/interaction.api', () => ({
  interactionApi: {
    toggleLike: vi.fn(),
    toggleBookmark: vi.fn(),
    listComments: vi.fn(),
  },
}));

vi.mock('@/api/post.api', () => ({
  postApi: {
    sharePost: vi.fn(),
  },
}));

vi.mock('@/api/report.api', () => ({
  reportApi: {
    createReport: vi.fn(),
  },
}));

const basePost: Post = {
  id: 'post-1',
  authorId: 'author-1',
  postType: 'fashion_showcase',
  text: 'A new silhouette for the season.',
  media: [],
  hashtags: ['couture'],
  mentionedUserIds: [],
  linkedPortfolioProjectId: null,
  linkedProject: null,
  visibility: 'public',
  status: 'published',
  likesCount: 3,
  commentsCount: 1,
  bookmarksCount: 0,
  viewsCount: 10,
  sharesCount: 0,
  isEditorsPick: false,
  trendingScore: 0,
  likedByMe: false,
  bookmarkedByMe: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

function renderCard(post: Post = basePost) {
  return render(
    <MemoryRouter>
      <PostCard post={post} />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.mocked(profileApi.getPublicProfileById).mockResolvedValue({
    userId: 'author-1',
    username: 'aria',
    name: 'Aria',
    role: 'designer',
    profileType: 'designer',
    displayName: 'Aria Chen',
    headline: null,
    bio: null,
    photoUrl: null,
    coverUrl: null,
    availability: null,
    skills: [],
    softwareSkills: [],
    experience: [],
    education: [],
    socialLinks: {},
    location: null,
    company: null,
    followersCount: 0,
    followingCount: 0,
    portfolioProjectsCount: 0,
    viewsCount: 0,
    createdAt: new Date().toISOString(),
  });
  vi.mocked(interactionApi.listComments).mockResolvedValue({ items: [], nextCursor: null, hasMore: false });
});

describe('PostCard', () => {
  it('renders the caption and hashtags', async () => {
    renderCard();
    expect(screen.getByText('A new silhouette for the season.')).toBeInTheDocument();
    expect(screen.getByText('#couture')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('Aria Chen')).toBeInTheDocument());
  });

  it('toggles the like button optimistically and reconciles with the server result', async () => {
    vi.mocked(interactionApi.toggleLike).mockResolvedValue({ liked: true });
    renderCard();

    const likeButton = screen.getByRole('button', { name: 'Like post' });
    expect(likeButton).toHaveTextContent('3');

    fireEvent.click(likeButton);
    expect(likeButton).toHaveTextContent('4');

    await waitFor(() => expect(interactionApi.toggleLike).toHaveBeenCalledWith('post', 'post-1'));
    expect(likeButton).toHaveTextContent('4');
  });

  it('rolls back the like count if the toggle request fails', async () => {
    vi.mocked(interactionApi.toggleLike).mockRejectedValue(new Error('network error'));
    renderCard();

    const likeButton = screen.getByRole('button', { name: 'Like post' });
    fireEvent.click(likeButton);

    await waitFor(() => expect(likeButton).toHaveTextContent('3'));
  });

  it('opens the comment section when the comment count is clicked', async () => {
    renderCard();
    fireEvent.click(screen.getByText('1'));
    await waitFor(() => expect(interactionApi.listComments).toHaveBeenCalledWith('post', 'post-1'));
  });

  it("shows an Editor's Pick badge when the post is featured", () => {
    renderCard({ ...basePost, isEditorsPick: true });
    expect(screen.getByText("Editor's Pick")).toBeInTheDocument();
  });
});
