"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check, Loader2, Trash2, X } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { apiClient } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { AdminForumStats, ForumComment, ForumTopicListItem } from "@/types/api";

function ForumContent() {
  const [stats, setStats] = useState<AdminForumStats | null>(null);
  const [tab, setTab] = useState<"pending-topics" | "pending-comments" | "rejected-topics" | "rejected-comments">("pending-topics");
  const [topics, setTopics] = useState<ForumTopicListItem[]>([]);
  const [comments, setComments] = useState<ForumComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const sRes = await apiClient.get<AdminForumStats>("/api/v1/admin/forum/stats");
    if (sRes.ok && sRes.data) setStats(sRes.data);

    if (tab.includes("topics")) {
      const status = tab === "pending-topics" ? 0 : 2;
      const res = await apiClient.get<ForumTopicListItem[]>(`/api/v1/admin/forum/topics?status=${status}`);
      if (res.ok && res.data) setTopics(res.data);
    } else {
      const status = tab === "pending-comments" ? 0 : 2;
      const res = await apiClient.get<ForumComment[]>(`/api/v1/admin/forum/comments?status=${status}`);
      if (res.ok && res.data) setComments(res.data);
    }
    setLoading(false);
  }, [tab]);

  useEffect(() => {
    void load();
  }, [load]);

  async function act(key: string, path: string, method: "POST" | "DELETE" = "POST") {
    setBusyKey(key);
    if (method === "DELETE") await apiClient.del(path);
    else await apiClient.post(path);
    setBusyKey(null);
    await load();
  }

  return (
    <div className="space-y-6">
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card-admin p-4"><p className="text-xs text-slate-500">Bekleyen Konu</p><p className="text-2xl font-extrabold text-amber-600">{stats.pendingTopicsCount}</p></div>
          <div className="card-admin p-4"><p className="text-xs text-slate-500">Bekleyen Yorum</p><p className="text-2xl font-extrabold text-amber-600">{stats.pendingCommentsCount}</p></div>
          <div className="card-admin p-4"><p className="text-xs text-slate-500">Toplam Konu</p><p className="text-2xl font-extrabold text-[#0A2540]">{stats.totalTopicsCount}</p></div>
          <div className="card-admin p-4"><p className="text-xs text-slate-500">Toplam Yorum</p><p className="text-2xl font-extrabold text-[#0A2540]">{stats.totalCommentsCount}</p></div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["pending-topics", "Bekleyen Konular"],
            ["pending-comments", "Bekleyen Yorumlar"],
            ["rejected-topics", "Reddedilen Konular"],
            ["rejected-comments", "Reddedilen Yorumlar"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-4 py-2 rounded-xl text-sm font-bold cursor-pointer ${
              tab === id ? "bg-[#0A2540] text-white" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-12 flex justify-center"><Loader2 className="w-7 h-7 animate-spin text-[#0A2540]" /></div>
      ) : tab.includes("topics") ? (
        <div className="space-y-3">
          {topics.map((t) => (
            <div key={t.id} className="card-admin p-5 flex flex-col sm:flex-row justify-between gap-4">
              <div className="min-w-0">
                <h3 className="font-bold text-[#0A2540]">{t.title}</h3>
                <p className="text-sm text-slate-600 mt-1">{t.contentPreview}</p>
                <p className="text-xs text-slate-400 mt-1.5">{t.authorDisplayName} · {formatDateTime(t.createdAtUtc)}</p>
              </div>
              <div className="flex gap-2 shrink-0 h-fit">
                <button type="button" disabled={busyKey !== null} onClick={() => void act(`at-${t.id}`, `/api/v1/admin/forum/topics/${t.id}/approve`)} className="p-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer disabled:opacity-50" title="Onayla"><Check className="w-4 h-4" /></button>
                <button type="button" disabled={busyKey !== null} onClick={() => void act(`rt-${t.id}`, `/api/v1/admin/forum/topics/${t.id}/reject`)} className="p-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white cursor-pointer disabled:opacity-50" title="Reddet"><X className="w-4 h-4" /></button>
                <button type="button" disabled={busyKey !== null} onClick={() => void act(`dt-${t.id}`, `/api/v1/admin/forum/topics/${t.id}`, "DELETE")} className="p-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white cursor-pointer disabled:opacity-50" title="Sil"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
          {topics.length === 0 && <p className="card-admin p-8 text-center text-sm text-slate-500">Kayıt bulunamadı.</p>}
        </div>
      ) : (
        <div className="space-y-3">
          {comments.map((c) => (
            <div key={c.id} className="card-admin p-5 flex flex-col sm:flex-row justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-500">{c.topicTitle}</p>
                <p className="text-sm text-slate-800 mt-1">{c.content}</p>
                <p className="text-xs text-slate-400 mt-1.5">{c.authorDisplayName} · {formatDateTime(c.createdAtUtc)}</p>
              </div>
              <div className="flex gap-2 shrink-0 h-fit">
                <button type="button" disabled={busyKey !== null} onClick={() => void act(`ac-${c.id}`, `/api/v1/admin/forum/comments/${c.id}/approve`)} className="p-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer disabled:opacity-50" title="Onayla"><Check className="w-4 h-4" /></button>
                <button type="button" disabled={busyKey !== null} onClick={() => void act(`rc-${c.id}`, `/api/v1/admin/forum/comments/${c.id}/reject`)} className="p-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white cursor-pointer disabled:opacity-50" title="Reddet"><X className="w-4 h-4" /></button>
                <button type="button" disabled={busyKey !== null} onClick={() => void act(`dc-${c.id}`, `/api/v1/admin/forum/comments/${c.id}`, "DELETE")} className="p-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white cursor-pointer disabled:opacity-50" title="Sil"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
          {comments.length === 0 && <p className="card-admin p-8 text-center text-sm text-slate-500">Kayıt bulunamadı.</p>}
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
