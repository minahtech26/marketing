"use client";

import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

type ToastTone = "success" | "error" | "info";
type ToastInput = { message: string; tone?: ToastTone; duration?: number };
type ToastEntry = ToastInput & { id: number; tone: ToastTone };
type ToastContextValue = { showToast: (toast: ToastInput) => void };

const ToastContext = createContext<ToastContextValue | null>(null);

const icons = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback(
    ({ duration = 4000, message, tone = "info" }: ToastInput) => {
      const id = Date.now() + Math.random();
      setToasts((current) => [...current, { duration, id, message, tone }]);
      window.setTimeout(() => dismiss(id), duration);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <MotionConfig reducedMotion="user">
      <ToastContext.Provider value={value}>
        {children}
        <div
          aria-label="Notifications"
          aria-live="polite"
          className="pointer-events-none fixed right-4 top-4 z-[70] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2"
          role="region"
        >
          <AnimatePresence initial={false}>
            {toasts.map((toast) => {
              const Icon = icons[toast.tone];
              const toneClass =
                toast.tone === "success"
                  ? "text-accent"
                  : toast.tone === "error"
                    ? "text-[#b74438]"
                    : "text-[#777f79]";
              return (
                <motion.div
                  animate={{ opacity: 1, x: 0 }}
                  className="pointer-events-auto flex items-center gap-3 rounded-xl border border-border bg-white px-4 py-3 shadow-lg"
                  exit={{ opacity: 0, x: 12 }}
                  initial={{ opacity: 0, x: 12 }}
                  key={toast.id}
                  role={toast.tone === "error" ? "alert" : "status"}
                >
                  <Icon className={`shrink-0 ${toneClass}`} size={18} />
                  <p className="flex-1 text-sm">{toast.message}</p>
                  <button
                    aria-label="Dismiss notification"
                    className="rounded-md p-1 text-muted hover:bg-[#f5f5f0] hover:text-foreground"
                    onClick={() => dismiss(toast.id)}
                    type="button"
                  >
                    <X size={15} />
                  </button>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </ToastContext.Provider>
    </MotionConfig>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used within a ToastProvider.");
  return context.showToast;
}
