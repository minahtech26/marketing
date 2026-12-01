"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export type DropdownItem = {
  label: string;
  onSelect: () => void;
  destructive?: boolean;
};

type DropdownProps = {
  items: DropdownItem[];
  label: string;
};

export function Dropdown({ items, label }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <div className="relative inline-block" ref={rootRef}>
      <button
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-white px-3.5 text-sm font-medium hover:bg-[#f5f5f0]"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        {label}
        <ChevronDown aria-hidden="true" className={open ? "rotate-180 transition-transform" : "transition-transform"} size={16} />
      </button>
      <AnimatePresence>
        {open ? (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute right-0 z-30 mt-2 min-w-48 overflow-hidden rounded-xl border border-border bg-white p-1.5 shadow-lg"
            exit={{ opacity: 0, y: -4 }}
            initial={{ opacity: 0, y: -4 }}
            role="menu"
            transition={{ duration: 0.14 }}
          >
            {items.map((item) => (
              <button
                className={`block w-full rounded-lg px-3 py-2.5 text-left text-sm transition-colors hover:bg-[#f5f5f0] ${item.destructive ? "text-[#b74438]" : "text-foreground"}`}
                key={item.label}
                onClick={() => {
                  setOpen(false);
                  item.onSelect();
                }}
                role="menuitem"
                type="button"
              >
                {item.label}
              </button>
            ))}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
