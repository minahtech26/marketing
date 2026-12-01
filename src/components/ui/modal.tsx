"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, type ReactNode } from "react";

type ModalProps = {
  children: ReactNode;
  onClose: () => void;
  open: boolean;
  title: string;
};

export function Modal({ children, onClose, open, title }: ModalProps) {
  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, open]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[#202522]/45 p-4 backdrop-blur-[2px]"
          exit={{ opacity: 0 }}
          initial={{ opacity: 0 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
          transition={{ duration: 0.18 }}
        >
          <motion.section
            animate={{ opacity: 1, y: 0, scale: 1 }}
            aria-labelledby="modal-title"
            aria-modal="true"
            className="w-full max-w-lg rounded-2xl border border-border bg-white p-5 shadow-2xl sm:p-7"
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            role="dialog"
            transition={{ duration: 0.18 }}
          >
            <header className="mb-5 flex items-center justify-between gap-4">
              <h2 className="font-heading text-lg font-semibold" id="modal-title">
                {title}
              </h2>
              <button
                aria-label="Close dialog"
                className="grid size-9 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-[#f3f3ef] hover:text-foreground"
                onClick={onClose}
                type="button"
              >
                <X size={18} />
              </button>
            </header>
            {children}
          </motion.section>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

type ConfirmationDialogProps = ModalProps & {
  confirmLabel?: string;
  description: string;
  onConfirm: () => void;
  pending?: boolean;
};

export function ConfirmationDialog({
  confirmLabel = "Confirm",
  description,
  onConfirm,
  pending = false,
  ...modalProps
}: ConfirmationDialogProps) {
  return (
    <Modal {...modalProps}>
      <p className="text-sm leading-6 text-muted">{description}</p>
      <div className="mt-7 flex justify-end gap-3">
        <button
          className="min-h-10 rounded-xl px-4 text-sm font-semibold text-muted transition-colors hover:bg-[#f5f5f0] hover:text-foreground"
          disabled={pending}
          onClick={modalProps.onClose}
          type="button"
        >
          Cancel
        </button>
        <button
          className="min-h-10 rounded-xl bg-[#b74438] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#9d382f] disabled:cursor-not-allowed disabled:opacity-55"
          disabled={pending}
          onClick={onConfirm}
          type="button"
        >
          {pending ? "Working…" : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
