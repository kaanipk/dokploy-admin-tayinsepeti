"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Crown,
  Download,
  Loader2,
  RefreshCw,
  Search,
  TrendingUp,
  Wallet,
  XCircle,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { Pagination } from "@/components/Pagination";
import { apiClient } from "@/lib/api";
import { formatDateTime, formatNumber } from "@/lib/format";
import type {
  AdminPaymentListItem,
  AdminPaymentStats,
  PagedResult,
  PaymentProvider,
  PaymentStatus,
} from "@/types/api";

function formatCurrency(val: number): string {
  return `${new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val)} ₺`;
}

function getProviderLabel(provider: PaymentProvider): string {
  switch (provider) {
    case 0:
      return "PayTR";
    case 1:
      return "Apple IAP";
    case 2:
      return "Google Play";
    default:
      return "Diğer";
  }
}

function getProviderBadgeClass(provider: PaymentProvider): string {
  switch (provider) {
    case 0:
      return "bg-blue-50 text-blue-700 border-blue-200";
    case 1:
      return "bg-slate-100 text-slate-800 border-slate-200";
    case 2:
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    default:
      return "bg-slate-50 text-slate-600 border-slate-200";
  }
}

function getStatusInfo(status: PaymentStatus): {
  label: string;
  className: string;
} {
  switch (status) {
    case 2:
      return {
        label: "Başarılı",
        className: "bg-emerald-50 text-emerald-700 border-emerald-200",
      };
    case 1:
      return {
        label: "Başarısız",
        className: "bg-rose-50 text-rose-700 border-rose-200",
      };
    default:
      return {
        label: "Başlatıldı",
        className: "bg-amber-50 text-amber-700 border-amber-200",
      };
  }
}

function csvCell(value: string | number | null | undefined): string {
  const s = value === null || value === undefined ? "" : String(value);
  const escaped = s.replace(/"/g, '""');
  return `"${escaped}"`;
}

function OdemelerContent() {
  const [stats, setStats] = useState<AdminPaymentStats | null>(null);
  const [data, setData] = useState<PagedResult<AdminPaymentListItem> | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingList, setLoadingList] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "2" | "1" | "0">("all");
  const [providerFilter, setProviderFilter] = useState<"all" | "0" | "1" | "2">("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const loadStats = useCallback(async () => {
    setLoadingStats(true);
    const res = await apiClient.get<AdminPaymentStats>("/api/v1/admin/payments/stats");
    if (res.ok && res.data) {
      setStats(res.data);
    }
    setLoadingStats(false);
  }, []);

  const loadList = useCallback(
    async (
      targetPage: number,
      search: string,
      status: string,
      provider: string,
      from: string,
      to: string
    ) => {
      setLoadingList(true);
      setErrorMsg(null);
      const params = new URLSearchParams({
        page: String(targetPage),
        pageSize: "25",
      });
      if (search.trim()) params.set("search", search.trim());
      if (status !== "all") params.set("status", status);
      if (provider !== "all") params.set("provider", provider);
      if (from) params.set("from", `${from}T00:00:00Z`);
      if (to) params.set("to", `${to}T23:59:59Z`);

      const res = await apiClient.get<PagedResult<AdminPaymentListItem>>(
        `/api/v1/admin/payments?${params.toString()}`
      );
      if (res.ok && res.data) {
        setData(res.data);
      } else {
        setErrorMsg(res.message || "Ödeme kayıtları yüklenemedi.");
      }
      setLoadingList(false);
    },
    []
  );

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  useEffect(() => {
    void loadList(page, searchQuery, statusFilter, providerFilter, fromDate, toDate);
  }, [loadList, page, searchQuery, statusFilter, providerFilter, fromDate, toDate]);

  function handleRefreshAll() {
    void loadStats();
    void loadList(page, searchQuery, statusFilter, providerFilter, fromDate, toDate);
  }

  function handleResetFilters() {
    setSearchInput("");
    setSearchQuery("");
    setStatusFilter("all");
    setProviderFilter("all");
    setFromDate("");
    setToDate("");
    setPage(1);
  }

  function handleExportCsv() {
    if (!data || data.items.length === 0) return;
    const headers = [
      "ID",
      "İşlem No",
      "Ad Soyad",
      "E-posta",
      "Telefon",
      "Tutar",
      "Para Birimi",
      "Sağlayıcı",
      "Durum",
      "Hata Nedeni",
      "Ödeme Tarihi",
      "Bitiş Tarihi",
    ];
    const rows = data.items.map((item) => [
      csvCell(item.id),
      csvCell(item.externalTransactionId ?? ""),
      csvCell(item.userFullName),
      csvCell(item.userEmail),
      csvCell(item.userPhoneNumber ?? ""),
      csvCell(item.amount.toFixed(2).replace(".", ",")),
      csvCell(item.currency ?? "TL"),
      csvCell(getProviderLabel(item.provider)),
      csvCell(getStatusInfo(item.status).label),
      csvCell(item.failedReasonMessage ?? ""),
      csvCell(formatDateTime(item.createdAtUtc)),
      csvCell(item.expiresAtUtc ? formatDateTime(item.expiresAtUtc) : ""),
    ]);
    const csv = "\uFEFF" + [headers.map(csvCell).join(";"), ...rows.map((r) => r.join(";"))].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `tayinsepeti-odemeler-sayfa-${page}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  const maxMonthlyRevenue = Math.max(
    ...(stats?.monthlyTrend.map((m) => m.revenue) ?? [0]),
    1
  );

  const hasFilters =
    Boolean(searchQuery) ||
    statusFilter !== "all" ||
    providerFilter !== "all" ||
    Boolean(fromDate) ||
    Boolean(toDate);

  const nowMs = Date.now();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-[#0A2540]">
            Ödemeler Dashboard
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Tüm ödemeler en yeniden eskiye (<strong>DESC</strong>) sıralanır.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!data || data.items.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            CSV İndir
          </button>
          <button
            type="button"
            onClick={handleRefreshAll}
            disabled={loadingStats || loadingList}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0A2540] hover:bg-[#0F3256] text-xs font-bold text-white cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingStats || loadingList ? "animate-spin" : ""}`} />
            Yenile
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <div className="card-admin p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-slate-500">Bugünkü Gelir</p>
            <p className="font-display text-2xl font-extrabold text-[#0A2540] mt-1">
              {loadingStats ? "..." : formatCurrency(stats?.todayRevenue ?? 0)}
            </p>
            <p className="text-[11px] font-medium text-slate-400 mt-1">
              {formatNumber(stats?.todaySuccessCount ?? 0)} başarılı işlem
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Wallet className="w-6 h-6" />
          </div>
        </div>

        <div className="card-admin p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-slate-500">Bu Ay Gelir</p>
            <p className="font-display text-2xl font-extrabold text-[#0A2540] mt-1">
              {loadingStats ? "..." : formatCurrency(stats?.thisMonthRevenue ?? 0)}
            </p>
            <p className="text-[11px] font-medium text-slate-400 mt-1">
              {formatNumber(stats?.thisMonthSuccessCount ?? 0)} başarılı işlem
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <Calendar className="w-6 h-6" />
          </div>
        </div>

        <div className="card-admin p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-slate-500">Son 30 Gün Gelir</p>
            <p className="font-display text-2xl font-extrabold text-[#0A2540] mt-1">
              {loadingStats ? "..." : formatCurrency(stats?.last30DaysRevenue ?? 0)}
            </p>
            <p className="text-[11px] font-medium text-slate-400 mt-1">
              {formatNumber(stats?.last30DaysSuccessCount ?? 0)} başarılı işlem
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        <div className="card-admin p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-slate-500">Toplam Gelir</p>
            <p className="font-display text-2xl font-extrabold text-[#0A2540] mt-1">
              {loadingStats ? "..." : formatCurrency(stats?.totalRevenue ?? 0)}
            </p>
            <p className="text-[11px] font-medium text-slate-400 mt-1">
              {formatNumber(stats?.successCount ?? 0)} başarılı ödeme
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
            <CreditCard className="w-6 h-6" />
          </div>
        </div>

        <div className="card-admin p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-slate-500">Aktif Abonelik</p>
            <p className="font-display text-2xl font-extrabold text-[#0A2540] mt-1">
              {loadingStats ? "..." : formatNumber(stats?.activeSubscriptionsCount ?? 0)}
            </p>
            <p className="text-[11px] font-medium text-slate-400 mt-1">
              Süresi devam eden tekil kullanıcı
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Crown className="w-6 h-6" />
          </div>
        </div>

        <div className="card-admin p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-slate-500">İşlem Dağılımı</p>
            <p className="font-display text-2xl font-extrabold text-[#0A2540] mt-1">
              {loadingStats ? "..." : formatNumber(stats?.totalPayments ?? 0)}
            </p>
            <div className="flex flex-wrap gap-2 mt-1 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-0.5 text-emerald-700">
                <CheckCircle2 className="w-3 h-3" /> {formatNumber(stats?.successCount ?? 0)}
              </span>
              <span className="inline-flex items-center gap-0.5 text-rose-700">
                <XCircle className="w-3 h-3" /> {formatNumber(stats?.failedCount ?? 0)}
              </span>
              <span className="inline-flex items-center gap-0.5 text-amber-700">
                <Clock className="w-3 h-3" /> {formatNumber(stats?.createdCount ?? 0)}
              </span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <CreditCard className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* 12-Month Revenue Chart */}
      <div className="card-admin p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-extrabold text-[#0A2540]">
              Son 12 Ay Gelir Trendi
            </h3>
            <p className="text-xs text-slate-500">
              Başarılı ödemelerin aylık toplam tutarı ve işlem adedi (Türkiye saati).
            </p>
          </div>
        </div>

        {loadingStats || !stats ? (
          <div className="h-48 flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#0A2540]" />
          </div>
        ) : (
          <div className="overflow-x-auto pb-2">
            <div className="grid grid-cols-12 gap-2 sm:gap-3 items-end h-56 min-w-[680px] pt-8 px-1">
              {stats.monthlyTrend.map((m) => {
                const pct = m.revenue > 0 ? Math.max(6, Math.round((m.revenue / maxMonthlyRevenue) * 100)) : 2;
                return (
                  <div
                    key={m.monthKey}
                    className="flex flex-col items-center justify-end h-full group"
                    title={`${m.label}: ${formatCurrency(m.revenue)} (${m.successCount} işlem)`}
                  >
                    <div className="text-[10px] font-bold text-slate-500 mb-1 opacity-80 group-hover:opacity-100 group-hover:text-[#0A2540] text-center leading-tight">
                      {m.successCount > 0 ? (
                        <>
                          <span className="block">{Math.round(m.revenue).toLocaleString("tr-TR")}₺</span>
                          <span className="text-[9px] text-slate-400 font-semibold">{m.successCount} ad.</span>
                        </>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </div>
                    <div className="w-full flex items-end justify-center flex-1">
                      <div
                        className={`w-full max-w-[38px] rounded-t-lg transition-all ${
                          m.revenue > 0
                            ? "bg-gradient-to-t from-[#0A2540] to-blue-600 group-hover:from-blue-700 group-hover:to-emerald-500"
                            : "bg-slate-100"
                        }`}
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                    <span className="mt-2 text-[11px] font-semibold text-slate-600 whitespace-nowrap">
                      {m.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="card-admin p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { value: "all", label: "Tümü" },
            { value: "2", label: "Başarılı" },
            { value: "1", label: "Başarısız" },
            { value: "0", label: "Başlatıldı" },
          ].map((pill) => {
            const active = statusFilter === pill.value;
            return (
              <button
                key={pill.value}
                type="button"
                onClick={() => {
                  setStatusFilter(pill.value as "all" | "2" | "1" | "0");
                  setPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  active
                    ? "bg-[#0A2540] text-white border-[#0A2540]"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSearchQuery(searchInput.trim());
          }}
          className="grid grid-cols-1 md:grid-cols-12 gap-3"
        >
          <div className="relative md:col-span-4">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Ad, soyad, e-posta, telefon veya işlem no ara..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <select
            value={providerFilter}
            onChange={(e) => {
              setProviderFilter(e.target.value as "all" | "0" | "1" | "2");
              setPage(1);
            }}
            className="md:col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="all">Tüm Sağlayıcılar</option>
            <option value="0">PayTR</option>
            <option value="1">Apple IAP</option>
            <option value="2">Google Play</option>
          </select>

          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            className="md:col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-sm"
            aria-label="Başlangıç tarihi"
          />

          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            className="md:col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-sm"
            aria-label="Bitiş tarihi"
          />

          <div className="md:col-span-2 flex gap-2">
            <button
              type="submit"
              className="flex-1 px-3 py-2 rounded-xl bg-[#0A2540] text-white text-sm font-bold cursor-pointer"
            >
              Ara
            </button>
            {hasFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 cursor-pointer"
              >
                Temizle
              </button>
            )}
          </div>
        </form>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl border bg-rose-50 border-rose-200 text-rose-800 text-sm font-medium">
          {errorMsg}
        </div>
      )}

      {/* Payments Table (DESC) */}
      <div className="card-admin p-5 space-y-4">
        <div className="overflow-x-auto">
          {loadingList ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-[#0A2540]" />
            </div>
          ) : !data || data.items.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              Seçili kriterlere uygun ödeme kaydı bulunamadı.
            </p>
          ) : (
            <table className="w-full text-sm text-left min-w-[920px]">
              <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3 pr-3">#ID / İşlem</th>
                  <th className="py-3 pr-3">Kullanıcı</th>
                  <th className="py-3 pr-3">Tutar</th>
                  <th className="py-3 pr-3">Sağlayıcı</th>
                  <th className="py-3 pr-3">Durum</th>
                  <th className="py-3 pr-3">Ödeme Tarihi (DESC)</th>
                  <th className="py-3">Bitiş Tarihi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((p) => {
                  const statusInfo = getStatusInfo(p.status);
                  const expiresMs = p.expiresAtUtc ? new Date(p.expiresAtUtc).getTime() : null;
                  const isActiveSub = p.status === 2 && expiresMs !== null && expiresMs > nowMs;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 align-top">
                      <td className="py-3 pr-3 whitespace-nowrap">
                        <span className="font-bold text-[#0A2540]">#{p.id}</span>
                        {p.externalTransactionId && (
                          <span className="block text-[11px] text-slate-400 font-mono">
                            {p.externalTransactionId}
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-3">
                        <span className="font-bold text-slate-900 block">
                          {p.userFullName || "-"}
                        </span>
                        <span className="text-xs text-slate-500 block">
                          {p.userPhoneNumber ? `${p.userPhoneNumber} · ` : ""}
                          {p.userEmail}
                        </span>
                      </td>
                      <td className="py-3 pr-3 whitespace-nowrap font-extrabold text-[#0A2540]">
                        {formatCurrency(p.amount)}
                      </td>
                      <td className="py-3 pr-3 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${getProviderBadgeClass(
                            p.provider
                          )}`}
                        >
                          {getProviderLabel(p.provider)}
                        </span>
                      </td>
                      <td className="py-3 pr-3">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${statusInfo.className}`}
                        >
                          {statusInfo.label}
                        </span>
                        {p.status === 1 && p.failedReasonMessage && (
                          <span className="block text-[11px] text-rose-600 mt-1 max-w-[240px] leading-snug">
                            {p.failedReasonMessage}
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-3 text-xs text-slate-600 whitespace-nowrap">
                        {formatDateTime(p.createdAtUtc)}
                      </td>
                      <td className="py-3 text-xs whitespace-nowrap">
                        {p.expiresAtUtc ? (
                          <div>
                            <span className="text-slate-600 block">
                              {formatDateTime(p.expiresAtUtc)}
                            </span>
                            {p.status === 2 && (
                              <span
                                className={`text-[10px] font-bold ${
                                  isActiveSub ? "text-emerald-600" : "text-slate-400"
                                }`}
                              >
                                {isActiveSub ? "Aktif" : "Süresi doldu"}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        {data && (
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            totalCount={data.totalCount}
            onPageChange={setPage}
          />
        )}
      </div>
    </div>
  );
}

export default function OdemelerPage() {
  return (
    <AdminShell title="Ödemeler Dashboard" requireAdmin>
      <OdemelerContent />
    </AdminShell>
  );
}
