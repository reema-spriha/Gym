import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  danger = true,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 py-2 rounded-xl text-sm font-medium text-zinc-700 dark:text-zinc-300 bg-black/5 dark:bg-white/8 hover:bg-black/10 dark:hover:bg-white/12 transition-colors whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-semibold text-white transition-colors whitespace-nowrap ${
              danger
                ? 'bg-[#E11D48] hover:bg-[#BE123C]'
                : 'bg-[#FF521B] hover:bg-[#E03E0D]'
            }`}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="flex items-start gap-3.5 py-2">
        <div
          className={`w-10 h-10 rounded-xl shrink-0 flex items-center justify-center ${
            danger ? 'bg-[#E11D48]/15 text-[#E11D48]' : 'bg-[#FF521B]/15 text-[#FF521B]'
          }`}
        >
          <AlertTriangle className="w-5 h-5" />
        </div>
        <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed pt-1">{message}</p>
      </div>
    </Modal>
  );
}
