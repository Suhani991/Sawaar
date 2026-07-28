import { useState } from 'react';
import { Button } from '@components/ui/Button';
import { TextArea } from '@components/ui/TextArea';
import { Modal } from './Modal';

interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (note?: string) => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'default' | 'danger';
  isConfirming?: boolean;
  /** When set, shows an optional note/reason field and passes its trimmed value to `onConfirm`. */
  noteLabel?: string;
  notePlaceholder?: string;
}

/** A confirm/alert dialog built on `Modal` — the reusable replacement for every `window.confirm`/`window.prompt` call across the app (e.g. the admin panel's suspend/delete/resolve/dismiss flows). */
export function Dialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'default',
  isConfirming = false,
  noteLabel,
  notePlaceholder,
}: DialogProps) {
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
            id="dialog-note"
            label={noteLabel}
            placeholder={notePlaceholder}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        )}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={handleClose} disabled={isConfirming}>
            {cancelLabel}
          </Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={handleConfirm} isLoading={isConfirming}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
