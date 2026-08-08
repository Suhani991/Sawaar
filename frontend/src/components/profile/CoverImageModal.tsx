import { useEffect, useRef, useState } from 'react';
import type { Area } from 'react-easy-crop';
import { Upload, Check } from 'lucide-react';
import { Modal, Icon } from '@design-system/components';
import { Button } from '@components/ui/Button';
import { ImageCropStage } from './ImageCropStage';
import { getCroppedImageFile, urlToFile } from '@utils/cropImage';
import { COVER_GALLERY_IMAGES, coverGalleryFullUrl, coverGalleryThumbUrl } from '@constants/coverGallery.constants';
import { cn } from '@utils/cn';

const COVER_ASPECT = 3;
const COVER_OUTPUT_MAX_PX = 1600;

interface CoverImageModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (file: File) => Promise<void>;
}

type Stage = 'picker' | 'crop';

/**
 * LinkedIn-style cover picker: "Upload your own" (which then opens the same
 * reposition/zoom stage the avatar editor uses, so a user's own photo still
 * displays exactly where they intend) plus a curated "Choose a cover"
 * gallery. Gallery picks skip the crop stage entirely — each URL already
 * requests the correct 3:1 banner framing from Unsplash, so there is nothing
 * left for the user to reposition.
 */
export function CoverImageModal({ isOpen, onClose, onSave }: CoverImageModalProps) {
  const [stage, setStage] = useState<Stage>('picker');
  const [uploadedSrc, setUploadedSrc] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState('cover.jpg');
  const [selectedGalleryId, setSelectedGalleryId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) return;
    // Reset for next open, after the close animation has had a moment to run.
    const timeout = setTimeout(() => {
      setStage('picker');
      setSelectedGalleryId(null);
      setError(null);
      setIsSaving(false);
      if (uploadedSrc) URL.revokeObjectURL(uploadedSrc);
      setUploadedSrc(null);
    }, 200);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only reset on isOpen transitions, not every uploadedSrc change
  }, [isOpen]);

  function handleFileSelected(file: File | undefined) {
    if (!file) return;
    setUploadedFileName(file.name);
    setUploadedSrc(URL.createObjectURL(file));
    setStage('crop');
  }

  // `finally` — not a `setIsSaving(false)` only in `catch` — because this
  // component never unmounts when the modal "closes" (the page just flips
  // `isOpen` to false; CoverImageModal itself stays alive for the rest of the
  // session). A success-only path that skips resetting `isSaving` leaves every
  // control in this modal permanently disabled after the very first
  // successful save, for as long as the page stays open.
  async function handleCropConfirm(croppedAreaPixels: Area) {
    if (!uploadedSrc) return;
    setError(null);
    setIsSaving(true);
    try {
      const file = await getCroppedImageFile(uploadedSrc, croppedAreaPixels, uploadedFileName, COVER_OUTPUT_MAX_PX);
      await onSave(file);
    } catch {
      setError('Could not process that photo. Please try a different image.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleGallerySave() {
    if (!selectedGalleryId) return;
    setError(null);
    setIsSaving(true);
    try {
      const file = await urlToFile(coverGalleryFullUrl(selectedGalleryId), `cover-${selectedGalleryId}.jpg`);
      await onSave(file);
    } catch {
      setError('Could not load that cover image. Please try another one.');
    } finally {
      setIsSaving(false);
    }
  }

  function backToPicker() {
    if (uploadedSrc) URL.revokeObjectURL(uploadedSrc);
    setUploadedSrc(null);
    setStage('picker');
  }

  const selectedGallery = COVER_GALLERY_IMAGES.find((image) => image.id === selectedGalleryId) ?? null;

  // Blocks every close path (X button, Escape, backdrop click) while a save is
  // in flight. Without this, closing mid-upload doesn't cancel it — this
  // component stays mounted, so the pending `onSave` promise keeps running in
  // the background — and if a *second*, unrelated action was started in the
  // meantime (e.g. switching to "Upload your own" while a slow gallery save
  // was still pending), that background promise's completion force-closes the
  // modal out from under it and silently discards the newer action.
  function handleClose() {
    if (!isSaving) onClose();
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={stage === 'crop' ? 'Reposition your cover' : 'Add a cover image'}
      size="lg"
    >
      {stage === 'crop' && uploadedSrc ? (
        <div className="flex flex-col gap-4">
          <ImageCropStage
            imageSrc={uploadedSrc}
            cropShape="rect"
            aspect={COVER_ASPECT}
            frameHeight={280}
            onCancel={backToPicker}
            onConfirm={handleCropConfirm}
            isSaving={isSaving}
            confirmLabel="Save cover"
          />
          {error && <p className="text-center text-sm text-terracotta">{error}</p>}
        </div>
      ) : (
        <div className="flex max-h-[70vh] flex-col gap-6 overflow-y-auto pr-1">
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-base text-charcoal">Upload your own</h3>
                <p className="text-sm text-stone">A photo from your device — you can reposition it before saving.</p>
              </div>
              <Button
                type="button"
                variant="secondary"
                disabled={isSaving}
                onClick={() => fileInputRef.current?.click()}
              >
                <Icon icon={Upload} size="xs" />
                Upload photo
              </Button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(event) => handleFileSelected(event.target.files?.[0])}
            />
          </section>

          <hr className="hairline" />

          <section className="flex flex-col gap-3">
            <div>
              <h3 className="font-display text-base text-charcoal">Choose a cover</h3>
              <p className="text-sm text-stone">A curated set of banners — select one to preview it.</p>
            </div>

            {selectedGallery && (
              <div className="overflow-hidden rounded-xl border border-beige">
                <img
                  src={coverGalleryFullUrl(selectedGallery.id)}
                  alt={selectedGallery.alt}
                  className="aspect-[3/1] w-full object-cover"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {COVER_GALLERY_IMAGES.map((image) => {
                const isSelected = image.id === selectedGalleryId;
                return (
                  <button
                    key={image.id}
                    type="button"
                    disabled={isSaving}
                    onClick={() => setSelectedGalleryId(image.id)}
                    aria-pressed={isSelected}
                    className={cn(
                      'group relative aspect-[3/1] overflow-hidden rounded-lg ring-2 ring-transparent transition-all duration-150',
                      'hover:ring-clay/40 focus-visible:outline-clay disabled:cursor-not-allowed disabled:opacity-60',
                      isSelected && 'ring-clay',
                    )}
                  >
                    <img
                      src={coverGalleryThumbUrl(image.id)}
                      alt={image.alt}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    <span
                      className={cn(
                        'absolute left-2 top-2 flex h-5 w-5 items-center justify-center rounded-full border-2 border-linen/90 bg-charcoal/20 backdrop-blur-sm transition-colors duration-150',
                        isSelected && 'border-clay bg-clay',
                      )}
                    >
                      {isSelected && <Icon icon={Check} size="xs" className="text-ivory" strokeWidth={2.5} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {error && <p className="text-sm text-terracotta">{error}</p>}

          <div className="flex justify-end gap-3 border-t border-beige pt-4">
            <Button type="button" variant="ghost" onClick={handleClose} disabled={isSaving}>
              Cancel
            </Button>
            <Button type="button" isLoading={isSaving} disabled={!selectedGalleryId} onClick={handleGallerySave}>
              Save
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
