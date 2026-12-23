"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Edit3, Loader2, Plus, RefreshCw, Search, Trash2, X } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { Pagination } from "@/components/Pagination";
import { apiClient } from "@/lib/api";
import type {
  AdminInstitution,
  AdminSubInstitution,
  AdminTitle,
  AdminTitleDetail,
  CountyLookup,
  LookupItem,
  PagedResult,
  PersonelTypeLookup,
  SubInstitutionLookup,
  TitleLookup,
} from "@/types/api";

type TabKey =
  | "parent-institutions"
  | "sub-institutions"
  | "institutions"
  | "personel-types"
  | "titles"
  | "title-details";

const TABS: { key: TabKey; label: string }[] = [
  { key: "parent-institutions", label: "Üst Kurumlar" },
  { key: "sub-institutions", label: "Alt Kurumlar" },
  { key: "institutions", label: "Kurumlar" },
  { key: "personel-types", label: "Personel Türleri" },
  { key: "titles", label: "Ünvanlar" },
  { key: "title-details", label: "Alt Ünvan / Branş" },
];

type AnyRow = LookupItem | AdminSubInstitution | AdminInstitution | PersonelTypeLookup | AdminTitle | AdminTitleDetail;

function TanimlarContent() {
  const [tab, setTab] = useState<TabKey>("parent-institutions");
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<PagedResult<AnyRow> | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  // Reference options for create/edit modal
  const [cities, setCities] = useState<LookupItem[]>([]);
  const [counties, setCounties] = useState<CountyLookup[]>([]);
  const [parents, setParents] = useState<LookupItem[]>([]);
  const [allSubs, setAllSubs] = useState<AdminSubInstitution[]>([]);
  const [allTitles, setAllTitles] = useState<AdminTitle[]>([]);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [formName, setFormName] = useState("");
  const [formParentId, setFormParentId] = useState(0);
  const [formSubId, setFormSubId] = useState(0);
  const [formCityId, setFormCityId] = useState(0);
  const [formCountyId, setFormCountyId] = useState(0);
  const [formCode, setFormCode] = useState(1);
  const [formTitleId, setFormTitleId] = useState(0);

  const loadList = useCallback(async (activeTab: TabKey, targetPage: number, query: string) => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(targetPage), pageSize: "20" });
    if (query.trim()) params.set("search", query.trim());
    const res = await apiClient.get<PagedResult<AnyRow>>(`/api/v1/admin/lookups/${activeTab}?${params.toString()}`);
    if (res.ok && res.data) setData(res.data);
    else setFeedback({ type: "error", text: res.message || "Veriler yüklenemedi." });
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadList(tab, page, searchQuery);
  }, [loadList, tab, page, searchQuery]);

  const loadReferences = useCallback(async () => {
    const [cRes, pRes, sRes, tRes] = await Promise.all([
      apiClient.get<LookupItem[]>("/api/v1/lookups/cities", false),
      apiClient.get<LookupItem[]>("/api/v1/lookups/parent-institutions", false),
      apiClient.get<PagedResult<AdminSubInstitution>>("/api/v1/admin/lookups/sub-institutions?page=1&pageSize=100"),
      apiClient.get<PagedResult<AdminTitle>>("/api/v1/admin/lookups/titles?page=1&pageSize=100"),
    ]);
    if (cRes.ok && cRes.data) setCities(cRes.data);
    if (pRes.ok && pRes.data) setParents(pRes.data);
    if (sRes.ok && sRes.data) setAllSubs(sRes.data.items);
    if (tRes.ok && tRes.data) setAllTitles(tRes.data.items);
  }, []);

  useEffect(() => {
    void loadReferences();
  }, [loadReferences]);

  async function loadCounties(cityId: number) {
    if (!cityId) { setCounties([]); return; }
    const res = await apiClient.get<CountyLookup[]>(`/api/v1/lookups/cities/${cityId}/counties`, false);
    if (res.ok && res.data) setCounties(res.data);
  }

  function openCreate() {
    setEditingId(null);
    setFormName("");
    setFormParentId(0);
    setFormSubId(0);
    setFormCityId(0);
    setFormCountyId(0);
    setFormCode(1);
    setFormTitleId(0);
    setCounties([]);
    setModalOpen(true);
  }

  function openEdit(row: AnyRow) {
    setEditingId(row.id);
    if (tab === "parent-institutions") {
      setFormName((row as LookupItem).name);
    } else if (tab === "sub-institutions") {
      const r = row as AdminSubInstitution;
      setFormName(r.name);
      setFormParentId(r.parentInstitutionId);
    } else if (tab === "institutions") {
      const r = row as AdminInstitution;
      setFormName(r.name);
      setFormSubId(r.subInstitutionId);
      setFormCityId(r.cityId);
      setFormCountyId(r.countyId ?? 0);
      void loadCounties(r.cityId);
    } else if (tab === "personel-types") {
      const r = row as PersonelTypeLookup;
      setFormName(r.description);
      setFormCode(r.personelTypeCode);
    } else if (tab === "titles") {
      const r = row as AdminTitle;
      setFormName(r.name);
      setFormSubId(r.subInstitutionId ?? 0);
      setFormCode(r.personelTypeCode);
    } else if (tab === "title-details") {
      const r = row as AdminTitleDetail;
      setFormName(r.name);
      setFormTitleId(r.titleId);
    }
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    let body: Record<string, unknown> = {};
    if (tab === "parent-institutions") body = { name: formName.trim() };
    else if (tab === "sub-institutions") body = { name: formName.trim(), parentInstitutionId: formParentId };
    else if (tab === "institutions") body = { name: formName.trim(), subInstitutionId: formSubId, cityId: formCityId, countyId: formCountyId > 0 ? formCountyId : null };
    else if (tab === "personel-types") body = { description: formName.trim(), personelTypeCode: formCode };
    else if (tab === "titles") body = { name: formName.trim(), subInstitutionId: formSubId > 0 ? formSubId : null, personelTypeCode: formCode };
    else if (tab === "title-details") body = { name: formName.trim(), titleId: formTitleId };

    const path = editingId ? `/api/v1/admin/lookups/${tab}/${editingId}` : `/api/v1/admin/lookups/${tab}`;
    const res = editingId ? await apiClient.put(path, body) : await apiClient.post(path, body);
    setSaving(false);

    if (res.ok) {
      setModalOpen(false);
      setFeedback({ type: "success", text: editingId ? "Kayıt güncellendi." : "Yeni kayıt eklendi." });
      await loadList(tab, page, searchQuery);
      void loadReferences();
    } else {
      setFeedback({ type: "error", text: res.errors?.join(" ") || res.message });
    }
  }

  async function handleDelete(id: number) {
    const res = await apiClient.del(`/api/v1/admin/lookups/${tab}/${id}`);
    setConfirmDeleteId(null);
    if (res.ok) {
      setFeedback({ type: "success", text: "Kayıt silindi." });
      await loadList(tab, page, searchQuery);
      void loadReferences();
    } else {
      setFeedback({ type: "error", text: res.message || "Kayıt silinemedi (ilişkili kayıt olabilir)." });
    }
  }

  function renderSubtitle(row: AnyRow): string {
    if (tab === "sub-institutions") return (row as AdminSubInstitution).parentInstitutionName;
    if (tab === "institutions") {
      const r = row as AdminInstitution;
      return `${r.subInstitutionName} · ${r.cityName}${r.countyName ? ` / ${r.countyName}` : ""}`;
    }
    if (tab === "personel-types") return `Kod: ${(row as PersonelTypeLookup).personelTypeCode}`;
    if (tab === "titles") {
      const r = row as AdminTitle;
      return `Kod: ${r.personelTypeCode}${r.subInstitutionName ? ` · ${r.subInstitutionName}` : " · Tüm Kurumlar"}`;
    }
    if (tab === "title-details") return `Ünvan: ${(row as AdminTitleDetail).titleName}`;
    return "";
  }

  function renderTitle(row: AnyRow): string {
    if (tab === "personel-types") return (row as PersonelTypeLookup).description;
    return (row as LookupItem).name;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => { setTab(t.key); setPage(1); setSearchInput(""); setSearchQuery(""); setConfirmDeleteId(null); setFeedback(null); }}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer ${
              tab === t.key ? "bg-[#0A2540] text-white" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="card-admin p-4 flex flex-col sm:flex-row gap-3">
        <form onSubmit={(e) => { e.preventDefault(); setPage(1); setSearchQuery(searchInput.trim()); }} className="flex flex-1 gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input type="text" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Ara..." className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#0A2540] text-white text-sm font-bold cursor-pointer">Ara</button>
        </form>
        <div className="flex gap-2">
          <button type="button" onClick={openCreate} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer">
            <Plus className="w-4 h-4" /> Yeni Ekle
          </button>
          <button type="button" onClick={() => void loadList(tab, page, searchQuery)} className="p-2 rounded-xl border border-slate-300 text-slate-700 cursor-pointer">
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {feedback && (
        <div className={`flex items-center gap-2 p-3.5 rounded-xl border text-sm font-medium ${feedback.type === "success" ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-rose-50 border-rose-200 text-rose-800"}`}>
          {feedback.type === "success" && <CheckCircle2 className="w-4 h-4 shrink-0" />}
          {feedback.text}
        </div>
      )}

      <div className="card-admin p-5 space-y-4">
        {loading ? (
          <div className="py-12 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-[#0A2540]" /></div>
        ) : !data || data.items.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">Kayıt bulunamadı.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {data.items.map((row) => (
              <div key={row.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0A2540]">
                    <span className="text-slate-400 font-semibold mr-2">#{row.id}</span>
                    {renderTitle(row)}
                  </p>
                  {renderSubtitle(row) && <p className="text-xs text-slate-500 mt-0.5">{renderSubtitle(row)}</p>}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button type="button" onClick={() => openEdit(row)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer">
                    <Edit3 className="w-3.5 h-3.5" /> Düzenle
                  </button>
                  {confirmDeleteId === row.id ? (
                    <>
                      <button type="button" onClick={() => void handleDelete(row.id)} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer">Onayla</button>
                      <button type="button" onClick={() => setConfirmDeleteId(null)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer">İptal</button>
                    </>
                  ) : (
                    <button type="button" onClick={() => setConfirmDeleteId(row.id)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" /> Sil
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        {data && <Pagination page={data.page} totalPages={data.totalPages} totalCount={data.totalCount} onPageChange={setPage} />}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold text-[#0A2540]">
                {editingId ? "Kayıt Düzenle" : "Yeni Kayıt Ekle"}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                {tab === "personel-types" ? "Açıklama" : "Ad"} *
              </label>
              <input value={formName} onChange={(e) => setFormName(e.target.value)} required className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>

            {tab === "sub-institutions" && (
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Üst Kurum *</label>
                <select value={formParentId} onChange={(e) => setFormParentId(Number(e.target.value))} required className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                  <option value="">Seçin</option>
                  {parents.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
            )}

            {tab === "institutions" && (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Alt Kurum *</label>
                  <select value={formSubId} onChange={(e) => setFormSubId(Number(e.target.value))} required className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                    <option value="">Seçin</option>
                    {allSubs.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.parentInstitutionName})</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">İl *</label>
                    <select value={formCityId} onChange={(e) => { const id = Number(e.target.value); setFormCityId(id); setFormCountyId(0); void loadCounties(id); }} required className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                      <option value="">Seçin</option>
                      {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">İlçe</label>
                    <select value={formCountyId} onChange={(e) => setFormCountyId(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                      <option value={0}>Yok</option>
                      {counties.map((co) => <option key={co.id} value={co.id}>{co.name}</option>)}
                    </select>
                  </div>
                </div>
              </>
            )}

            {(tab === "personel-types" || tab === "titles") && (
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Personel Tür Kodu *</label>
                <input type="number" value={formCode} onChange={(e) => setFormCode(Number(e.target.value))} required className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
              </div>
            )}

            {tab === "titles" && (
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Alt Kurum (opsiyonel)</label>
                <select value={formSubId} onChange={(e) => setFormSubId(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                  <option value={0}>Tüm Alt Kurumlar</option>
                  {allSubs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
            )}

            {tab === "title-details" && (
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Bağlı Ünvan *</label>
                <select value={formTitleId} onChange={(e) => setFormTitleId(Number(e.target.value))} required className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                  <option value="">Seçin</option>
                  {allTitles.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer">İptal</button>
              <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#0A2540] text-white text-xs font-bold cursor-pointer disabled:opacity-50">
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Kaydet
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function TanimlarPage() {
  return (
    <AdminShell title="Kurum & Ünvan Yönetimi" requireAdmin>
      <TanimlarContent />
    </AdminShell>
  );
}
