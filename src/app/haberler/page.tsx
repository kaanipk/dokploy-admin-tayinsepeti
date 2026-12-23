"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Bold,
  CheckCircle2,
  ExternalLink,
  FileUp,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  RemoveFormatting,
  Send,
  Trash2,
  Underline,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { MediaImage } from "@/components/MediaImage";
import { Pagination } from "@/components/Pagination";
import { apiClient, PUBLIC_SITE_URL } from "@/lib/api";
import { buildNewsHref, formatDateTime, formatNumber } from "@/lib/format";
import type { MediaUploadResult, NewsListItem, PagedResult, PdfUploadResult } from "@/types/api";

function HaberlerContent() {
  const [title, setTitle] = useState("");
  const [imagePath, setImagePath] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [uploadInfo, setUploadInfo] = useState("");
  const [uploading, setUploading] = useState(false);
  const [pdfUploading, setPdfUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const editorRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const pdfFileRef = useRef<HTMLInputElement>(null);

  const [newsPage, setNewsPage] = useState<PagedResult<NewsListItem> | null>(null);
  const [page, setPage] = useState(1);
  const [loadingList, setLoadingList] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadList = useCallback(async (targetPage: number) => {
    setLoadingList(true);
    const res = await apiClient.get<PagedResult<NewsListItem>>(
      `/api/v1/news?page=${targetPage}&pageSize=15`,
      false
    );
    if (res.ok && res.data) setNewsPage(res.data);
    setLoadingList(false);
  }, []);

  useEffect(() => {
    void loadList(page);
  }, [loadList, page]);

  function exec(command: string, value?: string) {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
  }

  function handleAddLink() {
    const url = window.prompt("Bağlantı adresini girin (https://...)", "https://");
    if (url && url.trim()) exec("createLink", url.trim());
  }

  async function handlePdfInsert(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setPdfUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    const res = await apiClient.upload<PdfUploadResult>("/api/v1/media/upload-pdf", formData);
    setPdfUploading(false);
    if (pdfFileRef.current) pdfFileRef.current.value = "";
    if (!res.ok || !res.data) {
      setError(res.message || "PDF yüklenemedi.");
      return;
    }
    const label = res.data.originalFileName.replace(/\.pdf$/i, "");
    const safeUrl = res.data.absoluteUrl;
    const html = `<p><a href="${safeUrl}" target="_blank" rel="noopener noreferrer">📄 ${label} (PDF İndir)</a></p>`;
    editorRef.current?.focus();
    document.execCommand("insertHTML", false, html);
    setSuccess(`PDF haber içeriğine eklendi: ${res.data.originalFileName}`);
  }

  async function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError("");
    setUploadInfo("");
    setUploading(true);

    const formData = new FormData();
    formData.append("file", file);

    const res = await apiClient.upload<MediaUploadResult>(
      "/api/v1/media/upload?folder=news",
      formData
    );
    setUploading(false);

    if (!res.ok || !res.data) {
      setError(res.message || "Görsel yüklenemedi.");
      setImagePath("");
      setPreviewUrl("");
      return;
    }

    setImagePath(res.data.relativePath);
    setPreviewUrl(res.data.absoluteUrl);
    setUploadInfo(res.message || "Görsel optimize edilerek yüklendi.");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const description = editorRef.current?.innerHTML ?? "";
    const plainText = editorRef.current?.textContent?.trim() ?? "";

    if (!title.trim()) {
      setError("Lütfen haber başlığını girin.");
      return;
    }
    if (!imagePath) {
      setError("Lütfen bir haber görseli yükleyin.");
      return;
    }
    if (!plainText) {
      setError("Lütfen haber içeriğini girin.");
      return;
    }

    setSaving(true);
    const res = await apiClient.post("/api/v1/news", {
      title: title.trim(),
      description,
      imagePath,
    });
    setSaving(false);

    if (!res.ok) {
      setError(res.errors?.join(" ") || res.message || "Haber oluşturulamadı.");
      return;
    }

    setTitle("");
    setImagePath("");
    setPreviewUrl("");
    setUploadInfo("");
    if (editorRef.current) editorRef.current.innerHTML = "";
    if (fileRef.current) fileRef.current.value = "";
    setSuccess("Haber başarıyla yayınlandı!");
    setPage(1);
    await loadList(1);
  }

  async function handleDelete(id: number) {
    setDeletingId(id);
    const res = await apiClient.del(`/api/v1/news/${id}`);
    setDeletingId(null);
    setConfirmDeleteId(null);
    if (res.ok) {
      setSuccess("Haber silindi.");
      await loadList(page);
    } else {
      setError(res.message || "Haber silinemedi.");
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="card-admin p-6 space-y-5">
        <div>
          <h2 className="font-display text-xl font-extrabold text-[#0A2540]">
            Yeni Haber Yayınla
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Yüklenen görseller sunucuda otomatik küçültülüp WebP formatına sıkıştırılır (max 1200px).
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
            {error}
          </div>
        )}
        {success && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" /> {success}
          </div>
        )}

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Haber Başlığı <span className="text-rose-600">*</span>
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Örn: Sağlık Bakanlığı yeni tayin kılavuzunu yayınladı"
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Haber Görseli <span className="text-rose-600">*</span>
          </label>
          <div className="flex flex-wrap gap-3 items-center">
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-600 bg-slate-50 text-sm font-semibold text-slate-700 cursor-pointer">
              {uploading ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#0A2540]" />
              ) : (
                <ImagePlus className="w-4 h-4 text-rose-600" />
              )}
              {uploading ? "Optimize ediliyor..." : "Görsel Seç ve Yükle"}
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleImageChange}
                className="hidden"
              />
            </label>
            {uploadInfo && (
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
                {uploadInfo}
              </span>
            )}
          </div>
          {previewUrl && (
            <div className="mt-3 max-w-sm rounded-xl overflow-hidden border border-slate-200">
              <img src={previewUrl} alt="Önizleme" className="w-full h-44 object-cover" />
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Haber İçeriği <span className="text-rose-600">*</span>
          </label>
          <div className="rounded-xl border border-slate-300 overflow-hidden bg-white">
            <div className="flex flex-wrap items-center gap-1 px-2.5 py-2 bg-slate-50 border-b border-slate-200">
              <button type="button" onClick={() => exec("bold")} title="Kalın" className="p-2 rounded-lg hover:bg-slate-200 text-slate-700 cursor-pointer"><Bold className="w-4 h-4" /></button>
              <button type="button" onClick={() => exec("italic")} title="İtalik" className="p-2 rounded-lg hover:bg-slate-200 text-slate-700 cursor-pointer"><Italic className="w-4 h-4" /></button>
              <button type="button" onClick={() => exec("underline")} title="Altı çizili" className="p-2 rounded-lg hover:bg-slate-200 text-slate-700 cursor-pointer"><Underline className="w-4 h-4" /></button>
              <span className="w-px h-5 bg-slate-300 mx-1" />
              <button type="button" onClick={() => exec("formatBlock", "<h2>")} className="px-2 py-1 rounded-lg hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer">H2</button>
              <button type="button" onClick={() => exec("formatBlock", "<h3>")} className="px-2 py-1 rounded-lg hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer">H3</button>
              <button type="button" onClick={() => exec("formatBlock", "<p>")} className="px-2 py-1 rounded-lg hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer">P</button>
              <span className="w-px h-5 bg-slate-300 mx-1" />
              <button type="button" onClick={() => exec("insertUnorderedList")} className="p-2 rounded-lg hover:bg-slate-200 text-slate-700 cursor-pointer"><List className="w-4 h-4" /></button>
              <button type="button" onClick={() => exec("insertOrderedList")} className="p-2 rounded-lg hover:bg-slate-200 text-slate-700 cursor-pointer"><ListOrdered className="w-4 h-4" /></button>
              <span className="w-px h-5 bg-slate-300 mx-1" />
              <button type="button" onClick={handleAddLink} className="p-2 rounded-lg hover:bg-slate-200 text-slate-700 cursor-pointer"><Link2 className="w-4 h-4" /></button>
              <button type="button" onClick={() => exec("removeFormat")} className="p-2 rounded-lg hover:bg-slate-200 text-slate-700 cursor-pointer"><RemoveFormatting className="w-4 h-4" /></button>
              <span className="w-px h-5 bg-slate-300 mx-1" />
              <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer">
                {pdfUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileUp className="w-3.5 h-3.5" />}
                {pdfUploading ? "PDF..." : "PDF Ekle"}
                <input ref={pdfFileRef} type="file" accept="application/pdf,.pdf" onChange={handlePdfInsert} className="hidden" />
              </label>
            </div>
            <div ref={editorRef} contentEditable suppressContentEditableWarning className="prose-editorial min-h-[220px] p-4 focus:outline-none" />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving || uploading}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          Haberi Yayınla
        </button>
      </form>

      <div className="card-admin p-6 space-y-4">
        <h2 className="font-display text-lg font-extrabold text-[#0A2540]">
          Mevcut Haberler ({formatNumber(newsPage?.totalCount ?? 0)})
        </h2>

        {loadingList ? (
          <div className="py-12 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#0A2540]" />
          </div>
        ) : newsPage && newsPage.items.length > 0 ? (
          <>
            <div className="divide-y divide-slate-100">
              {newsPage.items.map((item) => (
                <div key={item.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <MediaImage
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-16 h-12 rounded-lg shrink-0"
                    />
                    <div className="min-w-0">
                      <a
                        href={`${PUBLIC_SITE_URL}${buildNewsHref(item.slug, item.id)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-sm text-[#0A2540] hover:text-blue-700 line-clamp-1 inline-flex items-center gap-1"
                      >
                        {item.title}
                        <ExternalLink className="w-3 h-3 shrink-0 opacity-50" />
                      </a>
                      <p className="text-xs text-slate-500 mt-0.5">
                        #{item.id} · {formatDateTime(item.createdAtUtc)}
                      </p>
                    </div>
                  </div>

                  {confirmDeleteId === item.id ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={deletingId === item.id}
                        onClick={() => void handleDelete(item.id)}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        Onayla
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                      >
                        İptal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Sil
                    </button>
                  )}
                </div>
              ))}
            </div>
            <Pagination
              page={newsPage.page}
              totalPages={newsPage.totalPages}
              totalCount={newsPage.totalCount}
              onPageChange={setPage}
            />
          </>
        ) : (
          <p className="text-sm text-slate-500">Kayıtlı haber bulunamadı.</p>
        )}
      </div>
    </div>
  );
}

export default function HaberlerPage() {
  return (
    <AdminShell title="Haber Yönetimi">
      <HaberlerContent />
    </AdminShell>
  );
}
