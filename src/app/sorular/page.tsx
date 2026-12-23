"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Clock,
  HelpCircle,
  Inbox,
  Loader2,
  Lock,
  MessageSquare,
  RefreshCw,
  Search,
  User,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { apiClient } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { QuestionListItem } from "@/types/api";

type StatusFilter = "all" | "unanswered" | "answered" | "inactive";

function SorularContent() {
  const [items, setItems] = useState<QuestionListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [deactivatingId, setDeactivatingId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await apiClient.get<QuestionListItem[]>("/api/v1/questions/incoming");
    if (res.ok && res.data) setItems(res.data);
    else setFeedback({ type: "error", text: res.message || "Gelen sorular yüklenemedi." });
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleDeactivate(questionId: number) {
    setFeedback(null);
    setDeactivatingId(questionId);
    const res = await apiClient.post(`/api/v1/questions/${questionId}/deactivate`);
    setDeactivatingId(null);
    setConfirmingId(null);
    if (res.ok) {
      setItems((prev) => prev.map((q) => (q.id === questionId ? { ...q, isActive: false } : q)));
      setFeedback({ type: "success", text: "Soru başarıyla pasif yapıldı." });
    } else {
      setFeedback({ type: "error", text: res.message || "Soru pasif yapılamadı." });
    }
  }

  const counts = useMemo(
    () => ({
      total: items.length,
      unanswered: items.filter((q) => !q.isAnswered).length,
      answered: items.filter((q) => q.isAnswered).length,
      inactive: items.filter((q) => !q.isActive).length,
    }),
    [items]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("tr-TR");
    return items.filter((item) => {
      if (filter === "unanswered" && item.isAnswered) return false;
      if (filter === "answered" && !item.isAnswered) return false;
      if (filter === "inactive" && item.isActive) return false;
      if (!q) return true;
      return (
        item.title.toLocaleLowerCase("tr-TR").includes(q) ||
        item.authorName.toLocaleLowerCase("tr-TR").includes(q)
      );
    });
  }, [items, filter, search]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-admin p-4"><p className="text-xs text-slate-500">Toplam</p><p className="text-2xl font-extrabold text-[#0A2540]">{counts.total}</p></div>
        <div className="card-admin p-4"><p className="text-xs text-slate-500">Cevaplanmamış</p><p className="text-2xl font-extrabold text-orange-600">{counts.unanswered}</p></div>
        <div className="card-admin p-4"><p className="text-xs text-slate-500">Cevaplanmış</p><p className="text-2xl font-extrabold text-emerald-600">{counts.answered}</p></div>
        <div className="card-admin p-4"><p className="text-xs text-slate-500">Pasif</p><p className="text-2xl font-extrabold text-slate-500">{counts.inactive}</p></div>
      </div>

      <div className="card-admin p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Başlık veya üye adı ile ara..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ["all", `Tümü (${counts.total})`],
                ["unanswered", `Cevaplanmamış (${counts.unanswered})`],
                ["answered", `Cevaplanmış (${counts.answered})`],
                ["inactive", `Pasif (${counts.inactive})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  filter === key ? "bg-[#0A2540] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {label}
              </button>
            ))}
            <button type="button" onClick={() => void load()} className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer">
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {feedback && (
          <div className={`p-3 rounded-xl border text-sm font-medium ${feedback.type === "success" ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-rose-50 border-rose-200 text-rose-800"}`}>
            {feedback.text}
          </div>
        )}

        {loading ? (
          <div className="py-12 flex justify-center"><Loader2 className="w-7 h-7 animate-spin text-[#0A2540]" /></div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-slate-500 space-y-2">
            <Inbox className="w-10 h-10 mx-auto text-slate-300" />
            <p className="text-sm font-semibold">Gelen soru bulunmuyor.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => (
              <article key={item.id} className="rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-blue-50/40 p-4 flex items-start gap-4 transition-colors">
                <Link href={`/sorular/${item.id}`} className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                  <HelpCircle className="w-5 h-5" />
                </Link>
                <div className="flex-1 min-w-0">
                  <Link href={`/sorular/${item.id}`} className="font-display text-sm font-bold text-[#0A2540] hover:text-blue-700 block">
                    {item.title}
                  </Link>
                  <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {formatDateTime(item.lastActivityAtUtc)}</span>
                    <span className="inline-flex items-center gap-1"><User className="w-3.5 h-3.5" /> {item.authorName}</span>
                    {item.isAnswered ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold"><CheckCircle2 className="w-3 h-3" /> Cevaplanmış</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-50 text-orange-700 font-bold"><AlertCircle className="w-3 h-3" /> Cevaplanmamış</span>
                    )}
                    {!item.isActive && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 font-bold"><Lock className="w-3 h-3" /> Pasif</span>
                    )}
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <Link href={`/sorular/${item.id}`} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A2540] text-white text-xs font-bold">
                      <MessageSquare className="w-3.5 h-3.5" /> Yanıtla / Detay
                    </Link>
                    {item.isActive ? (
                      confirmingId === item.id ? (
                        <div className="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1">
                          <button type="button" disabled={deactivatingId === item.id} onClick={() => void handleDeactivate(item.id)} className="px-2.5 py-1 rounded bg-amber-600 text-white text-[11px] font-bold cursor-pointer">Evet, Pasif Yap</button>
                          <button type="button" onClick={() => setConfirmingId(null)} className="px-2.5 py-1 rounded bg-white border border-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer">İptal</button>
                        </div>
                      ) : (
                        <button type="button" onClick={() => setConfirmingId(item.id)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer">
                          <Ban className="w-3.5 h-3.5" /> Pasif Yap
                        </button>
                      )
                    ) : (
                      <button type="button" disabled className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-200 text-slate-500 text-xs font-bold cursor-not-allowed">
                        <Lock className="w-3.5 h-3.5" /> Pasif
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function SorularPage() {
  return (
    <AdminShell title="Gelen Sorular (Mutemet)">
      <SorularContent />
    </AdminShell>
  );
}
