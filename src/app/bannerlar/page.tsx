"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, ExternalLink, ImagePlus, Loader2, Send, Trash2 } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { MediaImage } from "@/components/MediaImage";
import { apiClient, PUBLIC_SITE_URL } from "@/lib/api";
import { buildNewsHref, formatDateTime } from "@/lib/format";
import type { BannerDto, MediaUploadResult, NewsListItem, PagedResult } from "@/types/api";

function BannerlarContent() {
  const [banners, setBanners] = useState<BannerDto[]>([]);
  const [recentNews, setRecentNews] = useState<NewsListItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [imagePath, setImagePath] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [uploadInfo, setUploadInfo] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [bRes, nRes] = await Promise.all([
      apiClient.get<BannerDto[]>("/api/v1/banners", false),
      apiClient.get<PagedResult<NewsListItem>>("/api/v1/news?page=1&pageSize=20", false),
    ]);
    if (bRes.ok && bRes.data) setBanners(bRes.data);
    if (nRes.ok && nRes.data) setRecentNews(nRes.data.items);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setUploadInfo("");
    setUploading(true);

    const formData = new FormData();
    formData.append("file", file);

    const res = await apiClient.upload<MediaUploadResult>(
      "/api/v1/media/upload?folder=banners",
      formData
    );
    setUploading(false);

    if (!res.ok || !res.data) {
      setError(res.message || "Banner görseli yüklenemedi.");
      setImagePath("");
      setPreviewUrl("");
      return;
    }

    setImagePath(res.data.relativePath);
    setPreviewUrl(res.data.absoluteUrl);
    setUploadInfo(res.message || "Banner görseli optimize edilerek yüklendi.");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!imagePath) {
      setError("Lütfen önce banner görseli yükleyin.");
      return;
    }
    if (!targetUrl.trim()) {
      setError("Lütfen hedef bağlantıyı girin veya son haberlerden seçin.");
      return;
    }

    setSaving(true);
    const res = await apiClient.post("/api/v1/banners", {
      imagePath,
      targetUrl: targetUrl.trim(),
    });
    setSaving(false);

    if (!res.ok) {
      setError(res.message || "Banner eklenemedi.");
      return;
    }

    setImagePath("");
    setPreviewUrl("");
    setTargetUrl("");
    setUploadInfo("");
    if (fileRef.current) fileRef.current.value = "";
    setSuccess("Banner başarıyla eklendi!");
    await load();
  }

  async function handleDelete(id: number) {
    setDeletingId(id);
    const res = await apiClient.del(`/api/v1/banners/${id}`);
    setDeletingId(null);
    setConfirmDeleteId(null);
    if (res.ok) {
      setSuccess("Banner silindi.");
      await load();
    } else {
      setError(res.message || "Banner silinemedi.");
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="card-admin p-6 space-y-5">
        <div>
          <h2 className="font-display text-xl font-extrabold text-[#0A2540]">
            Yeni Banner Ekle
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Görseller sunucuda otomatik küçültülüp WebP formatına sıkıştırılır (max 1600px).
          </p>
        </div>

        {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">{error}</div>}
        {success && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" /> {success}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-600 bg-slate-50 text-sm font-semibold text-slate-700 cursor-pointer">
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4 text-sky-600" />}
            {uploading ? "Optimize ediliyor..." : "Banner Seç ve Yükle"}
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleFileChange} className="hidden" />
          </label>
          {uploadInfo && (
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
              {uploadInfo}
            </span>
          )}
        </div>

        {previewUrl && (
          <div className="max-w-lg rounded-xl overflow-hidden border border-slate-200">
            <img src={previewUrl} alt="Banner önizleme" className="w-full h-48 object-cover" />
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Son Haberlerden Hızlı Seç</label>
            <select
              defaultValue=""
              onChange={(e) => { if (e.target.value) setTargetUrl(e.target.value); }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
            >
              <option value="">Haber seçerek link doldur...</option>
              {recentNews.map((n) => (
                <option key={n.id} value={buildNewsHref(n.slug, n.id)}>{n.title}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Hedef Bağlantı (URL) *</label>
            <input
              type="text"
              required
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="/haber/ornek-baslik/123"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving || uploading}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0A2540] hover:bg-[#0F3256] text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          Banner Ekle
        </button>
      </form>

      <div className="card-admin p-6 space-y-4">
        <h2 className="font-display text-lg font-extrabold text-[#0A2540]">
          Mevcut Bannerlar ({banners.length})
        </h2>
        {loading ? (
          <div className="py-12 flex justify-center"><Loader2 className="w-7 h-7 animate-spin text-[#0A2540]" /></div>
        ) : banners.length === 0 ? (
          <p className="text-sm text-slate-500">Kayıtlı banner bulunamadı.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {banners.map((b) => {
              const absoluteTarget = b.targetUrl.startsWith("/") ? `${PUBLIC_SITE_URL}${b.targetUrl}` : b.targetUrl;
              return (
                <div key={b.id} className="rounded-xl border border-slate-200 overflow-hidden bg-white flex flex-col">
                  <div className="aspect-[16/9] bg-slate-100">
                    <MediaImage src={b.imageUrl} alt={`Banner #${b.id}`} className="w-full h-full" />
                  </div>
                  <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-[11px] text-slate-500">#{b.id} · {formatDateTime(b.createdAtUtc)}</p>
                      <a
                        href={absoluteTarget}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-1 break-all mt-1"
                      >
                        {b.targetUrl} <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    </div>
                    {confirmDeleteId === b.id ? (
                      <div className="flex gap-2">
                        <button type="button" disabled={deletingId === b.id} onClick={() => void handleDelete(b.id)} className="flex-1 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer">Onayla</button>
                        <button type="button" onClick={() => setConfirmDeleteId(null)} className="flex-1 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer">İptal</button>
                      </div>
                    ) : (
                      <button type="button" onClick={() => setConfirmDeleteId(b.id)} className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer">
                        <Trash2 className="w-3.5 h-3.5" /> Sil
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function BannerlarPage() {
  return (
    <AdminShell title="Banner Yönetimi">
      <BannerlarContent />
    </AdminShell>
  );
}
