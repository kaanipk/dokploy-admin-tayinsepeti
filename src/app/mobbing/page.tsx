"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Download,
  List,
  Loader2,
  Phone,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  Trophy,
  User,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { Pagination } from "@/components/Pagination";
import { apiClient } from "@/lib/api";
import { formatDateTime, formatNumber } from "@/lib/format";
import type {
  AdminMobbingReportItem,
  AdminMobbingStats,
  MobbingBreakdownItem,
  PagedResult,
} from "@/types/api";

const PAGE_SIZE = 20;

type MobbingTab = "stats" | "top100" | "reports";

function getScoreBadgeClass(score: number) {
  if (score >= 40) return "bg-rose-100 text-rose-800 border-rose-200";
  if (score >= 20) return "bg-amber-100 text-amber-800 border-amber-200";
  return "bg-sky-100 text-sky-800 border-sky-200";
}

function BreakdownCard({
  title,
  items,
  barClass,
}: {
  title: string;
  items: MobbingBreakdownItem[];
  barClass: string;
}) {
  const maxCount = items.reduce((m, x) => Math.max(m, x.count), 1);
  return (
    <div className="card-admin p-5 space-y-3.5">
      <h3 className="font-display text-sm font-extrabold text-[#0A2540]">{title}</h3>
      {items.length === 0 ? (
        <p className="text-xs text-slate-400">Henüz veri bulunmuyor.</p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const widthPct = Math.max(4, Math.round((item.count / maxCount) * 100));
            return (
              <div key={item.label} className="space-y-1">
                <div className="flex items-start justify-between gap-3 text-xs">
                  <span className="font-semibold text-slate-700 leading-snug">{item.label}</span>
                  <span className="text-slate-500 whitespace-nowrap shrink-0">
                    <strong className="text-[#0A2540]">{item.count}</strong> (%{item.percentage}) ·
                    ort. {item.averageScore}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${barClass}`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function MobbingContent() {
  const [tab, setTab] = useState<MobbingTab>("stats");

  // Stats state
  const [stats, setStats] = useState<AdminMobbingStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [topSearch, setTopSearch] = useState("");

  // Reports list state
  const [data, setData] = useState<PagedResult<AdminMobbingReportItem> | null>(null);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    const res = await apiClient.get<AdminMobbingStats>("/api/v1/admin/mobbing/stats");
    if (res.ok && res.data) setStats(res.data);
    else setFeedback({ type: "error", text: res.message || "Mobbing istatistikleri yüklenemedi." });
    setStatsLoading(false);
  }, []);

  const loadReports = useCallback(async (targetPage: number, query: string) => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(targetPage), pageSize: String(PAGE_SIZE) });
    if (query.trim()) params.set("search", query.trim());
    const res = await apiClient.get<PagedResult<AdminMobbingReportItem>>(
      `/api/v1/admin/mobbing/reports?${params.toString()}`
    );
    if (res.ok && res.data) setData(res.data);
    else setFeedback({ type: "error", text: res.message || "Mobbing bildirimleri yüklenemedi." });
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  useEffect(() => {
    if (tab === "reports") {
      void loadReports(page, searchQuery);
    }
  }, [tab, loadReports, page, searchQuery]);

  async function handleDelete(item: AdminMobbingReportItem) {
    setFeedback(null);
    setDeletingId(item.id);
    const res = await apiClient.del(`/api/v1/admin/mobbing/reports/${item.id}`);
    setDeletingId(null);
    setConfirmDeleteId(null);
    if (res.ok) {
      setFeedback({ type: "success", text: `#${item.id} (${item.userFullName}) bildirimi silindi.` });
      void loadStats();
      if (data && data.items.length === 1 && page > 1) setPage((p) => p - 1);
      else await loadReports(page, searchQuery);
    } else {
      setFeedback({ type: "error", text: res.message || "Bildirim silinemedi." });
    }
  }

  const filteredTop100 = useMemo(() => {
    const list = stats?.topInstitutions ?? [];
    const q = topSearch.trim().toLocaleLowerCase("tr-TR");
    if (!q) return list;
    return list.filter(
      (i) =>
        i.institutionName.toLocaleLowerCase("tr-TR").includes(q) ||
        i.subInstitutionName.toLocaleLowerCase("tr-TR").includes(q) ||
        i.parentInstitutionName.toLocaleLowerCase("tr-TR").includes(q) ||
        i.cityName.toLocaleLowerCase("tr-TR").includes(q)
    );
  }, [stats, topSearch]);

  function handleExportCsv() {
    if (!stats || stats.topInstitutions.length === 0) return;
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const headers = [
      "Sıra",
      "Üst Kurum",
      "Alt Kurum",
      "Kurum",
      "İl",
      "Bildirim Sayısı",
      "Toplam Puan",
      "Ortalama Risk",
      "Max Puan",
    ];
    const rows = filteredTop100.map((r) => [
      r.rank,
      r.parentInstitutionName,
      r.subInstitutionName,
      r.institutionName,
      r.cityName,
      r.reportCount,
      r.totalScore,
      r.averageScore,
      r.maxScore,
    ]);
    const csv = "\uFEFF" + [headers, ...rows].map((row) => row.map(esc).join(";")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "mobbing-top-100.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const items = data?.items ?? [];

  return (
    <div className="space-y-6">
      {/* Tab Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab("stats")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer ${
              tab === "stats"
                ? "bg-[#0A2540] text-white"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            <BarChart3 className="w-4 h-4" /> İstatistikler
          </button>
          <button
            type="button"
            onClick={() => setTab("top100")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer ${
              tab === "top100"
                ? "bg-rose-600 text-white"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Trophy className="w-4 h-4" /> Top 100 Kurum
            {stats && (
              <span className="px-1.5 py-0.5 rounded-md bg-white/20 text-[11px] font-bold">
                {stats.topInstitutions.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab("reports")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer ${
              tab === "reports"
                ? "bg-[#0A2540] text-white"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            <List className="w-4 h-4" /> Tüm Bildirimler
            {stats && (
              <span className="px-1.5 py-0.5 rounded-md bg-slate-200/80 text-slate-700 text-[11px] font-bold">
                {stats.totalReports}
              </span>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            void loadStats();
            if (tab === "reports") void loadReports(page, searchQuery);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${statsLoading || loading ? "animate-spin" : ""}`} />
          Yenile
        </button>
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2.5 p-3.5 rounded-xl border text-sm font-medium ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* KPI Cards (Always visible when stats loaded) */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          <div className="card-admin p-4">
            <p className="text-xs text-slate-500">Toplam Bildirim</p>
            <p className="text-2xl font-extrabold text-[#0A2540] mt-0.5">
              {formatNumber(stats.totalReports)}
            </p>
          </div>
          <div className="card-admin p-4">
            <p className="text-xs text-slate-500">Benzersiz Kurum</p>
            <p className="text-2xl font-extrabold text-blue-700 mt-0.5">
              {formatNumber(stats.uniqueInstitutionsCount)}
            </p>
          </div>
          <div className="card-admin p-4">
            <p className="text-xs text-slate-500">Ortalama Risk</p>
            <p className="text-2xl font-extrabold text-amber-600 mt-0.5">{stats.averageScore}</p>
          </div>
          <div className="card-admin p-4">
            <p className="text-xs text-slate-500">En Yüksek Risk</p>
            <p className="text-2xl font-extrabold text-rose-600 mt-0.5">{stats.maxScore}</p>
          </div>
          <div className="card-admin p-4">
            <p className="text-xs text-slate-500">Yüksek Risk (40+)</p>
            <p className="text-2xl font-extrabold text-rose-700 mt-0.5">
              {formatNumber(stats.highRiskCount)}
            </p>
          </div>
          <div className="card-admin p-4">
            <p className="text-xs text-slate-500">Son 30 Gün</p>
            <p className="text-2xl font-extrabold text-emerald-700 mt-0.5">
              {formatNumber(stats.last30DaysCount)}
            </p>
          </div>
        </div>
      )}

      {/* TAB 1: Statistics */}
      {tab === "stats" &&
        (statsLoading && !stats ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#0A2540]" />
          </div>
        ) : stats && stats.totalReports > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <BreakdownCard
              title="Üst Kurum / Bakanlık Dağılımı"
              items={stats.byParentInstitution}
              barClass="bg-[#0A2540]"
            />
            <BreakdownCard
              title="İl Dağılımı (İlk 20)"
              items={stats.byCity}
              barClass="bg-blue-600"
            />
            <BreakdownCard
              title="Alt Kurum Dağılımı"
              items={stats.bySubInstitution}
              barClass="bg-indigo-600"
            />
            <BreakdownCard
              title="Personel Türü & Ünvan (İlk 15)"
              items={[...stats.byPersonelType, ...stats.byTitle.slice(0, 10)]}
              barClass="bg-sky-600"
            />
            <BreakdownCard
              title="En Sık Yaşanan Durumlar"
              items={stats.topExperiences}
              barClass="bg-rose-600"
            />
            <BreakdownCard
              title="Fail / Kaynak Dağılımı"
              items={stats.topPerpetrators}
              barClass="bg-amber-500"
            />
            <BreakdownCard
              title="Maruziyet Sıklığı"
              items={stats.topFrequencies}
              barClass="bg-violet-600"
            />
            <BreakdownCard
              title="Bildirilen Etkiler"
              items={stats.topEffects}
              barClass="bg-slate-600"
            />
          </div>
        ) : (
          <div className="card-admin p-12 text-center text-slate-500">
            <ShieldAlert className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            <p className="text-sm font-semibold">Henüz istatistik oluşturacak bildirim yok.</p>
          </div>
        ))}

      {/* TAB 2: Top 100 Institutions */}
      {tab === "top100" && (
        <div className="card-admin p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={topSearch}
                onChange={(e) => setTopSearch(e.target.value)}
                placeholder="Kurum, bakanlık veya il ara..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredTop100.length === 0}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" /> CSV İndir (Excel)
            </button>
          </div>

          <div className="overflow-x-auto">
            {statsLoading && !stats ? (
              <div className="py-12 flex justify-center">
                <Loader2 className="w-7 h-7 animate-spin text-[#0A2540]" />
              </div>
            ) : filteredTop100.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">
                Listelenecek kurum bulunamadı.
              </p>
            ) : (
              <table className="w-full text-sm text-left min-w-[780px]">
                <thead className="text-xs uppercase text-slate-500 border-b border-slate-200 bg-slate-50">
                  <tr>
                    <th className="py-3 px-3 w-16">Sıra</th>
                    <th className="py-3 px-3">Kurum Adı</th>
                    <th className="py-3 px-3">Bakanlık / Alt Kurum</th>
                    <th className="py-3 px-3">İl</th>
                    <th className="py-3 px-3 text-right">Bildirim</th>
                    <th className="py-3 px-3 text-right">Toplam Puan</th>
                    <th className="py-3 px-3 text-right">Ort. Risk</th>
                    <th className="py-3 px-3 text-right">Max</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTop100.map((inst) => {
                    const rankClass =
                      inst.rank === 1
                        ? "bg-amber-400 text-amber-950"
                        : inst.rank === 2
                        ? "bg-slate-300 text-slate-900"
                        : inst.rank === 3
                        ? "bg-orange-300 text-orange-950"
                        : "bg-slate-100 text-slate-700";
                    return (
                      <tr key={inst.institutionId} className="hover:bg-slate-50/70">
                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex items-center justify-center w-7 h-7 rounded-lg text-xs font-extrabold ${rankClass}`}
                          >
                            {inst.rank}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-bold text-[#0A2540]">
                          {inst.institutionName}
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-600">
                          <p className="font-semibold text-slate-700">
                            {inst.parentInstitutionName}
                          </p>
                          <p>{inst.subInstitutionName}</p>
                        </td>
                        <td className="py-3 px-3 text-xs font-semibold text-slate-700">
                          {inst.cityName}
                        </td>
                        <td className="py-3 px-3 text-right font-extrabold text-rose-700">
                          {inst.reportCount}
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-[#0A2540]">
                          {inst.totalScore}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full border text-xs font-bold ${getScoreBadgeClass(
                              inst.averageScore
                            )}`}
                          >
                            {inst.averageScore}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right text-xs font-semibold text-slate-600">
                          {inst.maxScore}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: All Reports */}
      {tab === "reports" && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setSearchQuery(searchInput.trim());
            }}
            className="card-admin p-4 flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Ad, soyad, telefon, kurum veya ünvan ara..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#0A2540] text-white text-sm font-bold cursor-pointer"
              >
                Ara
              </button>
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setSearchQuery("");
                    setPage(1);
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 cursor-pointer"
                >
                  Temizle
                </button>
              )}
            </div>
          </form>

          {loading ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-[#0A2540]" />
            </div>
          ) : items.length === 0 ? (
            <div className="card-admin p-10 text-center text-slate-500 space-y-2">
              <ShieldAlert className="w-10 h-10 mx-auto text-slate-300" />
              <p className="text-sm font-semibold">Mobbing bildirimi bulunamadı.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => {
                const sections = [
                  {
                    title: "Yaşanan Durumlar",
                    items: item.experiences,
                    cls: "bg-rose-50 text-rose-800 border-rose-200",
                  },
                  {
                    title: "Fail / Kaynak",
                    items: item.perpetrators,
                    cls: "bg-amber-50 text-amber-800 border-amber-200",
                  },
                  {
                    title: "Sıklık",
                    items: item.frequencies,
                    cls: "bg-indigo-50 text-indigo-800 border-indigo-200",
                  },
                  {
                    title: "Etkiler",
                    items: item.effects,
                    cls: "bg-slate-100 text-slate-800 border-slate-200",
                  },
                ];
                return (
                  <article key={item.id} className="card-admin p-5 space-y-4">
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-lg bg-[#0A2540] text-white text-xs font-bold">
                            #{item.id}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-lg border text-xs font-bold ${getScoreBadgeClass(
                              item.totalScore
                            )}`}
                          >
                            Risk: {item.totalScore}
                          </span>
                          <span className="text-xs text-slate-500">
                            {formatDateTime(item.createdAtUtc)}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-4 text-sm">
                          <span className="inline-flex items-center gap-1.5 font-bold text-[#0A2540]">
                            <User className="w-4 h-4 text-slate-400" /> {item.userFullName}
                          </span>
                          {item.userPhoneNumber && (
                            <span className="inline-flex items-center gap-1.5 text-slate-600">
                              <Phone className="w-3.5 h-3.5 text-slate-400" />{" "}
                              {item.userPhoneNumber}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-slate-700">
                          <strong>{item.parentInstitutionName}</strong> › {item.subInstitutionName}{" "}
                          › {item.institutionName}
                        </p>
                        <div className="flex flex-wrap gap-2 text-xs">
                          <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
                            {item.personelTypeName}
                          </span>
                          <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
                            {item.titleName}
                          </span>
                        </div>
                      </div>
                      {confirmDeleteId === item.id ? (
                        <div className="flex gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={deletingId === item.id}
                            onClick={() => void handleDelete(item)}
                            className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
                          >
                            Onayla
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
                          >
                            İptal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer h-fit shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Sil
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                      {sections.map((s) => (
                        <div key={s.title} className="space-y-1.5">
                          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            {s.title}
                          </h3>
                          <div className="flex flex-wrap gap-1.5">
                            {s.items.length === 0 ? (
                              <span className="text-xs text-slate-400 italic">Yok</span>
                            ) : (
                              s.items.map((o) => (
                                <span
                                  key={o.id}
                                  className={`px-2.5 py-1 rounded-lg border text-xs font-medium ${s.cls}`}
                                >
                                  {o.description}
                                </span>
                              ))
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </article>
                );
              })}
              {data && (
                <Pagination
                  page={data.page}
                  totalPages={data.totalPages}
                  totalCount={data.totalCount}
                  onPageChange={setPage}
                />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function MobbingPage() {
  return (
    <AdminShell title="Mobbing İstatistikleri & Yönetimi" requireAdmin>
      <MobbingContent />
    </AdminShell>
  );
}
