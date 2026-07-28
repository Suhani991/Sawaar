import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { profileApi } from '@/api/profile.api';
import { Button } from '@components/ui/Button';
import { Input } from '@components/ui/Input';
import { TextArea } from '@components/ui/TextArea';
import { Card } from '@components/ui/Card';
import { Skeleton } from '@design-system/components';
import { ROUTES } from '@constants/routes.constants';
import { getApiErrorMessage } from '@utils/apiError';
import { parseCommaList } from '@utils/parseCommaList';
import type { OwnerProfile, UpdateProfilePayload } from '@/types/profile.types';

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
  const [profile, setProfile] = useState<OwnerProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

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

  async function handlePhotoChange(file: File | undefined): Promise<void> {
    if (!file) return;
    setIsUploadingPhoto(true);
    try {
      const { photoUrl } = await profileApi.uploadPhoto(file);
      setProfile((current) => (current ? { ...current, photoUrl } : current));
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Could not upload photo.'));
    } finally {
      setIsUploadingPhoto(false);
    }
  }

  async function handleCoverChange(file: File | undefined): Promise<void> {
    if (!file) return;
    setIsUploadingCover(true);
    try {
      const { coverUrl } = await profileApi.uploadCover(file);
      setProfile((current) => (current ? { ...current, coverUrl } : current));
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

      <Card className="mt-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full bg-beige">
            {profile.photoUrl && (
              <img src={profile.photoUrl} alt={profile.displayName} className="h-full w-full object-cover" />
            )}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="secondary"
              isLoading={isUploadingPhoto}
              onClick={() => photoInputRef.current?.click()}
            >
              Change photo
            </Button>
            <Button
              type="button"
              variant="secondary"
              isLoading={isUploadingCover}
              onClick={() => coverInputRef.current?.click()}
            >
              Change cover
            </Button>
            <input
              ref={photoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(event) => handlePhotoChange(event.target.files?.[0])}
            />
            <input
              ref={coverInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(event) => handleCoverChange(event.target.files?.[0])}
            />
          </div>
        </div>
      </Card>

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
