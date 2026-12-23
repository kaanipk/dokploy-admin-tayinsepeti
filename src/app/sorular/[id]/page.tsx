"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertCircle, ArrowLeft, Ban, Loader2, Lock, Send, ShieldCheck, User } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { apiClient } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { QuestionDetail } from "@/types/api";

function SoruDetailContent() {
  const params = useParams();
  const qid = Number(params.id);
  const [detail, setDetail] = useState<QuestionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [msgText, setMsgText] = useState("");
  const [sending, setSending] = useState(false);
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const [deactivating, setDeactivating] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    if (!Number.isFinite(qid) || qid <= 0) return;
    setLoading(true);
    const res = await apiClient.get<QuestionDetail>(`/api/v1/questions/${qid}`);
    if (res.ok && res.data) setDetail(res.data);
    setLoading(false);
  }, [qid]);

  useEffect(() => {
    void load();
  }, [load]);

  async function sendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!msgText.trim()) return;
    setErr("");
    setSending(true);
    const res = await apiClient.post(`/api/v1/questions/${qid}/messages`, { description: msgText.trim() });
    setSending(false);
    if (res.ok) {
      setMsgText("");
      await load();
    } else {
      setErr(res.message || "Mesaj gönderilemedi.");
    }
  }

  async function deactivate() {
    setErr("");
    setDeactivating(true);
    const res = await apiClient.post(`/api/v1/questions/${qid}/deactivate`);
    setDeactivating(false);
    setConfirmDeactivate(false);
    if (res.ok) await load();
    else setErr(res.message || "Soru pasif yapılamadı.");
  }

  return (
    <div className="max-w-4xl space-y-5">
      <Link href="/sorular" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#0A2540]">
        <ArrowLeft className="w-4 h-4" /> Gelen Sorulara Dön
      </Link>

      {loading ? (
        <div className="py-12 flex justify-center"><Loader2 className="w-7 h-7 animate-spin text-[#0A2540]" /></div>
      ) : !detail ? (
        <div className="card-admin p-10 text-center text-sm text-slate-500">Soru bulunamadı.</div>
      ) : (
        <>
          <div className="card-admin p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-extrabold text-[#0A2540]">{detail.title}</h2>
              <p className="text-xs text-slate-500 mt-1">{formatDateTime(detail.createdAtUtc)}</p>
            </div>
            {detail.isActive ? (
              confirmDeactivate ? (
                <div className="inline-flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 shrink-0">
                  <button type="button" disabled={deactivating} onClick={() => void deactivate()} className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-bold cursor-pointer">Evet, Pasif Yap</button>
                  <button type="button" onClick={() => setConfirmDeactivate(false)} className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer">İptal</button>
                </div>
              ) : (
                <button type="button" onClick={() => setConfirmDeactivate(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer shrink-0 w-fit">
                  <Ban className="w-3.5 h-3.5" /> Pasif Yap
                </button>
              )
            ) : (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-slate-200 text-slate-600 text-xs font-bold w-fit shrink-0">
                <Lock className="w-3.5 h-3.5" /> Pasif
              </span>
            )}
          </div>

          {!detail.isActive && (
            <div className="flex items-start gap-2.5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span><strong>Uyarı!</strong> Bu soru pasif durumda. Yanıt veremezsiniz.</span>
            </div>
          )}

          {err && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">{err}</div>}

          <div className="card-admin p-5 space-y-4">
            <div className="flex flex-col gap-4">
              {detail.messages.map((m) => (
                <div key={m.id} className={`flex gap-3 max-w-[90%] sm:max-w-[82%] ${m.isAnswer ? "self-end flex-row-reverse" : "self-start"}`}>
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${m.isAnswer ? "bg-emerald-50 text-emerald-700" : "bg-blue-50 text-blue-600"}`}>
                    {m.isAnswer ? <ShieldCheck className="w-4 h-4" /> : <User className="w-4 h-4" />}
                  </div>
                  <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${m.isAnswer ? "bg-emerald-50 border border-emerald-100 text-slate-900" : "bg-slate-100 border border-slate-200 text-slate-900"}`}>
                    <div className={`flex items-center gap-1.5 mb-1 text-xs font-bold ${m.isAnswer ? "justify-end text-emerald-700" : "text-slate-500"}`}>
                      <span>{m.senderName}</span><span>·</span><span>{formatDateTime(m.createdAtUtc)}</span>
                    </div>
                    <p className="whitespace-pre-wrap break-words">{m.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {detail.isActive && (
            <form onSubmit={sendReply} className="card-admin p-5 space-y-3">
              <label className="block text-sm font-bold text-[#0A2540]">Mutemet Yanıtınız</label>
              <textarea
                rows={4}
                required
                value={msgText}
                onChange={(e) => setMsgText(e.target.value)}
                placeholder="Yanıtınızı yazın..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <button type="submit" disabled={sending} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A2540] text-white text-sm font-bold cursor-pointer disabled:opacity-60">
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Gönder
              </button>
            </form>
          )}
        </>
      )}
    </div>
  );
}

export default function SoruDetailPage() {
  return (
    <AdminShell title="Soru Detayı">
      <SoruDetailContent />
    </AdminShell>
  );
}
