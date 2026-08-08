import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { Camera } from 'lucide-react';
import { profileApi } from '@/api/profile.api';
import { useAuth } from '@hooks/useAuth';
import { Button } from '@components/ui/Button';
import { Input } from '@components/ui/Input';
import { TextArea } from '@components/ui/TextArea';
import { Card } from '@components/ui/Card';
import { BotanicalSpray, Icon, Skeleton } from '@design-system/components';
import { AvatarCropModal } from '@components/profile/AvatarCropModal';
import { CoverImageModal } from '@components/profile/CoverImageModal';
import { ROUTES } from '@constants/routes.constants';
import { cn } from '@utils/cn';
import { getApiErrorMessage } from '@utils/apiError';
import { parseCommaList } from '@utils/parseCommaList';
import type { OwnerProfile, UpdateProfilePayload } from '@/types/profile.types';

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? '') : '';
  return (first + last).toUpperCase();
}

function UploadSpinner() {
  return <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />;
}

interface EditProfileFormValues {
  displayName: string;
  headline: string;
  bio: string;
  phone: string;
  city: string;
  country: string;
  skills: string;
  softwareSkills: string;
  website: string;
  instagram: string;
  linkedin: string;
  behance: string;
  companyName: string;
  companyIndustry: string;
  companyDescription: string;
}

function toFormValues(profile: OwnerProfile): EditProfileFormValues {
  return {
    displayName: profile.displayName,
    headline: profile.headline ?? '',
    bio: profile.bio ?? '',
    phone: profile.phone ?? '',
    city: profile.location?.city ?? '',
    country: profile.location?.country ?? '',
    skills: profile.skills.join(', '),
    softwareSkills: profile.softwareSkills.join(', '),
    website: profile.socialLinks.website ?? '',
    instagram: profile.socialLinks.instagram ?? '',
    linkedin: profile.socialLinks.linkedin ?? '',
    behance: profile.socialLinks.behance ?? '',
    companyName: profile.company?.name ?? '',
    companyIndustry: profile.company?.industry ?? '',
    companyDescription: profile.company?.description ?? '',
  };
}

function toUpdatePayload(values: EditProfileFormValues): UpdateProfilePayload {
  return {
    displayName: values.displayName,
    headline: values.headline || undefined,
    bio: values.bio || undefined,
    phone: values.phone || undefined,
    location:
      values.city || values.country ? { city: values.city, country: values.country } : undefined,
    skills: parseCommaList(values.skills),
    softwareSkills: parseCommaList(values.softwareSkills),
    socialLinks: {
      website: values.website || undefined,
      instagram: values.instagram || undefined,
      linkedin: values.linkedin || undefined,
      behance: values.behance || undefined,
    },
    company:
      values.companyName || values.companyIndustry || values.companyDescription
        ? {
            name: values.companyName || undefined,
            industry: values.companyIndustry || undefined,
            description: values.companyDescription || undefined,
          }
        : undefined,
  };
}

export function EditProfilePage() {
  const navigate = useNavigate();
  const { setPhotoUrl: setAuthPhotoUrl } = useAuth();
  const [profile, setProfile] = useState<OwnerProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [pendingPhotoFile, setPendingPhotoFile] = useState<File | null>(null);
  const [isCoverModalOpen, setIsCoverModalOpen] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EditProfileFormValues>();

  useEffect(() => {
    profileApi
      .getMyProfile()
      .then((result) => {
        setProfile(result);
        reset(toFormValues(result));
      })
      .catch((err: unknown) =>
        setLoadError(getApiErrorMessage(err, 'Could not load your profile.')),
      )
      .finally(() => setIsLoading(false));
  }, [reset]);

  async function onSubmit(values: EditProfileFormValues): Promise<void> {
    setFormError(null);
    try {
      await profileApi.updateProfile(toUpdatePayload(values));
      navigate(ROUTES.PROFILE_ME);
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Could not save your profile.'));
    }
  }

  // Both handlers now receive an already-cropped `File` — produced client-side
  // by AvatarCropModal/CoverImageModal from exactly the region the user framed
  // — and call the same upload endpoints as before. The crop step changed
  // what gets sent; it did not change how it's sent.
  async function handlePhotoCropped(file: File): Promise<void> {
    setFormError(null);
    setIsUploadingPhoto(true);
    try {
      const { photoUrl } = await profileApi.uploadPhoto(file);
      setProfile((current) => (current ? { ...current, photoUrl } : current));
      // The navbar/admin-rail avatar reads from AuthContext, not this page's
      // local state — without this it wouldn't update until the next reload.
      setAuthPhotoUrl(photoUrl);
      setPendingPhotoFile(null);
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Could not upload photo.'));
    } finally {
      setIsUploadingPhoto(false);
    }
  }

  async function handleCoverCropped(file: File): Promise<void> {
    setFormError(null);
    setIsUploadingCover(true);
    try {
      const { coverUrl } = await profileApi.uploadCover(file);
      setProfile((current) => (current ? { ...current, coverUrl } : current));
      setIsCoverModalOpen(false);
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Could not upload cover image.'));
    } finally {
      setIsUploadingCover(false);
    }
  }

  if (isLoading) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-8 sm:py-10">
        <div className="flex flex-col gap-6">
          <Skeleton className="h-10 w-1/3" />
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
      </section>
    );
  }

  if (loadError || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-terracotta">
        {loadError ?? 'Profile not found.'}
      </div>
    );
  }

  const isRecruiter = profile.profileType === 'recruiter' || profile.profileType === 'brand';

  return (
    <section className="mx-auto max-w-3xl px-4 py-8 sm:py-10">
      <p className="text-eyebrow">Your Profile</p>
      <h1 className="font-display text-3xl text-charcoal">Edit Profile</h1>

      {/*
       * Built as one real banner (not two generic buttons next to a single
       * avatar) specifically so it's unambiguous which control changes what:
       * the "Change cover" chip sits ON the banner it changes, the camera
       * badge sits ON the avatar it changes, and each upload only ever
       * updates its own preview — no shared visual to misread as one thing.
       */}
      <div className="surface mt-6 overflow-hidden rounded-2xl">
        <div className="relative h-48 w-full sm:h-64">
          {profile.coverUrl ? (
            <img src={profile.coverUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <div
              aria-hidden="true"
              className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-sand via-linen to-champagne/25"
            >
              <BotanicalSpray size={230} className="pointer-events-none absolute -right-10 -top-8 text-clay/[0.14]" />
              <BotanicalSpray size={200} flip className="pointer-events-none absolute -bottom-12 -left-8 text-olive-500/[0.14]" />
              <p className="text-eyebrow relative z-10 text-taupe">No cover photo yet</p>
            </div>
          )}

          <button
            type="button"
            disabled={isUploadingCover}
            onClick={() => setIsCoverModalOpen(true)}
            className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-full bg-charcoal/80 px-4 py-2 text-xs font-medium text-ivory backdrop-blur-sm transition-colors duration-150 hover:bg-charcoal disabled:opacity-60"
          >
            {isUploadingCover ? <UploadSpinner /> : <Icon icon={Camera} size="xs" />}
            Change cover
          </button>

          <div className="absolute -bottom-11 left-6 sm:left-8">
            <div className="relative">
              <div className="h-24 w-24 overflow-hidden rounded-full border-4 border-linen bg-beige shadow-raised">
                {profile.photoUrl ? (
                  <img src={profile.photoUrl} alt={profile.displayName} className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center font-display text-2xl text-clay">
                    {initialsOf(profile.displayName)}
                  </span>
                )}
              </div>
              <button
                type="button"
                disabled={isUploadingPhoto}
                onClick={() => photoInputRef.current?.click()}
                aria-label="Change profile photo"
                className={cn(
                  'absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-charcoal text-ivory ring-2 ring-linen',
                  'transition-colors duration-150 hover:bg-charcoal/90 disabled:opacity-60',
                )}
              >
                {isUploadingPhoto ? <UploadSpinner /> : <Icon icon={Camera} size="xs" />}
              </button>
            </div>
          </div>
        </div>

        {/* Clears the avatar's overlap before the form cards start. */}
        <div className="h-14" />

        <input
          ref={photoInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) setPendingPhotoFile(file);
            // Allows re-selecting the same file a second time (e.g. after Cancel).
            event.target.value = '';
          }}
        />
      </div>

      <AvatarCropModal
        file={pendingPhotoFile}
        onClose={() => setPendingPhotoFile(null)}
        onSave={handlePhotoCropped}
      />
      <CoverImageModal
        isOpen={isCoverModalOpen}
        onClose={() => setIsCoverModalOpen(false)}
        onSave={handleCoverCropped}
      />

      <form className="mt-6 flex flex-col gap-6" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Card className="flex flex-col gap-4">
          <Input
            label="Display name"
            error={errors.displayName?.message}
            {...register('displayName', { required: 'Required' })}
          />
          <Input label="Headline" error={errors.headline?.message} {...register('headline')} />
          <TextArea label="Bio" error={errors.bio?.message} {...register('bio')} />
          <Input label="Phone" error={errors.phone?.message} {...register('phone')} />
          <div className="grid grid-cols-2 gap-4">
            <Input label="City" {...register('city')} />
            <Input label="Country" {...register('country')} />
          </div>
        </Card>

        <Card className="flex flex-col gap-4">
          <h2 className="font-display text-lg text-clay">Skills</h2>
          <Input
            label="Skills (comma-separated)"
            placeholder="Pattern Making, Sustainable Design"
            {...register('skills')}
          />
          <Input
            label="Software (comma-separated)"
            placeholder="Adobe Illustrator, CLO3D"
            {...register('softwareSkills')}
          />
        </Card>

        <Card className="flex flex-col gap-4">
          <h2 className="font-display text-lg text-clay">Social links</h2>
          <Input label="Website" {...register('website')} />
          <Input label="Instagram" {...register('instagram')} />
          <Input label="LinkedIn" {...register('linkedin')} />
          <Input label="Behance" {...register('behance')} />
        </Card>

        {isRecruiter && (
          <Card className="flex flex-col gap-4">
            <h2 className="font-display text-lg text-clay">Company</h2>
            <Input label="Company name" {...register('companyName')} />
            <Input label="Industry" {...register('companyIndustry')} />
            <TextArea label="Description" {...register('companyDescription')} />
          </Card>
        )}

        {formError && <p className="text-sm text-terracotta">{formError}</p>}

        <div className="flex gap-3">
          <Button type="submit" isLoading={isSubmitting}>
            Save changes
          </Button>
          <Button type="button" variant="ghost" onClick={() => navigate(ROUTES.PROFILE_ME)}>
            Cancel
          </Button>
        </div>
      </form>
    </section>
  );
}
