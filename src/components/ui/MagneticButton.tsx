"use client";

import Link from "next/link";
import { useRef } from "react";

interface MagneticButtonProps {
  href?: string;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  variant?: "primary" | "outline";
  className?: string;
  children: React.ReactNode;
}

export function MagneticButton({
  href,
  onClick,
  type = "button",
  disabled = false,
  variant = "primary",
  className = "",
  children,
}: MagneticButtonProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 10;
    const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 8;
    el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
  };

  const handleLeave = () => {
    if (ref.current) ref.current.style.transform = "translate3d(0, 0, 0)";
  };

  const baseStyles =
    variant === "primary"
      ? "inline-flex items-center justify-center gap-2 bg-[var(--acc)] text-[var(--acc-fg)] border border-[var(--acc)] px-6 py-3.5 text-xs font-bold uppercase tracking-[0.1em] transition-transform duration-200 hover:brightness-105 focus-visible:outline-2 focus-visible:outline-[var(--acc)]"
      : "btn-sweep inline-flex items-center justify-center gap-2 bg-transparent text-[var(--fg)] border border-[var(--line-strong)] px-6 py-3.5 text-xs font-bold uppercase tracking-[0.1em] focus-visible:outline-2 focus-visible:outline-[var(--acc)]";

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`inline-block transition-transform duration-200 ease-out ${
        className.includes("w-full") ? "w-full sm:w-auto" : ""
      }`}
    >
      {href ? (
        <Link href={href} className={`${baseStyles} ${className}`}>
          {children}
        </Link>
      ) : (
        <button
          type={type}
          onClick={onClick}
          disabled={disabled}
          className={`${baseStyles} cursor-pointer disabled:opacity-50 ${className}`}
        >
          {children}
        </button>
      )}
    </div>
  );
}
