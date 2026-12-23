"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Phone, RefreshCw, Search, ShieldAlert, Trash2, User } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { Pagination } from "@/components/Pagination";
import { apiClient } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { AdminMobbingReportItem, PagedResult } from "@/types/api";

const PAGE_SIZE = 20;

function getScoreBadgeClass(score: number) {
  if (score >= 40) return "bg-rose-100 text-rose-800 border-rose-200";
  if (score >= 20) return "bg-amber-100 text-amber-800 border-amber-200";
  return "bg-sky-100 text-sky-800 border-sky-200";
}

function MobbingContent() {
  const [data, setData] = useState<PagedResult<AdminMobbingReportItem> | null>(null);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadReports = useCallback(async (targetPage: number, query: string) => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(targetPage), pageSize: String(PAGE_SIZE) });
    if (query.trim()) params.set("search", query.trim());
    const res = await apiClient.get<PagedResult<AdminMobbingReportItem>>(`/api/v1/admin/mobbing/reports?${params.toString()}`);
    if (res.ok && res.data) setData(res.data);
    else setFeedback({ type: "error", text: res.message || "Mobbing bildirimleri yüklenemedi." });
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadReports(page, searchQuery);
  }, [loadReports, page, searchQuery]);

  const avgScore = useMemo(() => {
    if (!data || data.items.length === 0) return 0;
    return Math.round((data.items.reduce((a, i) => a + i.totalScore, 0) / data.items.length) * 10) / 10;
  }, [data]);

  async function handleDelete(item: AdminMobbingReportItem) {
    setFeedback(null);
    setDeletingId(item.id);
    const res = await apiClient.del(`/api/v1/admin/mobbing/reports/${item.id}`);
    setDeletingId(null);
    setConfirmDeleteId(null);
    if (res.ok) {
      setFeedback({ type: "success", text: `#${item.id} (${item.userFullName}) bildirimi silindi.` });
      if (data && data.items.length === 1 && page > 1) setPage((p) => p - 1);
      else await loadReports(page, searchQuery);
    } else {
      setFeedback({ type: "error", text: res.message || "Bildirim silinemedi." });
    }
  }

  const items = data?.items ?? [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card-admin p-4"><p className="text-xs text-slate-500">Toplam Bildirim</p><p className="text-2xl font-extrabold text-[#0A2540]">{data?.totalCount ?? 0}</p></div>
        <div className="card-admin p-4"><p className="text-xs text-slate-500">Bu Sayfada</p><p className="text-2xl font-extrabold text-rose-600">{items.length}</p></div>
        <div className="card-admin p-4"><p className="text-xs text-slate-500">Ortalama Risk Puanı</p><p className="text-2xl font-extrabold text-amber-600">{avgScore}</p></div>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); setPage(1); setSearchQuery(searchInput.trim()); }}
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
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#0A2540] text-white text-sm font-bold cursor-pointer">Ara</button>
          {searchQuery && (
            <button type="button" onClick={() => { setSearchInput(""); setSearchQuery(""); setPage(1); }} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 cursor-pointer">Temizle</button>
          )}
          <button type="button" onClick={() => void loadReports(page, searchQuery)} className="px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 cursor-pointer"><RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /></button>
        </div>
      </form>

      {feedback && (
        <div className={`flex items-start gap-2.5 p-3.5 rounded-xl border text-sm font-medium ${feedback.type === "success" ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-rose-50 border-rose-200 text-rose-800"}`}>
          {feedback.type === "success" ? <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" /> : <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {loading ? (
        <div className="py-12 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-[#0A2540]" /></div>
      ) : items.length === 0 ? (
        <div className="card-admin p-10 text-center text-slate-500 space-y-2">
          <ShieldAlert className="w-10 h-10 mx-auto text-slate-300" />
          <p className="text-sm font-semibold">Mobbing bildirimi bulunamadı.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const sections = [
              { title: "Yaşanan Durumlar", items: item.experiences, cls: "bg-rose-50 text-rose-800 border-rose-200" },
              { title: "Fail / Kaynak", items: item.perpetrators, cls: "bg-amber-50 text-amber-800 border-amber-200" },
              { title: "Sıklık", items: item.frequencies, cls: "bg-indigo-50 text-indigo-800 border-indigo-200" },
              { title: "Etkiler", items: item.effects, cls: "bg-slate-100 text-slate-800 border-slate-200" },
            ];
            return (
              <article key={item.id} className="card-admin p-5 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg bg-[#0A2540] text-white text-xs font-bold">#{item.id}</span>
                      <span className={`px-2.5 py-0.5 rounded-lg border text-xs font-bold ${getScoreBadgeClass(item.totalScore)}`}>Risk: {item.totalScore}</span>
                      <span className="text-xs text-slate-500">{formatDateTime(item.createdAtUtc)}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-sm">
                      <span className="inline-flex items-center gap-1.5 font-bold text-[#0A2540]"><User className="w-4 h-4 text-slate-400" /> {item.userFullName}</span>
                      {item.userPhoneNumber && <span className="inline-flex items-center gap-1.5 text-slate-600"><Phone className="w-3.5 h-3.5 text-slate-400" /> {item.userPhoneNumber}</span>}
                    </div>
                    <p className="text-sm text-slate-700">
                      <strong>{item.parentInstitutionName}</strong> › {item.subInstitutionName} › {item.institutionName}
                    </p>
                    <div className="flex flex-wrap gap-2 text-xs">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">{item.personelTypeName}</span>
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">{item.titleName}</span>
                    </div>
                  </div>
                  {confirmDeleteId === item.id ? (
                    <div className="flex gap-2 shrink-0">
                      <button type="button" disabled={deletingId === item.id} onClick={() => void handleDelete(item)} className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer">Onayla</button>
                      <button type="button" onClick={() => setConfirmDeleteId(null)} className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer">İptal</button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => setConfirmDeleteId(item.id)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer h-fit shrink-0">
                      <Trash2 className="w-3.5 h-3.5" /> Sil
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                  {sections.map((s) => (
                    <div key={s.title} className="space-y-1.5">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{s.title}</h3>
                      <div className="flex flex-wrap gap-1.5">
                        {s.items.length === 0 ? <span className="text-xs text-slate-400 italic">Yok</span> : s.items.map((o) => (
                          <span key={o.id} className={`px-2.5 py-1 rounded-lg border text-xs font-medium ${s.cls}`}>{o.description}</span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
          {data && <Pagination page={data.page} totalPages={data.totalPages} totalCount={data.totalCount} onPageChange={setPage} />}
        </div>
      )}
    </div>
  );
}

export default function MobbingPage() {
  return (
    <AdminShell title="Mobbing Bildirimleri" requireAdmin>
      <MobbingContent />
    </AdminShell>
  );
}
