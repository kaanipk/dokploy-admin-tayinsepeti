"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Edit3,
  Loader2,
  Power,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { Pagination } from "@/components/Pagination";
import { apiClient } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type {
  AdminJobDetail,
  AdminJobListItem,
  AssignmentType,
  InstitutionLookup,
  LookupItem,
  PagedResult,
  PersonelTypeLookup,
  SubInstitutionLookup,
  TitleDetailLookup,
  TitleLookup,
} from "@/types/api";

function IlanlarContent() {
  const [data, setData] = useState<PagedResult<AdminJobListItem> | null>(null);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Edit modal
  const [modalLoading, setModalLoading] = useState(false);
  const [selectedJob, setSelectedJob] = useState<AdminJobDetail | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [modalMsg, setModalMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Lookup lists for modal
  const [cities, setCities] = useState<LookupItem[]>([]);
  const [parents, setParents] = useState<LookupItem[]>([]);
  const [subs, setSubs] = useState<SubInstitutionLookup[]>([]);
  const [institutions, setInstitutions] = useState<InstitutionLookup[]>([]);
  const [personelTypes, setPersonelTypes] = useState<PersonelTypeLookup[]>([]);
  const [titles, setTitles] = useState<TitleLookup[]>([]);
  const [titleDetails, setTitleDetails] = useState<TitleDetailLookup[]>([]);

  const [form, setForm] = useState({
    parentInstitutionId: 0,
    subInstitutionId: 0,
    institutionId: 0,
    personelTypeId: 0,
    titleId: 0,
    titleDetailId: 0,
    assignmentType: 0 as AssignmentType,
    disabilitySituation: false,
    isActive: true,
    targetCityIds: [] as number[],
  });

  const load = useCallback(async (targetPage: number, query: string, status: "all" | "active" | "inactive") => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(targetPage), pageSize: "20" });
    if (query.trim()) params.set("search", query.trim());
    if (status === "active") params.set("isActive", "true");
    if (status === "inactive") params.set("isActive", "false");

    const res = await apiClient.get<PagedResult<AdminJobListItem>>(`/api/v1/admin/jobs?${params.toString()}`);
    if (res.ok && res.data) setData(res.data);
    else setFeedback({ type: "error", text: res.message || "İlanlar yüklenemedi." });
    setLoading(false);
  }, []);

  useEffect(() => {
    void load(page, searchQuery, statusFilter);
  }, [load, page, searchQuery, statusFilter]);

  useEffect(() => {
    void Promise.all([
      apiClient.get<LookupItem[]>("/api/v1/lookups/cities", false),
      apiClient.get<LookupItem[]>("/api/v1/lookups/parent-institutions", false),
      apiClient.get<PersonelTypeLookup[]>("/api/v1/lookups/personel-types", false),
    ]).then(([c, p, pt]) => {
      if (c.ok && c.data) setCities(c.data);
      if (p.ok && p.data) setParents(p.data);
      if (pt.ok && pt.data) setPersonelTypes(pt.data);
    });
  }, []);

  async function openJob(jobId: number) {
    setModalLoading(true);
    setModalMsg(null);
    setConfirmDelete(false);
    setSelectedJob(null);
    const res = await apiClient.get<AdminJobDetail>(`/api/v1/admin/jobs/${jobId}`);
    if (!res.ok || !res.data) {
      setModalLoading(false);
      setFeedback({ type: "error", text: res.message || "İlan detayı alınamadı." });
      return;
    }

    const d = res.data;
    setSelectedJob(d);
    setForm({
      parentInstitutionId: d.parentInstitutionId,
      subInstitutionId: d.subInstitutionId,
      institutionId: d.institutionId,
      personelTypeId: d.personelTypeId,
      titleId: d.titleId,
      titleDetailId: d.titleDetailId ?? 0,
      assignmentType: d.assignmentType,
      disabilitySituation: d.disabilitySituation,
      isActive: d.isActive,
      targetCityIds: d.targetCities.map((tc) => tc.cityId),
    });

    const [sRes, iRes, tRes, tdRes] = await Promise.all([
      apiClient.get<SubInstitutionLookup[]>(`/api/v1/lookups/parent-institutions/${d.parentInstitutionId}/sub-institutions`, false),
      apiClient.get<InstitutionLookup[]>(`/api/v1/lookups/sub-institutions/${d.subInstitutionId}/institutions`, false),
      apiClient.get<TitleLookup[]>(`/api/v1/lookups/titles?personelTypeId=${d.personelTypeId}`, false),
      apiClient.get<TitleDetailLookup[]>(`/api/v1/lookups/titles/${d.titleId}/details`, false),
    ]);
    if (sRes.ok && sRes.data) setSubs(sRes.data);
    if (iRes.ok && iRes.data) setInstitutions(iRes.data);
    if (tRes.ok && tRes.data) setTitles(tRes.data);
    if (tdRes.ok && tdRes.data) setTitleDetails(tdRes.data);
    setModalLoading(false);
  }

  async function onParentChange(parentId: number) {
    setForm((f) => ({ ...f, parentInstitutionId: parentId, subInstitutionId: 0, institutionId: 0 }));
    setInstitutions([]);
    if (!parentId) { setSubs([]); return; }
    const res = await apiClient.get<SubInstitutionLookup[]>(`/api/v1/lookups/parent-institutions/${parentId}/sub-institutions`, false);
    if (res.ok && res.data) setSubs(res.data);
  }

  async function onSubChange(subId: number) {
    setForm((f) => ({ ...f, subInstitutionId: subId, institutionId: 0 }));
    if (!subId) { setInstitutions([]); return; }
    const res = await apiClient.get<InstitutionLookup[]>(`/api/v1/lookups/sub-institutions/${subId}/institutions`, false);
    if (res.ok && res.data) setInstitutions(res.data);
  }

  async function onPersonelTypeChange(ptId: number) {
    setForm((f) => ({ ...f, personelTypeId: ptId, titleId: 0, titleDetailId: 0 }));
    setTitleDetails([]);
    if (!ptId) { setTitles([]); return; }
    const res = await apiClient.get<TitleLookup[]>(`/api/v1/lookups/titles?personelTypeId=${ptId}`, false);
    if (res.ok && res.data) setTitles(res.data);
  }

  async function onTitleChange(titleId: number) {
    setForm((f) => ({ ...f, titleId, titleDetailId: 0 }));
    if (!titleId) { setTitleDetails([]); return; }
    const res = await apiClient.get<TitleDetailLookup[]>(`/api/v1/lookups/titles/${titleId}/details`, false);
    if (res.ok && res.data) setTitleDetails(res.data);
  }

  function toggleTargetCity(cityId: number) {
    setForm((f) => ({
      ...f,
      targetCityIds: f.targetCityIds.includes(cityId)
        ? f.targetCityIds.filter((id) => id !== cityId)
        : [...f.targetCityIds, cityId],
    }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedJob) return;
    setSaving(true);
    setModalMsg(null);
    const res = await apiClient.put<AdminJobDetail>(`/api/v1/admin/jobs/${selectedJob.id}`, {
      parentInstitutionId: form.parentInstitutionId,
      subInstitutionId: form.subInstitutionId,
      institutionId: form.institutionId,
      personelTypeId: form.personelTypeId,
      titleId: form.titleId,
      titleDetailId: form.titleDetailId > 0 ? form.titleDetailId : null,
      assignmentType: form.assignmentType,
      disabilitySituation: form.disabilitySituation,
      isActive: form.isActive,
      targetCityIds: form.targetCityIds,
    });
    setSaving(false);
    if (res.ok && res.data) {
      setSelectedJob(res.data);
      setModalMsg({ type: "success", text: "İlan başarıyla güncellendi." });
      void load(page, searchQuery, statusFilter);
    } else {
      setModalMsg({ type: "error", text: res.errors?.join(" ") || res.message });
    }
  }

  async function handleQuickToggle(jobId: number) {
    const res = await apiClient.post(`/api/v1/admin/jobs/${jobId}/toggle-status`);
    if (res.ok) {
      setFeedback({ type: "success", text: `#${jobId} ilan durumu değiştirildi.` });
      await load(page, searchQuery, statusFilter);
    } else {
      setFeedback({ type: "error", text: res.message });
    }
  }

  async function handleDelete() {
    if (!selectedJob) return;
    setSaving(true);
    const res = await apiClient.del(`/api/v1/admin/jobs/${selectedJob.id}`);
    setSaving(false);
    if (res.ok) {
      setFeedback({ type: "success", text: `#${selectedJob.id} numaralı ilan silindi.` });
      setSelectedJob(null);
      setConfirmDelete(false);
      await load(page, searchQuery, statusFilter);
    } else {
      setModalMsg({ type: "error", text: res.message });
    }
  }

  return (
    <div className="space-y-6">
      <div className="card-admin p-4 flex flex-col lg:flex-row gap-3">
        <form
          onSubmit={(e) => { e.preventDefault(); setPage(1); setSearchQuery(searchInput.trim()); }}
          className="flex flex-1 gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Ad soyad, e-posta, telefon, kurum veya ünvan ara..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#0A2540] text-white text-sm font-bold cursor-pointer">Ara</button>
        </form>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ["all", "Tümü"],
              ["active", "Aktif"],
              ["inactive", "Pasif"],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => { setStatusFilter(k); setPage(1); }}
              className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                statusFilter === k ? "bg-[#0A2540] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {lbl}
            </button>
          ))}
          <button type="button" onClick={() => void load(page, searchQuery, statusFilter)} className="p-2 rounded-xl border border-slate-300 text-slate-700 cursor-pointer">
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {feedback && (
        <div className={`p-3.5 rounded-xl border text-sm font-medium ${feedback.type === "success" ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-rose-50 border-rose-200 text-rose-800"}`}>
          {feedback.text}
        </div>
      )}

      <div className="card-admin p-5 space-y-4">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="py-12 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-[#0A2540]" /></div>
          ) : !data || data.items.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">İlan bulunamadı.</p>
          ) : (
            <table className="w-full text-sm text-left min-w-[900px]">
              <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3 pr-3">#</th>
                  <th className="py-3 pr-3">Üye</th>
                  <th className="py-3 pr-3">İl / Kurum</th>
                  <th className="py-3 pr-3">Ünvan</th>
                  <th className="py-3 pr-3">Talep</th>
                  <th className="py-3 pr-3">Durum</th>
                  <th className="py-3 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((j) => (
                  <tr key={j.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-3 font-bold text-slate-500">#{j.id}</td>
                    <td className="py-3 pr-3">
                      <p className="font-bold text-[#0A2540]">{j.userFullName}</p>
                      <p className="text-xs text-slate-500">{j.userPhoneNumber || j.userEmail}</p>
                    </td>
                    <td className="py-3 pr-3 text-xs text-slate-700 max-w-[260px]">
                      <p className="font-bold text-[#0A2540]">{j.cityName}</p>
                      <p className="line-clamp-1">{j.subInstitutionName} · {j.institutionName}</p>
                    </td>
                    <td className="py-3 pr-3 text-xs text-slate-700">{j.titleName}</td>
                    <td className="py-3 pr-3 text-xs text-slate-600">{j.sentActionsCount} / {j.receivedActionsCount}</td>
                    <td className="py-3 pr-3">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${j.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-200 text-slate-600"}`}>
                        {j.isActive ? "Aktif" : "Pasif"}
                      </span>
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <div className="inline-flex gap-1.5">
                        <button type="button" onClick={() => void handleQuickToggle(j.id)} className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer" title="Aktif/Pasif Değiştir">
                          <Power className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => void openJob(j.id)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0A2540] text-white text-xs font-bold cursor-pointer">
                          <Edit3 className="w-3.5 h-3.5" /> Düzenle
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {data && <Pagination page={data.page} totalPages={data.totalPages} totalCount={data.totalCount} onPageChange={setPage} />}
      </div>

      {/* Edit Modal */}
      {(modalLoading || selectedJob) && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden my-8 max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
              <h3 className="font-display text-lg font-extrabold text-[#0A2540]">
                {selectedJob ? `İlan #${selectedJob.id} — ${selectedJob.userFullName}` : "Yükleniyor..."}
              </h3>
              <button type="button" onClick={() => { setSelectedJob(null); setModalLoading(false); }} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            {modalLoading || !selectedJob ? (
              <div className="py-16 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-[#0A2540]" /></div>
            ) : (
              <form onSubmit={handleSave} className="p-6 space-y-5 overflow-y-auto">
                <p className="text-xs text-slate-500">
                  Oluşturulma: {formatDateTime(selectedJob.createdAtUtc)} · {selectedJob.userEmail} · {selectedJob.userPhoneNumber}
                </p>

                {modalMsg && (
                  <div className={`p-3 rounded-xl border text-sm font-medium flex items-center gap-2 ${modalMsg.type === "success" ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-rose-50 border-rose-200 text-rose-800"}`}>
                    {modalMsg.type === "success" && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                    {modalMsg.text}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Üst Kurum</label>
                    <select value={form.parentInstitutionId} onChange={(e) => void onParentChange(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" required>
                      <option value={0}>Seçin</option>
                      {parents.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Alt Kurum</label>
                    <select value={form.subInstitutionId} onChange={(e) => void onSubChange(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" required>
                      <option value={0}>Seçin</option>
                      {subs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-slate-600 mb-1">Kurum</label>
                    <select value={form.institutionId} onChange={(e) => setForm({ ...form, institutionId: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" required>
                      <option value={0}>Seçin</option>
                      {institutions.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Personel Türü</label>
                    <select value={form.personelTypeId} onChange={(e) => void onPersonelTypeChange(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" required>
                      <option value={0}>Seçin</option>
                      {personelTypes.map((p) => <option key={p.id} value={p.id}>{p.description}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Ünvan</label>
                    <select value={form.titleId} onChange={(e) => void onTitleChange(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" required>
                      <option value={0}>Seçin</option>
                      {titles.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Branş / Alt Ünvan</label>
                    <select value={form.titleDetailId} onChange={(e) => setForm({ ...form, titleDetailId: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                      <option value={0}>Yok / Seçilmedi</option>
                      {titleDetails.map((td) => <option key={td.id} value={td.id}>{td.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Atama Şekli</label>
                    <select value={form.assignmentType} onChange={(e) => setForm({ ...form, assignmentType: Number(e.target.value) as AssignmentType })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                      <option value={0}>696 KHK</option>
                      <option value={1}>İŞKUR</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap gap-6 text-xs font-bold text-slate-700">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> İlan Aktif
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={form.disabilitySituation} onChange={(e) => setForm({ ...form, disabilitySituation: e.target.checked })} /> Engelli Durumu
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">
                    Hedef İller ({form.targetCityIds.length} seçili)
                  </label>
                  <div className="max-h-44 overflow-y-auto border border-slate-200 rounded-xl p-3 grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-xs">
                    {cities.map((c) => {
                      const checked = form.targetCityIds.includes(c.id);
                      return (
                        <label key={c.id} className={`flex items-center gap-1.5 px-2 py-1 rounded-lg cursor-pointer ${checked ? "bg-blue-50 text-blue-800 font-bold" : "text-slate-600 hover:bg-slate-50"}`}>
                          <input type="checkbox" checked={checked} onChange={() => toggleTargetCity(c.id)} />
                          {c.name}
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                  <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A2540] text-white text-xs font-bold cursor-pointer disabled:opacity-50">
                    {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Değişiklikleri Kaydet
                  </button>

                  {confirmDelete ? (
                    <div className="flex items-center gap-2">
                      <button type="button" disabled={saving} onClick={() => void handleDelete()} className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer">Kalıcı Sil</button>
                      <button type="button" onClick={() => setConfirmDelete(false)} className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer">İptal</button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => setConfirmDelete(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" /> İlanı Sil
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function IlanlarPage() {
  return (
    <AdminShell title="Becayiş İlanları" requireAdmin>
      <IlanlarContent />
    </AdminShell>
  );
}
