"use client";

import { X } from "lucide-react";
import type { ReactNode } from "react";

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/75 backdrop-blur-xs" onClick={onClose} />
      <div
        className={`relative z-10 w-full ${maxWidth} glass-card shadow-2xl overflow-hidden`}
      >
        <div className="flex items-start justify-between px-5 py-4 border-b border-[var(--line)]">
          <div>
            <h2 className="text-sm font-bold text-[var(--fg)]">{title}</h2>
            {subtitle && <p className="text-xs text-[var(--mut)] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[var(--mut)] hover:text-[var(--fg)] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
