import { useEffect, useState } from 'react';
import type { Area } from 'react-easy-crop';
import { Modal } from '@design-system/components';
import { ImageCropStage } from './ImageCropStage';
import { getCroppedImageFile } from '@utils/cropImage';

const AVATAR_OUTPUT_PX = 512;

interface AvatarCropModalProps {
  file: File | null;
  onClose: () => void;
  onSave: (file: File) => Promise<void>;
}

/**
 * WhatsApp-style avatar editor: pick a photo, then reposition/zoom it inside
 * a fixed circular frame before anything uploads. Only the circular crop
 * itself is ever sent — never the full original photo — which is why the
 * crop happens client-side into a new `File` before `onSave` (and therefore
 * `profileApi.uploadPhoto`) is ever called.
 */
export function AvatarCropModal({ file, onClose, onSave }: AvatarCropModalProps) {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setImageSrc(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setImageSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function handleConfirm(croppedAreaPixels: Area) {
    if (!imageSrc || !file) return;
    setError(null);
    setIsSaving(true);
    try {
      const cropped = await getCroppedImageFile(imageSrc, croppedAreaPixels, file.name, AVATAR_OUTPUT_PX);
      await onSave(cropped);
    } catch {
      setError('Could not process that photo. Please try a different image.');
    } finally {
      setIsSaving(false);
    }
  }

  // Blocks the header X / Escape / backdrop-click close paths while a save is
  // in flight — this component stays mounted even after Modal's isOpen goes
  // false, so an unguarded close would let the upload keep running invisibly
  // in the background while the user believes they cancelled it.
  function handleClose() {
    if (!isSaving) onClose();
  }

  return (
    <Modal isOpen={Boolean(file)} onClose={handleClose} title="Edit profile photo" size="sm">
      {imageSrc && (
        <div className="flex flex-col gap-4">
          <ImageCropStage
            imageSrc={imageSrc}
            cropShape="round"
            aspect={1}
            frameHeight={320}
            onCancel={handleClose}
            onConfirm={handleConfirm}
            isSaving={isSaving}
            confirmLabel="Save"
          />
          {error && <p className="text-center text-sm text-terracotta">{error}</p>}
        </div>
      )}
    </Modal>
  );
}
