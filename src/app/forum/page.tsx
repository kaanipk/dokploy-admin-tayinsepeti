"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ExternalLink,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { apiClient, PUBLIC_SITE_URL } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { AdminForumStats, ForumComment, ForumTopicListItem } from "@/types/api";

type ForumTab =
  | "pending-topics"
  | "pending-comments"
  | "approved-topics"
  | "approved-comments"
  | "rejected-topics"
  | "rejected-comments";

function getStatusForTab(tab: ForumTab): 0 | 1 | 2 {
  if (tab.startsWith("approved-")) return 1;
  if (tab.startsWith("rejected-")) return 2;
  return 0;
}

function ForumContent() {
  const [stats, setStats] = useState<AdminForumStats | null>(null);
  const [tab, setTab] = useState<ForumTab>("pending-topics");
  const [topics, setTopics] = useState<ForumTopicListItem[]>([]);
  const [comments, setComments] = useState<ForumComment[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const load = useCallback(async () => {
    setLoading(true);
    const sRes = await apiClient.get<AdminForumStats>("/api/v1/admin/forum/stats");
    if (sRes.ok && sRes.data) setStats(sRes.data);

    const status = getStatusForTab(tab);
    if (tab.includes("topics")) {
      const res = await apiClient.get<ForumTopicListItem[]>(
        `/api/v1/admin/forum/topics?status=${status}`
      );
      if (res.ok && res.data) setTopics(res.data);
      else if (!res.ok) setFeedback({ type: "error", text: res.message || "Konular yüklenemedi." });
    } else {
      const res = await apiClient.get<ForumComment[]>(
        `/api/v1/admin/forum/comments?status=${status}`
      );
      if (res.ok && res.data) setComments(res.data);
      else if (!res.ok) setFeedback({ type: "error", text: res.message || "Yorumlar yüklenemedi." });
    }
    setLoading(false);
  }, [tab]);

  useEffect(() => {
    setConfirmDeleteKey(null);
    void load();
  }, [load]);

  async function act(
    key: string,
    path: string,
    successText: string,
    method: "POST" | "DELETE" = "POST"
  ) {
    setFeedback(null);
    setBusyKey(key);
    const res = method === "DELETE" ? await apiClient.del(path) : await apiClient.post(path);
    setBusyKey(null);
    setConfirmDeleteKey(null);

    if (res.ok) {
      setFeedback({ type: "success", text: successText });
      await load();
    } else {
      setFeedback({ type: "error", text: res.message || "İşlem gerçekleştirilemedi." });
    }
  }

  const approvedTopicsCount = stats
    ? Math.max(0, stats.totalTopicsCount - stats.pendingTopicsCount - stats.rejectedTopicsCount)
    : 0;
  const approvedCommentsCount = stats
    ? Math.max(
        0,
        stats.totalCommentsCount - stats.pendingCommentsCount - stats.rejectedCommentsCount
      )
    : 0;

  const isTopicsTab = tab.includes("topics");
  const isPendingTab = tab.startsWith("pending-");
  const isApprovedTab = tab.startsWith("approved-");
  const isRejectedTab = tab.startsWith("rejected-");

  const filteredTopics = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("tr-TR");
    if (!q) return topics;
    return topics.filter(
      (t) =>
        t.title.toLocaleLowerCase("tr-TR").includes(q) ||
        t.contentPreview.toLocaleLowerCase("tr-TR").includes(q) ||
        t.authorDisplayName.toLocaleLowerCase("tr-TR").includes(q)
    );
  }, [topics, search]);

  const filteredComments = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("tr-TR");
    if (!q) return comments;
    return comments.filter(
      (c) =>
        (c.topicTitle ?? "").toLocaleLowerCase("tr-TR").includes(q) ||
        c.content.toLocaleLowerCase("tr-TR").includes(q) ||
        c.authorDisplayName.toLocaleLowerCase("tr-TR").includes(q)
    );
  }, [comments, search]);

  const tabs: { id: ForumTab; label: string; count: number | null; activeClass: string }[] = [
    {
      id: "pending-topics",
      label: "Bekleyen Konular",
      count: stats?.pendingTopicsCount ?? null,
      activeClass: "bg-amber-600 text-white",
    },
    {
      id: "pending-comments",
      label: "Bekleyen Yorumlar",
      count: stats?.pendingCommentsCount ?? null,
      activeClass: "bg-amber-600 text-white",
    },
    {
      id: "approved-topics",
      label: "Onaylı Konular",
      count: stats ? approvedTopicsCount : null,
      activeClass: "bg-emerald-600 text-white",
    },
    {
      id: "approved-comments",
      label: "Onaylı Yorumlar",
      count: stats ? approvedCommentsCount : null,
      activeClass: "bg-emerald-600 text-white",
    },
    {
      id: "rejected-topics",
      label: "Reddedilen Konular",
      count: stats?.rejectedTopicsCount ?? null,
      activeClass: "bg-rose-600 text-white",
    },
    {
      id: "rejected-comments",
      label: "Reddedilen Yorumlar",
      count: stats?.rejectedCommentsCount ?? null,
      activeClass: "bg-rose-600 text-white",
    },
  ];

  return (
    <div className="space-y-6">
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          <div className="card-admin p-4">
            <p className="text-xs text-slate-500">Bekleyen Konu</p>
            <p className="text-2xl font-extrabold text-amber-600 mt-0.5">
              {stats.pendingTopicsCount}
            </p>
          </div>
          <div className="card-admin p-4">
            <p className="text-xs text-slate-500">Bekleyen Yorum</p>
            <p className="text-2xl font-extrabold text-amber-600 mt-0.5">
              {stats.pendingCommentsCount}
            </p>
          </div>
          <div className="card-admin p-4">
            <p className="text-xs text-slate-500">Onaylı Konu</p>
            <p className="text-2xl font-extrabold text-emerald-600 mt-0.5">
              {approvedTopicsCount}
            </p>
          </div>
          <div className="card-admin p-4">
            <p className="text-xs text-slate-500">Onaylı Yorum</p>
            <p className="text-2xl font-extrabold text-emerald-600 mt-0.5">
              {approvedCommentsCount}
            </p>
          </div>
          <div className="card-admin p-4">
            <p className="text-xs text-slate-500">Reddedilen Konu</p>
            <p className="text-2xl font-extrabold text-rose-600 mt-0.5">
              {stats.rejectedTopicsCount}
            </p>
          </div>
          <div className="card-admin p-4">
            <p className="text-xs text-slate-500">Reddedilen Yorum</p>
            <p className="text-2xl font-extrabold text-rose-600 mt-0.5">
              {stats.rejectedCommentsCount}
            </p>
          </div>
        </div>
      )}

      <div className="card-admin p-4 space-y-4">
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                  active
                    ? t.activeClass
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200/80"
                }`}
              >
                <span>{t.label}</span>
                {t.count !== null && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold ${
                      active ? "bg-white/25 text-white" : "bg-white text-slate-600"
                    }`}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isTopicsTab
                  ? "Konu başlığı, içerik veya yazar ara..."
                  : "Konu başlığı, yorum içeriği veya yazar ara..."
              }
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
          <div className="flex gap-2 shrink-0">
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Temizle
              </button>
            )}
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Yenile
            </button>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border text-sm font-medium ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            {feedback.text}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-bold underline cursor-pointer shrink-0"
          >
            Kapat
          </button>
        </div>
      )}

      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#0A2540]" />
        </div>
      ) : isTopicsTab ? (
        <div className="space-y-3">
          {filteredTopics.map((t) => {
            const deleteKey = `dt-${t.id}`;
            const confirmingDelete = confirmDeleteKey === deleteKey;
            return (
              <div
                key={t.id}
                className="card-admin p-5 flex flex-col sm:flex-row justify-between gap-4"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-[#0A2540]">{t.title}</h3>
                    {isApprovedTab && (
                      <a
                        href={`${PUBLIC_SITE_URL}/forum/${t.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                        title="Sitede Görüntüle"
                      >
                        Sitede Aç <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  <p className="text-sm text-slate-600">{t.contentPreview}</p>
                  <p className="text-xs text-slate-400">
                    #{t.id} · {t.authorDisplayName} · {formatDateTime(t.createdAtUtc)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 h-fit">
                  {(isPendingTab || isRejectedTab) && (
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() =>
                        void act(
                          `at-${t.id}`,
                          `/api/v1/admin/forum/topics/${t.id}/approve`,
                          `"${t.title}" konusu onaylandı.`
                        )
                      }
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                      title="Onayla"
                    >
                      <Check className="w-4 h-4" /> Onayla
                    </button>
                  )}
                  {(isPendingTab || isApprovedTab) && (
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() =>
                        void act(
                          `rt-${t.id}`,
                          `/api/v1/admin/forum/topics/${t.id}/reject`,
                          `"${t.title}" konusu reddedildi.`
                        )
                      }
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                      title="Reddet"
                    >
                      <X className="w-4 h-4" /> Reddet
                    </button>
                  )}
                  {confirmingDelete ? (
                    <div className="inline-flex items-center gap-1.5 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1">
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() =>
                          void act(
                            deleteKey,
                            `/api/v1/admin/forum/topics/${t.id}`,
                            `"${t.title}" konusu silindi.`,
                            "DELETE"
                          )
                        }
                        className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        Onayla
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(null)}
                        className="px-2.5 py-1 rounded bg-white border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                      >
                        İptal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() => setConfirmDeleteKey(deleteKey)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer disabled:opacity-50"
                      title="Sil"
                    >
                      <Trash2 className="w-4 h-4" /> Sil
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {filteredTopics.length === 0 && (
            <p className="card-admin p-8 text-center text-sm text-slate-500">
              {search ? "Aramanızla eşleşen konu bulunamadı." : "Bu kategoride kayıt bulunamadı."}
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredComments.map((c) => {
            const deleteKey = `dc-${c.id}`;
            const confirmingDelete = confirmDeleteKey === deleteKey;
            return (
              <div
                key={c.id}
                className="card-admin p-5 flex flex-col sm:flex-row justify-between gap-4"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-bold text-slate-500">{c.topicTitle}</p>
                    <a
                      href={`${PUBLIC_SITE_URL}/forum/${c.topicId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline"
                      title="Konuyu Sitede Aç"
                    >
                      Konuya Git <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <p className="text-sm text-slate-800 whitespace-pre-wrap break-words">
                    {c.content}
                  </p>
                  <p className="text-xs text-slate-400">
                    #{c.id} · {c.authorDisplayName} · {formatDateTime(c.createdAtUtc)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 h-fit">
                  {(isPendingTab || isRejectedTab) && (
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() =>
                        void act(
                          `ac-${c.id}`,
                          `/api/v1/admin/forum/comments/${c.id}/approve`,
                          `#${c.id} numaralı yorum onaylandı.`
                        )
                      }
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                      title="Onayla"
                    >
                      <Check className="w-4 h-4" /> Onayla
                    </button>
                  )}
                  {(isPendingTab || isApprovedTab) && (
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() =>
                        void act(
                          `rc-${c.id}`,
                          `/api/v1/admin/forum/comments/${c.id}/reject`,
                          `#${c.id} numaralı yorum reddedildi.`
                        )
                      }
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                      title="Reddet"
                    >
                      <X className="w-4 h-4" /> Reddet
                    </button>
                  )}
                  {confirmingDelete ? (
                    <div className="inline-flex items-center gap-1.5 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1">
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() =>
                          void act(
                            deleteKey,
                            `/api/v1/admin/forum/comments/${c.id}`,
                            `#${c.id} numaralı yorum silindi.`,
                            "DELETE"
                          )
                        }
                        className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        Onayla
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(null)}
                        className="px-2.5 py-1 rounded bg-white border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                      >
                        İptal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() => setConfirmDeleteKey(deleteKey)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer disabled:opacity-50"
                      title="Sil"
                    >
                      <Trash2 className="w-4 h-4" /> Sil
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {filteredComments.length === 0 && (
            <p className="card-admin p-8 text-center text-sm text-slate-500">
              {search ? "Aramanızla eşleşen yorum bulunamadı." : "Bu kategoride kayıt bulunamadı."}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function ForumPage() {
  return (
    <AdminShell title="Forum Moderasyon" requireAdmin>
      <ForumContent />
    </AdminShell>
  );
}
