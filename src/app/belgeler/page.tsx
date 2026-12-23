"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  FileUp,
  Loader2,
  RefreshCw,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { Pagination } from "@/components/Pagination";
import { apiClient, PUBLIC_SITE_URL } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { DocumentListItem, PagedResult, PdfUploadResult } from "@/types/api";

const CATEGORIES = [
  "Toplu Sözleşme",
  "Mevzuat",
  "Görüş Yazısı",
  "Kılavuz & Genelge",
  "Diğer",
] as const;

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 KB";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function BelgelerContent() {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>("Toplu Sözleşme");
  const [summary, setSummary] = useState("");
  const [filePath, setFilePath] = useState("");
  const [originalFileName, setOriginalFileName] = useState("");
  const [fileSizeBytes, setFileSizeBytes] = useState(0);
  const [fileUrl, setFileUrl] = useState("");
  const [uploadInfo, setUploadInfo] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [filterCategory, setFilterCategory] = useState<string>("");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<PagedResult<DocumentListItem> | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const load = useCallback(async (targetPage: number, cat: string, q: string) => {
    setLoading(true);
    const sp = new URLSearchParams({ page: String(targetPage), pageSize: "20" });
    if (cat) sp.set("category", cat);
    if (q.trim()) sp.set("search", q.trim());
    const res = await apiClient.get<PagedResult<DocumentListItem>>(
      `/api/v1/documents?${sp.toString()}`,
      false
    );
    if (res.ok && res.data) setData(res.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load(page, filterCategory, searchQuery);
  }, [load, page, filterCategory, searchQuery]);

  async function handlePdfChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setFeedback(null);
    setUploadInfo("");
    setUploading(true);

    const formData = new FormData();
    formData.append("file", file);

    const res = await apiClient.upload<PdfUploadResult>("/api/v1/media/upload-pdf", formData);
    setUploading(false);

    if (!res.ok || !res.data) {
      setFeedback({ type: "error", text: res.message || "PDF yüklenemedi." });
      setFilePath("");
      setOriginalFileName("");
      setFileSizeBytes(0);
      setFileUrl("");
      return;
    }

    setFilePath(res.data.relativePath);
    setOriginalFileName(res.data.originalFileName);
    setFileSizeBytes(res.data.fileSizeBytes);
    setFileUrl(res.data.absoluteUrl);
    setUploadInfo(res.message || `PDF yüklendi (${formatBytes(res.data.fileSizeBytes)}).`);
    if (!title.trim()) {
      setTitle(res.data.originalFileName.replace(/\.pdf$/i, "").replace(/[-_]+/g, " ").trim());
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    if (!filePath) {
      setFeedback({ type: "error", text: "Lütfen önce bir PDF dosyası yükleyin." });
      return;
    }
    if (!title.trim()) {
      setFeedback({ type: "error", text: "Lütfen belge başlığını girin." });
      return;
    }

    setSaving(true);
    const res = await apiClient.post<DocumentListItem>("/api/v1/documents", {
      title: title.trim(),
      category,
      summary: summary.trim() || null,
      filePath,
      originalFileName,
      fileSizeBytes,
    });
    setSaving(false);

    if (!res.ok) {
      setFeedback({ type: "error", text: res.message || "Belge kaydedilemedi." });
      return;
    }

    setTitle("");
    setSummary("");
    setFilePath("");
    setOriginalFileName("");
    setFileSizeBytes(0);
    setFileUrl("");
    setUploadInfo("");
    if (fileRef.current) fileRef.current.value = "";
    setFeedback({ type: "success", text: "Belge başarıyla yayınlandı ve Mevzuat arşivine eklendi." });
    setPage(1);
    await load(1, filterCategory, searchQuery);
  }

  async function handleDelete(id: number) {
    setDeletingId(id);
    const res = await apiClient.del(`/api/v1/documents/${id}`);
    setDeletingId(null);
    setConfirmDeleteId(null);
    if (res.ok) {
      setFeedback({ type: "success", text: "Belge silindi." });
      await load(page, filterCategory, searchQuery);
    } else {
      setFeedback({ type: "error", text: res.message || "Belge silinemedi." });
    }
  }

  async function handleCopyUrl(doc: DocumentListItem) {
    try {
      await navigator.clipboard.writeText(doc.fileUrl);
      setCopiedId(doc.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      window.prompt("PDF bağlantısı:", doc.fileUrl);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="card-admin p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-extrabold text-[#0A2540]">
              Yeni PDF Belge Yükle (Toplu Sözleşme / Mevzuat / Görüş Yazısı)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Eklenen PDF belgeleri sitedeki{" "}
              <a
                href={`${PUBLIC_SITE_URL}/mevzuat`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-700 font-semibold hover:underline"
              >
                /mevzuat
              </a>{" "}
              sayfasında yayınlanır. Dilerseniz kopyaladığınız linki haberlerin içinde de paylaşabilirsiniz.
            </p>
          </div>
        </div>

        {feedback && (
          <div
            className={`flex items-center gap-2 p-3.5 rounded-xl border text-sm font-medium ${
              feedback.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-600 bg-slate-50 text-sm font-semibold text-slate-700 cursor-pointer">
            {uploading ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#0A2540]" />
            ) : (
              <FileUp className="w-4 h-4 text-rose-600" />
            )}
            {uploading ? "PDF yükleniyor..." : "PDF Seç ve Yükle (max 25 MB)"}
            <input
              ref={fileRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handlePdfChange}
              className="hidden"
            />
          </label>
          {uploadInfo && (
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
              {uploadInfo}
            </span>
          )}
          {fileUrl && (
            <a
              href={fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline"
            >
              Önizle <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Belge Başlığı <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn: 7. Dönem Toplu Sözleşme Metni"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Kategori <span className="text-rose-600">*</span>
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Kısa Açıklama / Özet (opsiyonel)
          </label>
          <textarea
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Tarih, sayı, ilgili bakanlık veya belgenin kısa özeti..."
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving || uploading || !filePath}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          Belgeyi Yayınla
        </button>
      </form>

      {/* Filter & List */}
      <div className="card-admin p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-extrabold text-[#0A2540]">
            Yayınlanan Belgeler ({data?.totalCount ?? 0})
          </h2>
          <button
            type="button"
            onClick={() => void load(page, filterCategory, searchQuery)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Yenile
          </button>
        </div>

        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setFilterCategory("");
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                filterCategory === "" ? "bg-[#0A2540] text-white" : "bg-slate-100 text-slate-700"
              }`}
            >
              Tümü
            </button>
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setFilterCategory(c);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  filterCategory === c ? "bg-[#0A2540] text-white" : "bg-slate-100 text-slate-700"
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setSearchQuery(searchInput.trim());
            }}
            className="flex gap-2 md:ml-auto"
          >
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Belge ara..."
                className="pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-lg bg-[#0A2540] text-white text-xs font-bold cursor-pointer"
            >
              Ara
            </button>
          </form>
        </div>

        {loading ? (
          <div className="py-12 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#0A2540]" />
          </div>
        ) : !data || data.items.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">Kayıtlı PDF belge bulunamadı.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {data.items.map((doc) => (
              <div
                key={doc.id}
                className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-sm text-[#0A2540] hover:text-blue-700"
                      >
                        {doc.title}
                      </a>
                      <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold">
                        {doc.category}
                      </span>
                    </div>
                    {doc.summary && (
                      <p className="text-xs text-slate-600 mt-1 line-clamp-2">{doc.summary}</p>
                    )}
                    <p className="text-[11px] text-slate-500 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>{doc.originalFileName}</span>
                      <span>·</span>
                      <span>{formatBytes(doc.fileSizeBytes)}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Download className="w-3 h-3" /> {doc.downloadCount} indirme
                      </span>
                      <span>·</span>
                      <span>{formatDateTime(doc.createdAtUtc)}</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <a
                    href={doc.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Aç
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleCopyUrl(doc)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {copiedId === doc.id ? "Kopyalandı" : "Linki Kopyala"}
                  </button>
                  {confirmDeleteId === doc.id ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={deletingId === doc.id}
                        onClick={() => void handleDelete(doc.id)}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                      >
                        Onayla
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                      >
                        İptal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(doc.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Sil
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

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

export default function BelgelerPage() {
  return (
    <AdminShell title="Mevzuat & PDF Yönetimi">
      <BelgelerContent />
    </AdminShell>
  );
}
