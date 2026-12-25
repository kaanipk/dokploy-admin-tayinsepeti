"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  Building2,
  Clock,
  CreditCard,
  ExternalLink,
  FileText,
  HardDrive,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  MessageSquare,
  Newspaper,
  ShieldAlert,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { PUBLIC_HANGFIRE_URL, PUBLIC_SITE_URL } from "@/lib/api";
import { cn } from "@/lib/format";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Genel",
    items: [{ href: "/", label: "Genel Bakış", icon: LayoutDashboard }],
  },
  {
    title: "Yönetim",
    items: [
      { href: "/kullanicilar", label: "Kullanıcılar", icon: Users, adminOnly: true },
      { href: "/odemeler", label: "Ödemeler", icon: CreditCard, adminOnly: true },
      { href: "/ilanlar", label: "Becayiş İlanları", icon: ArrowLeftRight, adminOnly: true },
      { href: "/tanimlar", label: "Kurum & Ünvanlar", icon: Building2, adminOnly: true },
    ],
  },
  {
    title: "İçerik & Destek",
    items: [
      { href: "/haberler", label: "Haberler", icon: Newspaper },
      { href: "/belgeler", label: "Mevzuat & PDF", icon: FileText },
      { href: "/bannerlar", label: "Bannerlar", icon: ImageIcon },
      { href: "/sorular", label: "Gelen Sorular", icon: Inbox },
      { href: "/forum", label: "Forum Moderasyon", icon: MessageSquare, adminOnly: true },
      { href: "/mobbing", label: "Mobbing Bildirimleri", icon: ShieldAlert, adminOnly: true },
    ],
  },
  {
    title: "Sistem",
    items: [{ href: "/sistem", label: "Medya & Sistem", icon: HardDrive, adminOnly: true }],
  },
];

interface AdminShellProps {
  children: React.ReactNode;
  title?: string;
  requireAdmin?: boolean;
}

export function AdminShell({ children, title, requireAdmin = false }: AdminShellProps) {
  const { user, loading, isAuthenticated, isAdmin, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.replace("/giris");
    }
  }, [loading, isAuthenticated, router]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  async function handleLogout() {
    await logout();
    router.replace("/giris");
  }

  function isItemActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  if (loading || !isAuthenticated || !user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-[#0A2540] mb-3" />
        <p className="text-sm font-medium">Oturum doğrulanıyor...</p>
      </div>
    );
  }

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0A2540] text-slate-200">
      {/* Brand Header */}
      <div className="px-5 h-16 flex items-center justify-between border-b border-white/10 shrink-0">
        <Link href="/" className="flex items-center gap-2.5 min-w-0">
          <img
            src="/images/brand-logo.png"
            alt="Tayin Sepeti"
            className="w-9 h-9 rounded-lg bg-white p-0.5 object-contain shrink-0"
          />
          <div className="leading-tight min-w-0">
            <span className="block font-display text-base font-extrabold text-white truncate">
              Tayin<span className="text-rose-400">Sepeti</span>
            </span>
            <span className="block text-[10px] font-bold uppercase tracking-widest text-blue-300">
              Admin Panel
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:bg-white/10 cursor-pointer"
          aria-label="Menüyü kapat"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((i) => !i.adminOnly || isAdmin);
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.title}>
              <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                {group.title}
              </p>
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const active = isItemActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors",
                        active
                          ? "bg-blue-600 text-white shadow-sm"
                          : "text-slate-300 hover:text-white hover:bg-white/10"
                      )}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* External Shortcuts */}
      <div className="px-3 py-3 border-t border-white/10 space-y-1 shrink-0">
        {isAdmin && (
          <a
            href={PUBLIC_HANGFIRE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-amber-300 hover:bg-white/10 transition-colors"
          >
            <span className="flex items-center gap-2">
              <Clock className="w-4 h-4" /> Hangfire Görev Paneli
            </span>
            <ExternalLink className="w-3.5 h-3.5 opacity-75" />
          </a>
        )}
        <a
          href={PUBLIC_SITE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
        >
          <span className="flex items-center gap-2">
            <ExternalLink className="w-4 h-4" /> Ana Siteyi Aç
          </span>
        </a>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-300 hover:bg-rose-500/15 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" /> Çıkış Yap
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f4f6fa]">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Topbar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Menüyü aç"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-lg font-extrabold text-[#0A2540] truncate">
              {title || "Yönetim Paneli"}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-2.5 text-right">
              <div className="leading-tight">
                <p className="text-xs font-bold text-slate-900">
                  {user.name} {user.surname}
                </p>
                <p className="text-[11px] font-semibold text-blue-700">
                  {isAdmin ? "Admin" : "Mutemet"}
                </p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-[#0A2540] text-white text-xs font-bold flex items-center justify-center uppercase">
                {(user.name?.[0] || "A") + (user.surname?.[0] || "")}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors cursor-pointer"
              title="Çıkış Yap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Çıkış</span>
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          {requireAdmin && !isAdmin ? (
            <div className="max-w-lg mx-auto my-12 card-admin p-8 text-center">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-4">
                <ShieldAlert className="w-7 h-7" />
              </div>
              <h2 className="font-display text-xl font-extrabold text-[#0A2540] mb-2">
                Yetkisiz Erişim
              </h2>
              <p className="text-sm text-slate-600 mb-6">
                Bu modüle yalnızca <strong>Admin</strong> rolüne sahip yöneticiler erişebilir.
              </p>
              <Link
                href="/"
                className="inline-block px-5 py-2.5 rounded-xl bg-[#0A2540] text-white text-sm font-bold"
              >
                Genel Bakışa Dön
              </Link>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
