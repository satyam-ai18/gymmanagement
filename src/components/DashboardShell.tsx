"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Award,
  CalendarCheck,
  CreditCard,
  UserCog,
  Dumbbell,
  Utensils,
  MessageSquarePlus,
  ReceiptText,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Package,
  Bell,
  Plus,
  Building2,
  UserCheck,
  QrCode,
  ScanLine,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { SessionUser } from "@/lib/auth";

const NAV_GROUPS = [
  {
    label: "Core operations",
    items: [
      { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
      { href: "/dashboard/gym-profile", label: "Gym profile", icon: Building2 },
      { href: "/dashboard/members", label: "Members", icon: Users },
      { href: "/dashboard/plans", label: "Plans", icon: Award },
      { href: "/dashboard/attendance", label: "Attendance", icon: CalendarCheck },
      { href: "/dashboard/gate", label: "Gate QR", icon: QrCode },
      { href: "/scan", label: "Scan Gate QR", icon: ScanLine },
      { href: "/dashboard/payments", label: "Payments", icon: CreditCard },
    ],
  },
  {
    label: "Coaching",
    items: [
      { href: "/dashboard/trainers", label: "Trainers", icon: UserCog },
      { href: "/dashboard/staff", label: "Staff", icon: UserCheck },
      { href: "/dashboard/workouts", label: "Workouts", icon: Dumbbell },
      { href: "/dashboard/diets", label: "Diets", icon: Utensils },
    ],
  },
  {
    label: "Business",
    items: [
      { href: "/dashboard/equipment", label: "Equipment", icon: Package },
      { href: "/dashboard/enquiries", label: "Enquiries", icon: MessageSquarePlus },
      { href: "/dashboard/expenses", label: "Expenses", icon: ReceiptText },
      { href: "/dashboard/reports", label: "Reports", icon: BarChart3 },
    ],
  },
  {
    label: "Alerts",
    items: [
      { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
      { href: "/dashboard/settings", label: "Settings", icon: Settings },
    ],
  },
];

export default function DashboardShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    const refreshCount = () => {
      fetch("/api/notifications")
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (active && data && typeof data.unreadCount === "number") {
            setUnreadCount(data.unreadCount);
          }
        })
        .catch(() => {});
    };
    refreshCount();
    window.addEventListener("gymos:notifications-updated", refreshCount);
    return () => {
      active = false;
      window.removeEventListener("gymos:notifications-updated", refreshCount);
    };
  }, [pathname]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  function isActive(href: string) {
    return href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);
  }

  const allItems = NAV_GROUPS.flatMap((g) => g.items);
  const currentTitle =
    allItems.find((n) => isActive(n.href))?.label || "GYMTRIX";

  return (
    <div className="min-h-screen text-[var(--fg)] flex relative">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r border-[var(--line)] bg-[color-mix(in_srgb,var(--bg)_88%,transparent)] backdrop-blur-[12px] transition-all duration-200 shrink-0 ${
          collapsed ? "w-16" : "w-[250px]"
        }`}
      >
        <div className="h-14 px-3.5 flex items-center justify-between border-b border-[var(--line)]">
          <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0">
            <img
              src="/assets/icons/gymtrix-logo.png"
              alt="GYMTRIX"
              className="w-7 h-7 rounded object-cover shrink-0"
            />
            {!collapsed && (
              <div className="truncate">
                <span className="font-bold tracking-[0.14em] text-xs uppercase text-[var(--fg)]">
                  GYMTRIX
                </span>
                {user.gymName && (
                  <span className="block text-[10px] text-[var(--acc)] truncate">
                    {user.gymName}
                  </span>
                )}
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="p-1 text-[var(--mut)] hover:text-[var(--fg)] transition cursor-pointer"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="space-y-0.5">
              {!collapsed && (
                <p className="px-2.5 pb-1 hud-mono">
                  {group.label}
                </p>
              )}
              {group.items
                .filter((item) => !(item.href === "/dashboard/gate" && user.role === "trainer"))
                .map((item) => {
                const active = isActive(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    className={`flex items-center justify-between gap-2.5 px-[10px] py-[9px] text-[14px] transition-colors ${
                      active
                        ? "bg-[color-mix(in_srgb,var(--acc)_10%,transparent)] text-[var(--acc)]"
                        : "text-[var(--mut)] hover:text-[var(--fg)]"
                    } ${collapsed ? "justify-center" : ""}`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className={`w-4 h-4 shrink-0 ${active ? "text-[var(--acc)]" : "text-[var(--mut)]"}`} />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </span>
                    {!collapsed && item.href === "/dashboard/notifications" && unreadCount > 0 && (
                      <span className="bg-[var(--acc)] text-[var(--acc-fg)] rounded-[9px] px-[6px] text-[11px] font-mono font-bold tabular-nums">
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-2.5 border-t border-[var(--line)] space-y-2">
          {!collapsed && (
            <div className="px-2.5 py-2 border border-[var(--line)] bg-[color-mix(in_srgb,var(--bg)_65%,transparent)]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-[var(--fg)] truncate">{user.name}</p>
                <span className="hud-mono px-1.5 py-0.5 border border-[var(--line)] text-[var(--acc)]">
                  {user.role}
                </span>
              </div>
              <p className="text-[11px] text-[var(--mut)] truncate mt-0.5">{user.email}</p>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            title="Sign Out"
            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs font-medium text-zinc-400 hover:text-rose-300 hover:bg-rose-500/10 transition cursor-pointer ${
              collapsed ? "justify-center" : ""
            }`}
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 bg-[var(--bg)] border-r border-[var(--line)] flex flex-col z-10">
            <div className="h-14 px-4 flex items-center justify-between border-b border-[var(--line)]">
              <span className="font-bold tracking-[0.14em] text-xs uppercase text-[var(--fg)]">
                GymOS
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="text-[var(--mut)] hover:text-[var(--fg)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-4">
              {NAV_GROUPS.map((group) => (
                <div key={group.label} className="space-y-0.5">
                  <p className="px-2.5 pb-1 hud-mono">{group.label}</p>
                  {group.items
                .filter((item) => !(item.href === "/dashboard/gate" && user.role === "trainer"))
                .map((item) => {
                    const active = isActive(item.href);
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center justify-between gap-2.5 px-2.5 py-2 text-[14px] ${
                          active
                            ? "bg-[color-mix(in_srgb,var(--acc)_10%,transparent)] text-[var(--acc)]"
                            : "text-[var(--mut)] hover:text-[var(--fg)]"
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className={`w-4 h-4 ${active ? "text-[var(--acc)]" : "text-[var(--mut)]"}`} />
                          {item.label}
                        </span>
                        {item.href === "/dashboard/notifications" && unreadCount > 0 && (
                          <span className="bg-[var(--acc)] text-[var(--acc-fg)] rounded-[9px] px-[6px] text-[11px] font-mono font-bold tabular-nums">
                            {unreadCount > 99 ? "99+" : unreadCount}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              ))}
            </nav>
            <div className="p-3 border-t border-[#1F222A]">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md text-xs font-medium text-rose-300 bg-rose-500/10"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 px-4 lg:px-6 border-b border-[var(--line)] bg-[color-mix(in_srgb,var(--bg)_82%,transparent)] backdrop-blur-md flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-1.5 text-[var(--mut)] hover:text-[var(--fg)]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs text-[var(--mut)] truncate">
              <span className="hidden sm:inline hud-mono">GymOS</span>
              <span className="hidden sm:inline">/</span>
              <span className="text-[var(--fg)] font-semibold truncate">{currentTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/dashboard/notifications"
              title="Notifications"
              className="relative inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[var(--line)] hover:border-[var(--acc)] text-xs font-medium text-[var(--fg)] transition"
            >
              <Bell className="w-3.5 h-3.5 text-[var(--acc)]" />
              <span className="hidden sm:inline">Alerts</span>
              {unreadCount > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 bg-[var(--acc)] text-[var(--acc-fg)] text-[10px] font-mono font-bold tabular-nums">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </Link>
            <Link
              href="/dashboard/members"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[var(--acc)] text-[var(--acc-fg)] text-xs font-semibold uppercase tracking-[0.08em] transition hover:brightness-105"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Enroll member</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-[1400px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
