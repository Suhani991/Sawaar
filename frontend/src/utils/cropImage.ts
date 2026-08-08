import type { Area } from 'react-easy-crop';

/**
 * Loads a URL into an `HTMLImageElement`. `crossOrigin` is required so a
 * gallery source (Unsplash, a different origin) doesn't taint the canvas we
 * read pixels back from in `getCroppedImageFile` — without it `canvas.toBlob`
 * throws a SecurityError instead of returning image data.
 */
function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', () => reject(new Error('Could not load image')));
    image.src = url;
  });
}

/**
 * Renders the crop rectangle react-easy-crop reports (in source-image pixel
 * space) onto a canvas and resolves a JPEG `File` — the same shape
 * `profileApi.uploadPhoto`/`uploadCover` already expect, so neither upload
 * endpoint needed to change.
 *
 * `maxOutputSize` caps the exported dimensions (avatars don't need to exceed
 * display size, and an uncapped cover crop from a large source photo can
 * otherwise export several times larger than anything the banner ever
 * renders at) while always upscaling-safe: a smaller source crop is exported
 * at its own size rather than stretched up.
 */
export async function getCroppedImageFile(
  imageSrc: string,
  croppedAreaPixels: Area,
  fileName: string,
  maxOutputSize: number,
): Promise<File> {
  const image = await loadImage(imageSrc);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not supported in this browser');

  const scale = Math.min(1, maxOutputSize / Math.max(croppedAreaPixels.width, croppedAreaPixels.height));
  canvas.width = Math.round(croppedAreaPixels.width * scale);
  canvas.height = Math.round(croppedAreaPixels.height * scale);

  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    image,
    croppedAreaPixels.x,
    croppedAreaPixels.y,
    croppedAreaPixels.width,
    croppedAreaPixels.height,
    0,
    0,
    canvas.width,
    canvas.height,
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Could not process the cropped image'));
          return;
        }
        resolve(new File([blob], fileName, { type: 'image/jpeg' }));
      },
      'image/jpeg',
      0.92,
    );
  });
}

/** Converts an already-framed gallery image straight to a `File`, no crop step needed. */
export async function urlToFile(url: string, fileName: string): Promise<File> {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Could not load the selected cover image');
  const blob = await response.blob();
  return new File([blob], fileName, { type: blob.type || 'image/jpeg' });
}
