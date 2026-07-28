import { useState } from 'react';
import { Button } from '@components/ui/Button';
import { TextArea } from '@components/ui/TextArea';
import { Modal } from '@design-system/components';

interface ConfirmActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  confirmLabel: string;
  confirmVariant?: 'primary' | 'danger';
  noteLabel?: string;
  notePlaceholder?: string;
  isSubmitting?: boolean;
  onConfirm: (note: string | undefined) => void;
}

/** The one confirm-plus-optional-note modal shape every admin mutation needs (suspend, delete, resolve, dismiss, hide/remove) — replaces window.prompt/window.confirm across the panel. */
export function ConfirmActionModal({
  isOpen,
  onClose,
  title,
  description,
  confirmLabel,
  confirmVariant = 'primary',
  noteLabel,
  notePlaceholder,
  isSubmitting,
  onConfirm,
}: ConfirmActionModalProps) {
  const [note, setNote] = useState('');

  function handleClose(): void {
    setNote('');
    onClose();
  }

  function handleConfirm(): void {
    onConfirm(noteLabel ? note.trim() || undefined : undefined);
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={title} size="sm">
      <div className="flex flex-col gap-4">
        {description && <p className="text-sm text-stone">{description}</p>}
        {noteLabel && (
          <TextArea
            id="confirm-action-note"
            label={noteLabel}
            placeholder={notePlaceholder}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        )}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={handleClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button variant={confirmVariant} isLoading={isSubmitting} onClick={handleConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
