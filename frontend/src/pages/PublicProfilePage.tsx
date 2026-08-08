import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { profileApi } from '@/api/profile.api';
import { portfolioApi } from '@/api/portfolio.api';
import { searchApi } from '@/api/search.api';
import { conversationApi } from '@/api/conversation.api';
import { useAuth } from '@hooks/useAuth';
import { ProfileHeader } from '@components/profile/ProfileHeader';
import { ProfileDetailsSection } from '@components/profile/ProfileDetailsSection';
import { FeaturedWorkSection } from '@components/profile/FeaturedWorkSection';
import { Button } from '@components/ui/Button';
import { Icon, Skeleton } from '@design-system/components';
import { ROUTES } from '@constants/routes.constants';
import { getApiErrorMessage } from '@utils/apiError';
import type { PublicProfile } from '@/types/profile.types';

export function PublicProfilePage() {
  const { username } = useParams<{ username: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [appreciationsCount, setAppreciationsCount] = useState<number | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isContacting, setIsContacting] = useState(false);

  useEffect(() => {
    if (!username) return;
    let isMounted = true;
    setIsLoading(true);

    profileApi
      .getPublicProfileByUsername(username)
      .then((result) => {
        if (isMounted) setProfile(result);
      })
      .catch((err: unknown) => {
        if (isMounted) setError(getApiErrorMessage(err, 'Profile not found.'));
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [username]);

  // Same derived "Appreciations" total as MyProfilePage — see that file for
  // why this can't just be a Profile field. Public portfolio listing is
  // already a public endpoint, so this works for any visitor, not just the
  // signed-in owner.
  useEffect(() => {
    if (!profile || profile.role === 'recruiter') return;
    let isMounted = true;
    portfolioApi
      .listPublicProjects({ ownerUsername: profile.username, limit: 100 })
      .then((result) => {
        if (isMounted) setAppreciationsCount(result.items.reduce((sum, p) => sum + p.likesCount, 0));
      })
      .catch(() => undefined);
    return () => {
      isMounted = false;
    };
  }, [profile]);

  // Feeds Analytics' "Recruiter Profile Visits" KPI — skip logging a viewer's own
  // visits to their own profile, same as the backend's own viewsCount guard.
  useEffect(() => {
    if (!profile || !user || profile.userId === user.id) return;
    searchApi.recordView('designer', profile.userId).catch(() => {
      // Best-effort — a failed view-history write shouldn't block the reader.
    });
  }, [profile, user]);

  async function handleContact(): Promise<void> {
    if (!profile) return;
    setIsContacting(true);
    try {
      const conversation = await conversationApi.createDirect(profile.userId);
      navigate(ROUTES.MESSAGE_THREAD(conversation.id));
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Could not start a conversation.'));
    } finally {
      setIsContacting(false);
    }
  }

  if (isLoading) {
    return (
      <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="mt-6 h-64 w-full rounded-2xl" />
      </section>
    );
  }

  if (error || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-terracotta">
        {error ?? 'Profile not found.'}
      </div>
    );
  }

  const isOwnProfile = user?.id === profile.userId;

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
      <ProfileHeader
        profile={profile}
        appreciationsCount={appreciationsCount}
        actions={
          <div className="flex gap-2">
            <Link to={ROUTES.PORTFOLIO_BY_USERNAME(profile.username)}>
              <Button variant="secondary">View Portfolio</Button>
            </Link>
            {!isOwnProfile && (
              <Button onClick={() => void handleContact()} isLoading={isContacting}>
                <Icon icon={MessageCircle} size="sm" /> Contact
              </Button>
            )}
          </div>
        }
      />
      <div className="mt-8 flex flex-col gap-8">
        <ProfileDetailsSection profile={profile} />
        <FeaturedWorkSection username={profile.username} />
      </div>
    </section>
  );
}
