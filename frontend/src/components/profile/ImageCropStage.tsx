import { useCallback, useState } from 'react';
import Cropper from 'react-easy-crop';
import type { Area, Point } from 'react-easy-crop';
import { Minus, Plus } from 'lucide-react';
import { Button } from '@components/ui/Button';
import { Icon } from '@design-system/components';
import { cn } from '@utils/cn';

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.1;

interface ImageCropStageProps {
  imageSrc: string;
  /** `round` for the avatar (WhatsApp-style), `rect` for the cover banner. */
  cropShape: 'round' | 'rect';
  aspect: number;
  /** Fixed pixel height of the crop stage — the frame's on-screen size, independent of the source image's own dimensions. */
  frameHeight: number;
  onCancel: () => void;
  onConfirm: (croppedAreaPixels: Area) => void;
  isSaving: boolean;
  confirmLabel?: string;
}

/**
 * The reposition/zoom stage shared by the avatar and cover editors. Kept as
 * one component so both modals get the same interaction (drag to reposition,
 * slider + buttons to zoom) instead of two hand-rolled croppers that could
 * drift apart.
 */
export function ImageCropStage({
  imageSrc,
  cropShape,
  aspect,
  frameHeight,
  onCancel,
  onConfirm,
  isSaving,
  confirmLabel = 'Save',
}: ImageCropStageProps) {
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

  const handleCropComplete = useCallback((_croppedArea: Area, pixels: Area) => {
    setCroppedAreaPixels(pixels);
  }, []);

  function step(delta: number) {
    setZoom((current) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number((current + delta).toFixed(2)))));
  }

  return (
    <div className="flex flex-col gap-5">
      <div
        className="relative w-full overflow-hidden rounded-xl bg-charcoal"
        style={{ height: frameHeight }}
      >
        <Cropper
          image={imageSrc}
          crop={crop}
          zoom={zoom}
          aspect={aspect}
          cropShape={cropShape}
          showGrid={cropShape === 'rect'}
          restrictPosition
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onCropComplete={handleCropComplete}
          style={{
            containerStyle: { backgroundColor: 'var(--color-charcoal)' },
            cropAreaStyle: { border: '2px solid var(--color-linen)' },
          }}
        />
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => step(-ZOOM_STEP)}
          disabled={zoom <= MIN_ZOOM}
          aria-label="Zoom out"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-beige text-stone transition-colors duration-150 hover:border-clay/40 hover:text-charcoal disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Icon icon={Minus} size="xs" />
        </button>

        <input
          type="range"
          aria-label="Zoom"
          min={MIN_ZOOM}
          max={MAX_ZOOM}
          step={ZOOM_STEP}
          value={zoom}
          onChange={(event) => setZoom(Number(event.target.value))}
          className={cn(
            'h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-sand accent-clay',
            '[&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none',
            '[&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-clay [&::-webkit-slider-thumb]:shadow-raised',
            '[&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-clay',
          )}
        />

        <button
          type="button"
          onClick={() => step(ZOOM_STEP)}
          disabled={zoom >= MAX_ZOOM}
          aria-label="Zoom in"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-beige text-stone transition-colors duration-150 hover:border-clay/40 hover:text-charcoal disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Icon icon={Plus} size="xs" />
        </button>
      </div>

      <p className="text-center text-xs text-stone">Drag to reposition &middot; use the slider to zoom</p>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={isSaving}>
          Cancel
        </Button>
        <Button
          type="button"
          isLoading={isSaving}
          disabled={!croppedAreaPixels}
          onClick={() => croppedAreaPixels && onConfirm(croppedAreaPixels)}
        >
          {confirmLabel}
        </Button>
      </div>
    </div>
  );
}
