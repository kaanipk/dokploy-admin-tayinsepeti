"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Clock, ExternalLink, HardDrive, Loader2, RefreshCw, Server } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { apiClient, PUBLIC_API_URL, PUBLIC_HANGFIRE_URL } from "@/lib/api";
import type { LegacyMediaStatus, LegacyMediaSyncResult } from "@/types/api";

function SistemContent() {
  const [status, setStatus] = useState<LegacyMediaStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<LegacyMediaSyncResult | null>(null);
  const [apiHealthy, setApiHealthy] = useState<boolean | null>(null);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setMsg("");
    const [mRes, hRes] = await Promise.all([
      apiClient.get<LegacyMediaStatus>("/api/v1/admin/media/legacy-status"),
      fetch(`${PUBLIC_API_URL}/health/ready`).then((r) => r.ok).catch(() => false),
    ]);
    if (mRes.ok && mRes.data) setStatus(mRes.data);
    setApiHealthy(hRes);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function runSync() {
    setSyncing(true);
    setMsg("");
    setSyncResult(null);
    const res = await apiClient.post<LegacyMediaSyncResult>("/api/v1/admin/media/sync-legacy");
    setSyncing(false);
    if (res.ok && res.data) {
      setSyncResult(res.data);
      setMsg("Eski görseller senkronize edildi.");
      await load();
    } else {
      setMsg(res.message || "Senkronizasyon başlatılamadı.");
    }
  }

  return (
    <div className="space-y-6">
      {/* Service Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card-admin p-6 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">REST API Durumu</p>
            <p className="font-display text-xl font-extrabold text-[#0A2540] mt-1">
              {apiHealthy === null ? "Kontrol ediliyor..." : apiHealthy ? "Çalışıyor (Healthy)" : "Erişilemiyor"}
            </p>
            <p className="text-xs text-slate-500 mt-1">{PUBLIC_API_URL}</p>
          </div>
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${apiHealthy ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
            <Server className="w-6 h-6" />
          </div>
        </div>

        <a
          href={PUBLIC_HANGFIRE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="card-admin p-6 flex items-center justify-between gap-4 hover:border-amber-300 transition-colors"
        >
          <div>
            <p className="text-xs font-semibold text-amber-700 uppercase tracking-wider">Arka Plan Görevleri</p>
            <p className="font-display text-xl font-extrabold text-[#0A2540] mt-1 inline-flex items-center gap-2">
              Hangfire Paneli <ExternalLink className="w-4 h-4 text-amber-600" />
            </p>
            <p className="text-xs text-slate-500 mt-1">Günlük 03:00 — 1 Yıl+ Premium Rol Temizliği</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
        </a>
      </div>

      {/* Legacy Media Sync */}
      <div className="card-admin p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <HardDrive className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#0A2540]">Eski Medya Senkronizasyonu</h2>
              <p className="text-xs text-slate-500">Legacy IIS sunucusundaki görsellerin kalıcı Docker volume üzerindeki durumu.</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => void load()} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Yenile
            </button>
            <button type="button" disabled={syncing} onClick={() => void runSync()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0A2540] text-white text-xs font-bold cursor-pointer disabled:opacity-50">
              {syncing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <HardDrive className="w-3.5 h-3.5" />}
              Eksik Görselleri Çek
            </button>
          </div>
        </div>

        {msg && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" /> {msg}
          </div>
        )}

        {loading && !status ? (
          <div className="py-10 flex justify-center"><Loader2 className="w-7 h-7 animate-spin text-[#0A2540]" /></div>
        ) : status && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200"><p className="text-xs text-slate-500">Toplam Referans</p><p className="text-2xl font-extrabold text-[#0A2540]">{status.totalReferenced}</p></div>
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200"><p className="text-xs text-emerald-700">Diskte Mevcut</p><p className="text-2xl font-extrabold text-emerald-800">{status.presentOnDisk}</p></div>
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200"><p className="text-xs text-amber-700">Eksik Dosya</p><p className="text-2xl font-extrabold text-amber-800">{status.missingCount}</p></div>
          </div>
        )}

        {syncResult && (
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 space-y-1">
            <p className="font-bold">Son Senkronizasyon Sonucu:</p>
            <p>Toplam: {syncResult.totalReferenced} · Zaten mevcut: {syncResult.alreadyPresent} · İndirilen: {syncResult.downloaded} · Başarısız: {syncResult.failed} · Boyut: {syncResult.downloadedMegabytes.toFixed(2)} MB</p>
          </div>
        )}

        {status && status.sampleMissing.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Örnek Eksik Yollar</p>
            <ul className="text-xs text-slate-600 font-mono bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1 max-h-48 overflow-y-auto">
              {status.sampleMissing.map((s) => <li key={s}>{s}</li>)}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SistemPage() {
  return (
    <AdminShell title="Medya & Sistem" requireAdmin>
      <SistemContent />
    </AdminShell>
  );
}
