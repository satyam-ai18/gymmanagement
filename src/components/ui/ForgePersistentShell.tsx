"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const ForgeSceneCanvas = dynamic(() => import("@/components/three/ForgeSceneCanvas"), {
  ssr: false,
});

export function ForgePersistentShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isDashboard =
    (pathname?.startsWith("/dashboard") ?? false) ||
    (pathname?.startsWith("/superadmin") ?? false);
  const isHome = pathname === "/";

  const [mounted, setMounted] = useState(false);
  const [loadPct, setLoadPct] = useState(1);
  const [loaderDone, setLoaderDone] = useState(false);
  const [cursorActive, setCursorActive] = useState(false);
  const cursorRef = useRef<HTMLDivElement | null>(null);

  // Lazy-load 3D after first paint
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  // Smooth 1 -> 100 progress animation completing inside 1 second
  useEffect(() => {
    if (!isHome) {
      setLoaderDone(true);
      return;
    }
    const start = performance.now();
    const duration = 780;
    let raf = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 2.4);
      const nextVal = Math.max(1, Math.min(100, Math.round(1 + eased * 99)));
      setLoadPct(nextVal);
      if (t < 1) {
        raf = requestAnimationFrame(step);
      } else {
        setTimeout(() => setLoaderDone(true), 120);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [isHome]);

  // Lenis smooth scroll on public pages synced with GSAP ScrollTrigger
  useEffect(() => {
    if (isDashboard) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({
      duration: 1.1,
      smoothWheel: true,
    });
    lenis.on("scroll", ScrollTrigger.update);

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [isDashboard, pathname]);

  // Desktop-only custom cursor
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const onMove = (e: PointerEvent) => {
      if (cursorRef.current) {
        cursorRef.current.style.left = `${e.clientX}px`;
        cursorRef.current.style.top = `${e.clientY}px`;
      }
      const target = e.target as HTMLElement | null;
      const interactive = Boolean(target?.closest("a, button, input, select, textarea, [role='button']"));
      setCursorActive(interactive);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  const handleProgress = useCallback((pct: number) => {
    setLoadPct((prev) => Math.max(prev, pct));
  }, []);

  return (
    <>
      {false && mounted && (
        <ForgeSceneCanvas
          dimmed={isDashboard}
          routeKey={pathname || "/"}
          onProgress={handleProgress}
        />
      )}

      {/* Initial Loader Counter (Home only, auto-dismisses when assets reach 100%) */}
      {false && isHome && !loaderDone && (
        <div
          className="fixed inset-0 z-50 bg-[var(--bg)] flex flex-col items-center justify-center gap-4 transition-opacity duration-500"
          role="status"
          aria-live="polite"
        >
          <img
            src="/assets/icons/gymtrix-logo.png"
            alt="GYMTRIX"
            className="h-14 w-auto object-contain"
          />
          <span className="hud-mono">GYMTRIX // LOADING THE FLOOR</span>
          <div className="text-[clamp(64px,16vw,150px)] font-bold leading-none text-[var(--acc)] tabular-nums">
            {String(loadPct).padStart(3, "0")}
          </div>
          <button
            type="button"
            onClick={() => setLoaderDone(true)}
            className="btn-sweep border border-[var(--acc)] text-[var(--acc)] px-6 py-2.5 hud-mono cursor-pointer"
          >
            Enter the gym
          </button>
        </div>
      )}

      {/* Desktop-only custom cursor */}
      <div
        ref={cursorRef}
        data-active={cursorActive ? "true" : "false"}
        className="forge-cursor-ring hidden md:block"
        aria-hidden="true"
      />

      {/* Route transition fade wrapper */}
      <div key={pathname} className="relative z-10 min-h-screen animate-[fadeIn_0.28s_ease-out]">
        {children}
      </div>
    </>
  );
}


