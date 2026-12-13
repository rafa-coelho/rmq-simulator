import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { NewsletterCard } from './NewsletterCard';

interface NewsletterDialogProps {
  onClose: () => void;
}

export function NewsletterDialog({ onClose }: NewsletterDialogProps) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && dialogRef.current?.close()}
      // Keeps the simulator keyboard shortcuts (Delete, Escape, 1-4) from firing behind the dialog
      onKeyDown={(e) => e.stopPropagation()}
      className="m-auto w-[calc(100%-2rem)] max-w-lg bg-transparent p-0 text-white backdrop:bg-black/60"
    >
      <div className="relative">
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="absolute top-2 right-2 p-2 text-gray-400 hover:text-white hover:bg-rmq-light/30 rounded-lg transition-colors"
          aria-label={t('newsletter.close')}
        >
          <X size={18} />
        </button>
        <NewsletterCard source="header" className="pt-10 md:pt-10" />
      </div>
    </dialog>
  );
}
