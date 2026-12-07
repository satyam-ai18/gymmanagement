"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

export const CONTACT_CONFIG = {
  email: "hello@gymos.in",
  phone: "+91 00000 00000",
  phoneHref: "tel:+910000000000",
  whatsappUrl: "https://wa.me/910000000000",
  instagramLabel: "Instagram @gymos",
  instagramUrl: "https://instagram.com/gymos",
  address: "Your city, India",
};

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/features", label: "Features" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/dashboard-preview", label: "Preview" },
  { href: "/faq", label: "FAQ" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function PublicHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header
      className="fixed top-0 left-0 right-0 z-30 flex items-center justify-between gap-4 px-4 sm:px-[28px] py-[14px] whitespace-nowrap"
      style={{ background: "linear-gradient(var(--bg), transparent)" }}
    >
      <Link
        href="/"
        onClick={() => setMenuOpen(false)}
        className="flex items-center gap-3 whitespace-nowrap font-bold tracking-[0.2em] text-xs uppercase text-[var(--fg)] mr-auto"
      >
        <span>GYMOS</span>
        <span className="hud-mono border border-[var(--line)] px-[9px] py-[5px] max-[800px]:hidden">
          Multi-gym SaaS
        </span>
      </Link>

      <button
        type="button"
        id="nm"
        aria-expanded={menuOpen}
        aria-controls="public-nav"
        onClick={() => setMenuOpen((o) => !o)}
        className="hidden max-[1100px]:block border border-[var(--line)] bg-transparent text-[var(--fg)] px-[14px] py-[9px] hud-mono cursor-pointer"
      >
        {menuOpen ? "Close" : "Menu"}
      </button>

      <nav
        id="public-nav"
        aria-label="Primary navigation"
        className={`flex items-center gap-[22px] whitespace-nowrap hud-mono ${
          menuOpen
            ? "max-[1100px]:flex max-[1100px]:fixed max-[1100px]:top-[58px] max-[1100px]:left-0 max-[1100px]:right-0 max-[1100px]:z-40 max-[1100px]:flex-col max-[1100px]:items-stretch max-[1100px]:gap-[14px] max-[1100px]:px-5 max-[1100px]:py-5 max-[1100px]:bg-[var(--bg)]/95 max-[1100px]:backdrop-blur-lg max-[1100px]:border-b max-[1100px]:border-[var(--line)]"
            : "max-[1100px]:hidden"
        }`}
      >
        {NAV_LINKS.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className={`transition-colors ${
                active ? "text-[var(--fg)]" : "text-[var(--mut)] hover:text-[var(--fg)]"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
        <Link
          href="/login"
          onClick={() => setMenuOpen(false)}
          className="text-[var(--mut)] hover:text-[var(--fg)] transition-colors"
        >
          Sign in
        </Link>
        <Link
          href="/register"
          onClick={() => setMenuOpen(false)}
          className="text-[var(--acc)] border border-[var(--acc)] px-[14px] py-[9px] text-center hover:bg-[var(--acc)] hover:text-[var(--acc-fg)] transition-colors"
        >
          Open account
        </Link>
      </nav>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer
      id="ft"
      className="relative z-10 border-t border-[var(--line)] bg-[color-mix(in_srgb,var(--bg)_78%,transparent)] backdrop-blur-[14px] px-4 sm:px-[24px] py-[40px] pb-[28px] min-[901px]:pt-[56px] min-[901px]:pr-[56px] min-[901px]:pb-[32px] min-[901px]:pl-[180px]"
    >
      <div className="grid grid-cols-1 min-[801px]:grid-cols-[1.4fr_1fr_1.2fr] gap-[28px] min-[801px]:gap-[40px] max-w-[1000px]">
        <div>
          <div className="font-bold tracking-[0.2em] text-xs uppercase text-[var(--fg)]">
            GYMOS
          </div>
          <p className="mt-3 text-[var(--mut)] text-sm leading-[1.6] max-w-[320px]">
            Easy software to run any gym. Members, payments, trainers, attendance and a leaderboard
            in one place.
          </p>
        </div>

        <div>
          <h4 className="hud-mono mb-[14px]">Quick links</h4>
          <Link href="/features" className="block text-[var(--fg)] hover:text-[var(--acc)] py-[5px] text-sm">
            Features
          </Link>
          <Link href="/how-it-works" className="block text-[var(--fg)] hover:text-[var(--acc)] py-[5px] text-sm">
            How it works
          </Link>
          <Link
            href="/dashboard-preview"
            className="block text-[var(--fg)] hover:text-[var(--acc)] py-[5px] text-sm"
          >
            Dashboard preview
          </Link>
          <Link href="/faq" className="block text-[var(--fg)] hover:text-[var(--acc)] py-[5px] text-sm">
            FAQ
          </Link>
          <Link href="/about" className="block text-[var(--fg)] hover:text-[var(--acc)] py-[5px] text-sm">
            About us
          </Link>
          <Link href="/contact" className="block text-[var(--fg)] hover:text-[var(--acc)] py-[5px] text-sm">
            Contact us
          </Link>
          <Link href="/register" className="block text-[var(--fg)] hover:text-[var(--acc)] py-[5px] text-sm">
            Open your gym account
          </Link>
          <Link href="/login" className="block text-[var(--fg)] hover:text-[var(--acc)] py-[5px] text-sm">
            Sign in
          </Link>
        </div>

        <div>
          <h4 className="hud-mono mb-[14px]">Contact us</h4>
          <a
            href={`mailto:${CONTACT_CONFIG.email}`}
            className="block text-[var(--fg)] hover:text-[var(--acc)] py-[5px] text-sm"
          >
            {CONTACT_CONFIG.email}
          </a>
          <a
            href={CONTACT_CONFIG.phoneHref}
            className="block text-[var(--fg)] hover:text-[var(--acc)] py-[5px] text-sm"
          >
            {CONTACT_CONFIG.phone}
          </a>
          <a
            href={CONTACT_CONFIG.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block text-[var(--fg)] hover:text-[var(--acc)] py-[5px] text-sm"
          >
            WhatsApp us
          </a>
          <a
            href={CONTACT_CONFIG.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block text-[var(--fg)] hover:text-[var(--acc)] py-[5px] text-sm"
          >
            {CONTACT_CONFIG.instagramLabel}
          </a>
          <p className="mt-2 text-[var(--mut)] text-sm">{CONTACT_CONFIG.address}</p>
        </div>
      </div>

      <div className="mt-[40px] pt-[18px] border-t border-[var(--line)] flex justify-between gap-3 flex-wrap max-w-[1000px] hud-mono">
        <span>© 2026 GYMOS. All rights reserved.</span>
        <span>Privacy · Terms</span>
      </div>
    </footer>
  );
}

export function PublicPageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative text-[var(--fg)] min-h-screen flex flex-col">
      <PublicHeader />
      <main className="relative z-10 flex-1 pt-[88px] px-4 sm:px-[24px] pb-[48px] min-[901px]:pt-[120px] min-[901px]:pr-[56px] min-[901px]:pb-[70px] min-[901px]:pl-[180px]">
        <div className="max-w-[860px] max-[900px]:bg-[color-mix(in_srgb,var(--bg)_74%,transparent)] max-[900px]:backdrop-blur-[8px] max-[900px]:p-4 sm:max-[900px]:p-6">
          {children}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
