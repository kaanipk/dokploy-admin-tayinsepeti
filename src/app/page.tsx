"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  HardDrive,
  Image as ImageIcon,
  Inbox,
  Loader2,
  MessageSquare,
  Newspaper,
  RefreshCw,
  ShieldAlert,
  Users,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { apiClient, PUBLIC_HANGFIRE_URL } from "@/lib/api";
import { formatDateTime, formatNumber } from "@/lib/format";
import type {
  AdminForumStats,
  AdminMobbingReportItem,
  AdminPaymentStats,
  HomeSummary,
  PagedResult,
  QuestionListItem,
} from "@/types/api";

function formatCurrency(val: number): string {
  return `${new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val)} ₺`;
}

function DashboardContent() {
  const { isAdmin } = useAuth();
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<HomeSummary | null>(null);
  const [forumStats, setForumStats] = useState<AdminForumStats | null>(null);
  const [unansweredQuestions, setUnansweredQuestions] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [mobbingCount, setMobbingCount] = useState(0);
  const [paymentStats, setPaymentStats] = useState<AdminPaymentStats | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [sumRes, qRes] = await Promise.all([
      apiClient.get<HomeSummary>("/api/v1/home/summary", false),
      apiClient.get<QuestionListItem[]>("/api/v1/questions/incoming"),
    ]);
    if (sumRes.ok && sumRes.data) setSummary(sumRes.data);
    if (qRes.ok && qRes.data) {
      setTotalQuestions(qRes.data.length);
      setUnansweredQuestions(qRes.data.filter((q) => !q.isAnswered).length);
    }

    if (isAdmin) {
      const [fRes, mRes, pRes] = await Promise.all([
        apiClient.get<AdminForumStats>("/api/v1/admin/forum/stats"),
        apiClient.get<PagedResult<AdminMobbingReportItem>>(
          "/api/v1/admin/mobbing/reports?page=1&pageSize=1"
        ),
        apiClient.get<AdminPaymentStats>("/api/v1/admin/payments/stats"),
      ]);
      if (fRes.ok && fRes.data) setForumStats(fRes.data);
      if (mRes.ok && mRes.data) setMobbingCount(mRes.data.totalCount);
      if (pRes.ok && pRes.data) setPaymentStats(pRes.data);
    }
    setLoading(false);
  }, [isAdmin]);

  useEffect(() => {
    void load();
  }, [load]);

  const kpis = [
    {
      label: "Toplam Aktif Üye",
      value: summary?.activeUserCount ?? 0,
      icon: Users,
      color: "bg-blue-50 text-blue-700",
      href: isAdmin ? "/kullanicilar" : "/",
    },
    {
      label: "Aktif Becayiş İlanı",
      value: summary?.activeJobCount ?? 0,
      icon: ArrowLeftRight,
      color: "bg-emerald-50 text-emerald-700",
      href: isAdmin ? "/ilanlar" : "/",
    },
    {
      label: "Onaylı Eşleşme",
      value: summary?.approvedMatchCount ?? 0,
      icon: CheckCircle2,
      color: "bg-indigo-50 text-indigo-700",
      href: isAdmin ? "/ilanlar" : "/",
    },
    {
      label: "Cevaplanmamış Soru",
      value: unansweredQuestions,
      sub: `Toplam ${totalQuestions} soru`,
      icon: Inbox,
      color: "bg-amber-50 text-amber-700",
      href: "/sorular",
    },
    ...(isAdmin
      ? [
          {
            label: "Bu Ay Gelir",
            value: formatCurrency(paymentStats?.thisMonthRevenue ?? 0),
            sub: `${paymentStats?.thisMonthSuccessCount ?? 0} başarılı · Toplam ${formatCurrency(paymentStats?.totalRevenue ?? 0)}`,
            icon: CreditCard,
            color: "bg-emerald-50 text-emerald-700",
            href: "/odemeler",
            isRaw: true,
          },
          {
            label: "Bekleyen Forum",
            value: (forumStats?.pendingTopicsCount ?? 0) + (forumStats?.pendingCommentsCount ?? 0),
            sub: `${forumStats?.pendingTopicsCount ?? 0} konu · ${forumStats?.pendingCommentsCount ?? 0} yorum`,
            icon: MessageSquare,
            color: "bg-sky-50 text-sky-700",
            href: "/forum",
          },
          {
            label: "Mobbing Bildirimi",
            value: mobbingCount,
            icon: ShieldAlert,
            color: "bg-rose-50 text-rose-700",
            href: "/mobbing",
          },
        ]
      : []),
  ];

  const quickLinks = [
    { href: "/haberler", label: "Yeni Haber Yayınla", icon: Newspaper, color: "text-emerald-700 bg-emerald-50" },
    { href: "/bannerlar", label: "Banner Yönetimi", icon: ImageIcon, color: "text-sky-700 bg-sky-50" },
    { href: "/sorular", label: "Gelen Soruları Yanıtla", icon: Inbox, color: "text-amber-700 bg-amber-50" },
    ...(isAdmin
      ? [
          { href: "/kullanicilar", label: "Kullanıcı & Rol Yönetimi", icon: Users, color: "text-blue-700 bg-blue-50" },
          { href: "/odemeler", label: "Ödemeler Dashboard", icon: CreditCard, color: "text-emerald-700 bg-emerald-50" },
          { href: "/ilanlar", label: "Becayiş İlanlarını Yönet", icon: ArrowLeftRight, color: "text-indigo-700 bg-indigo-50" },
          { href: "/tanimlar", label: "Kurum & Ünvan CRUD", icon: Building2, color: "text-slate-700 bg-slate-100" },
          { href: "/sistem", label: "Medya Senkronizasyon", icon: HardDrive, color: "text-purple-700 bg-purple-50" },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-[#0A2540]">
            Hoş Geldiniz
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Tayin Sepeti platformunun güncel özetini ve yönetim kısayollarını buradan takip edebilirsiniz.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Yenile
        </button>
      </div>

      {loading && !summary ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#0A2540]" />
        </div>
      ) : (
        <>
          {/* KPI Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {kpis.map((k) => {
              const Icon = k.icon;
              return (
                <Link
                  key={k.label}
                  href={k.href}
                  className="card-admin p-5 flex items-center justify-between gap-4 hover:border-slate-300 transition-colors"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-500">{k.label}</p>
                    <p className="font-display text-3xl font-extrabold text-[#0A2540] mt-1">
                      {"isRaw" in k && k.isRaw ? k.value : formatNumber(Number(k.value))}
                    </p>
                    {"sub" in k && k.sub && (
                      <p className="text-[11px] font-medium text-slate-400 mt-1">{k.sub}</p>
                    )}
                  </div>
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${k.color}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Quick Actions */}
          <div className="card-admin p-5 sm:p-6 space-y-4">
            <h3 className="font-display text-lg font-extrabold text-[#0A2540]">
              Hızlı İşlemler
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {quickLinks.map((q) => {
                const Icon = q.icon;
                return (
                  <Link
                    key={q.href}
                    href={q.href}
                    className="flex items-center justify-between gap-2 p-3.5 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/30 transition-colors"
                  >
                    <span className="flex items-center gap-2.5 text-sm font-bold text-slate-800">
                      <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${q.color}`}>
                        <Icon className="w-4 h-4" />
                      </span>
                      {q.label}
                    </span>
                    <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </Link>
                );
              })}
              {isAdmin && (
                <a
                  href={PUBLIC_HANGFIRE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 p-3.5 rounded-xl border border-amber-200 bg-amber-50/50 hover:bg-amber-50 transition-colors"
                >
                  <span className="flex items-center gap-2.5 text-sm font-bold text-amber-900">
                    <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-amber-100 text-amber-700">
                      <Clock className="w-4 h-4" />
                    </span>
                    Hangfire Paneli
                  </span>
                  <ExternalLink className="w-4 h-4 text-amber-600 shrink-0" />
                </a>
              )}
            </div>
          </div>

          {/* Two Column Lists */}
          <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-6">
            <div className="card-admin p-5 sm:p-6 space-y-4 overflow-x-auto">
              <h3 className="font-display text-lg font-extrabold text-[#0A2540]">
                Son Onaylanan Eşleşmeler
              </h3>
              {summary?.recentMatches && summary.recentMatches.length > 0 ? (
                <table className="w-full text-sm text-left min-w-[560px]">
                  <thead className="text-xs uppercase text-slate-500 border-b border-slate-100">
                    <tr>
                      <th className="py-2.5 pr-3">Güzergâh</th>
                      <th className="py-2.5 pr-3">Kurum</th>
                      <th className="py-2.5 pr-3">Ünvan</th>
                      <th className="py-2.5">Tarih</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {summary.recentMatches.slice(0, 8).map((m) => (
                      <tr key={m.index} className="hover:bg-slate-50/60">
                        <td className="py-3 pr-3 font-semibold text-[#0A2540]">
                          {m.fromCity} ↔ {m.toCity}
                        </td>
                        <td className="py-3 pr-3 text-slate-600 text-xs">
                          {m.fromSubInstitution}
                        </td>
                        <td className="py-3 pr-3 text-slate-600 text-xs">
                          {m.fromTitle}
                        </td>
                        <td className="py-3 text-slate-500 text-xs whitespace-nowrap">
                          {formatDateTime(m.matchedAtUtc)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="text-sm text-slate-500">Kayıt bulunamadı.</p>
              )}
            </div>

            <div className="card-admin p-5 sm:p-6 space-y-4">
              <h3 className="font-display text-lg font-extrabold text-[#0A2540]">
                En Yoğun İller
              </h3>
              <div className="space-y-2.5">
                {(summary?.topCities ?? []).slice(0, 10).map((c) => (
                  <div
                    key={c.cityName}
                    className="flex items-center justify-between text-sm py-1.5 border-b border-slate-100 last:border-b-0"
                  >
                    <span className="font-semibold text-slate-700">{c.cityName}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-bold">
                      {formatNumber(c.count)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <AdminShell title="Genel Bakış">
      <DashboardContent />
    </AdminShell>
  );
}
