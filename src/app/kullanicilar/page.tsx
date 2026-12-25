"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Crown,
  KeyRound,
  Loader2,
  Lock,
  RefreshCw,
  Search,
  Trash2,
  Unlock,
  UserCog,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { Pagination } from "@/components/Pagination";
import { apiClient } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { AdminUserDetail, AdminUserListItem, GenderType, PagedResult } from "@/types/api";

const AVAILABLE_ROLES = ["Admin", "Mutemet", "Premium"] as const;

function KullanicilarContent() {
  const [data, setData] = useState<PagedResult<AdminUserListItem> | null>(null);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Modal state
  const [selectedUser, setSelectedUser] = useState<AdminUserDetail | null>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [form, setForm] = useState({
    name: "",
    surname: "",
    email: "",
    phoneNumber: "",
    gender: 1 as GenderType,
    emailConfirmed: true,
    phoneNumberConfirmed: true,
  });
  const [roles, setRoles] = useState<string[]>([]);
  const [newPassword, setNewPassword] = useState("");
  const [modalMsg, setModalMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const load = useCallback(async (targetPage: number, query: string) => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(targetPage), pageSize: "20" });
    if (query.trim()) params.set("search", query.trim());
    const res = await apiClient.get<PagedResult<AdminUserListItem>>(`/api/v1/admin/users?${params.toString()}`);
    if (res.ok && res.data) setData(res.data);
    else setFeedback({ type: "error", text: res.message || "Kullanıcılar yüklenemedi." });
    setLoading(false);
  }, []);

  useEffect(() => {
    void load(page, searchQuery);
  }, [load, page, searchQuery]);

  async function openUser(userId: string) {
    setModalLoading(true);
    setModalMsg(null);
    setConfirmDelete(false);
    setNewPassword("");
    setSelectedUser(null);
    const res = await apiClient.get<AdminUserDetail>(`/api/v1/admin/users/${encodeURIComponent(userId)}`);
    setModalLoading(false);
    if (res.ok && res.data) {
      setSelectedUser(res.data);
      setForm({
        name: res.data.name,
        surname: res.data.surname,
        email: res.data.email,
        phoneNumber: res.data.phoneNumber ?? "",
        gender: res.data.gender,
        emailConfirmed: res.data.emailConfirmed,
        phoneNumberConfirmed: res.data.phoneNumberConfirmed,
      });
      setRoles(Array.isArray(res.data.roles) ? res.data.roles : []);
    } else {
      setFeedback({ type: "error", text: res.message || "Kullanıcı detayı alınamadı." });
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedUser) return;
    setSaving(true);
    setModalMsg(null);
    const res = await apiClient.put<AdminUserDetail>(
      `/api/v1/admin/users/${encodeURIComponent(selectedUser.id)}`,
      {
        ...form,
        phoneNumber: form.phoneNumber.trim() || null,
      }
    );
    setSaving(false);
    if (res.ok && res.data) {
      setSelectedUser(res.data);
      if (Array.isArray(res.data.roles)) {
        setRoles(res.data.roles);
      }
      setModalMsg({ type: "success", text: "Kullanıcı bilgileri güncellendi." });
      void load(page, searchQuery);
    } else {
      setModalMsg({ type: "error", text: res.errors?.join(" ") || res.message });
    }
  }

  async function handleSaveRoles() {
    if (!selectedUser) return;
    setSaving(true);
    setModalMsg(null);
    const allowedRoles = new Set<string>(AVAILABLE_ROLES);
    const payloadRoles = (Array.isArray(roles) ? roles : []).filter((r) => allowedRoles.has(r));
    const userId = selectedUser.id;
    const res = await apiClient.put<string[]>(
      `/api/v1/admin/users/${encodeURIComponent(userId)}/roles`,
      { roles: payloadRoles }
    );
    if (res.ok) {
      const updatedRoles = Array.isArray(res.data) ? res.data : payloadRoles;
      setRoles(updatedRoles);
      setSelectedUser((prev) => (prev ? { ...prev, roles: updatedRoles } : prev));
      const detailRes = await apiClient.get<AdminUserDetail>(
        `/api/v1/admin/users/${encodeURIComponent(userId)}`
      );
      if (detailRes.ok && detailRes.data) {
        setSelectedUser(detailRes.data);
        setRoles(Array.isArray(detailRes.data.roles) ? detailRes.data.roles : updatedRoles);
      }
      setModalMsg({ type: "success", text: "Roller güncellendi." });
    } else {
      setModalMsg({
        type: "error",
        text: res.errors?.join(" ") || res.message || "Roller güncellenemedi.",
      });
    }
    setSaving(false);
  }

  async function handleResetPassword() {
    if (!selectedUser || newPassword.length < 6) {
      setModalMsg({ type: "error", text: "Yeni şifre en az 6 karakter olmalıdır." });
      return;
    }
    setSaving(true);
    setModalMsg(null);
    const res = await apiClient.post(
      `/api/v1/admin/users/${encodeURIComponent(selectedUser.id)}/reset-password`,
      { newPassword }
    );
    setSaving(false);
    if (res.ok) {
      setNewPassword("");
      setModalMsg({ type: "success", text: "Kullanıcı şifresi sıfırlandı." });
    } else {
      setModalMsg({ type: "error", text: res.message });
    }
  }

  async function handleToggleLock() {
    if (!selectedUser) return;
    setSaving(true);
    setModalMsg(null);
    const lockAccount = !selectedUser.isLockedOut;
    const res = await apiClient.post(
      `/api/v1/admin/users/${encodeURIComponent(selectedUser.id)}/lockout`,
      { lockAccount, lockoutDays: 365 }
    );
    setSaving(false);
    if (res.ok) {
      await openUser(selectedUser.id);
      setModalMsg({ type: "success", text: lockAccount ? "Hesap kilitlendi." : "Hesap kilidi açıldı." });
      void load(page, searchQuery);
    } else {
      setModalMsg({ type: "error", text: res.message });
    }
  }

  async function handleDeleteUser() {
    if (!selectedUser) return;
    setSaving(true);
    const res = await apiClient.del(`/api/v1/admin/users/${encodeURIComponent(selectedUser.id)}`);
    setSaving(false);
    if (res.ok) {
      setFeedback({ type: "success", text: `${selectedUser.name} ${selectedUser.surname} silindi.` });
      setSelectedUser(null);
      setConfirmDelete(false);
      void load(page, searchQuery);
    } else {
      setModalMsg({ type: "error", text: res.message || "Kullanıcı silinemedi." });
    }
  }

  function toggleRole(r: string) {
    setRoles((prev) => {
      const current = Array.isArray(prev) ? prev : [];
      return current.includes(r) ? current.filter((x) => x !== r) : [...current, r];
    });
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => { e.preventDefault(); setPage(1); setSearchQuery(searchInput.trim()); }}
        className="card-admin p-4 flex flex-col sm:flex-row gap-3"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Ad, soyad, e-posta veya telefon ara..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div className="flex gap-2">
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#0A2540] text-white text-sm font-bold cursor-pointer">Ara</button>
          {searchQuery && (
            <button type="button" onClick={() => { setSearchInput(""); setSearchQuery(""); setPage(1); }} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 cursor-pointer">Temizle</button>
          )}
          <button type="button" onClick={() => void load(page, searchQuery)} className="px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 cursor-pointer"><RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /></button>
        </div>
      </form>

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
            <p className="py-10 text-center text-sm text-slate-500">Kullanıcı bulunamadı.</p>
          ) : (
            <table className="w-full text-sm text-left min-w-[760px]">
              <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3 pr-3">Ad Soyad</th>
                  <th className="py-3 pr-3">E-posta</th>
                  <th className="py-3 pr-3">Telefon</th>
                  <th className="py-3 pr-3">Durum</th>
                  <th className="py-3 pr-3">Kayıt Tarihi</th>
                  <th className="py-3 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-3 font-bold text-[#0A2540]">{u.name} {u.surname}</td>
                    <td className="py-3 pr-3 text-slate-600">{u.email}</td>
                    <td className="py-3 pr-3 text-slate-600">{u.phoneNumber || "-"}</td>
                    <td className="py-3 pr-3">
                      <div className="flex flex-wrap gap-1">
                        {u.isLockedOut ? (
                          <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-bold">Kilitli</span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">Aktif</span>
                        )}
                        {u.phoneNumberConfirmed && (
                          <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold">SMS Onaylı</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 pr-3 text-xs text-slate-500 whitespace-nowrap">{formatDateTime(u.createdAtUtc)}</td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void openUser(u.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A2540] hover:bg-[#0F3256] text-white text-xs font-bold cursor-pointer"
                      >
                        <UserCog className="w-3.5 h-3.5" /> Yönet
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {data && <Pagination page={data.page} totalPages={data.totalPages} totalCount={data.totalCount} onPageChange={setPage} />}
      </div>

      {/* User Detail / Edit Modal */}
      {(modalLoading || selectedUser) && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden my-8 max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
              <h3 className="font-display text-lg font-extrabold text-[#0A2540]">
                {selectedUser ? `${selectedUser.name} ${selectedUser.surname}` : "Yükleniyor..."}
              </h3>
              <button type="button" onClick={() => { setSelectedUser(null); setModalLoading(false); }} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            {modalLoading || !selectedUser ? (
              <div className="py-16 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-[#0A2540]" /></div>
            ) : (
              <div className="p-6 space-y-6 overflow-y-auto">
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-semibold text-slate-700">İlan: {selectedUser.jobCount}</span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-semibold text-slate-700">Ödeme: {selectedUser.paymentCount}</span>
                  {selectedUser.isPremium && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 font-bold">
                      <Crown className="w-3.5 h-3.5" /> Premium {selectedUser.premiumExpiresAtUtc ? `(${formatDateTime(selectedUser.premiumExpiresAtUtc)})` : ""}
                    </span>
                  )}
                  {selectedUser.isLockedOut && (
                    <span className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-800 font-bold">Kilitli</span>
                  )}
                </div>

                {modalMsg && (
                  <div className={`p-3 rounded-xl border text-sm font-medium flex items-center gap-2 ${modalMsg.type === "success" ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-rose-50 border-rose-200 text-rose-800"}`}>
                    {modalMsg.type === "success" && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                    {modalMsg.text}
                  </div>
                )}

                {/* Profile Form */}
                <form onSubmit={handleSaveProfile} className="space-y-3 pb-5 border-b border-slate-100">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Profil Bilgileri</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ad" className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm" required />
                    <input value={form.surname} onChange={(e) => setForm({ ...form, surname: e.target.value })} placeholder="Soyad" className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm" required />
                    <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="E-posta" type="email" className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm" required />
                    <input value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} placeholder="Telefon" className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-700">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={form.emailConfirmed} onChange={(e) => setForm({ ...form, emailConfirmed: e.target.checked })} /> E-posta Onaylı
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={form.phoneNumberConfirmed} onChange={(e) => setForm({ ...form, phoneNumberConfirmed: e.target.checked })} /> Telefon (SMS) Onaylı
                    </label>
                  </div>
                  <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#0A2540] text-white text-xs font-bold cursor-pointer disabled:opacity-50">
                    Bilgileri Kaydet
                  </button>
                </form>

                {/* Roles */}
                <div className="space-y-3 pb-5 border-b border-slate-100">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Roller</h4>
                  <div className="flex flex-wrap gap-2">
                    {AVAILABLE_ROLES.map((r) => {
                      const active = (Array.isArray(roles) ? roles : []).includes(r);
                      return (
                        <button
                          key={r}
                          type="button"
                          onClick={() => toggleRole(r)}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                            active ? "bg-blue-600 text-white border-blue-600" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                          }`}
                        >
                          {r}
                        </button>
                      );
                    })}
                  </div>
                  <button type="button" disabled={saving} onClick={() => void handleSaveRoles()} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50">
                    Rolleri Güncelle
                  </button>
                </div>

                {/* Password Reset */}
                <div className="space-y-2 pb-5 border-b border-slate-100">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Şifre Sıfırlama</h4>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Yeni şifre (en az 6 karakter)"
                      className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                    <button type="button" disabled={saving} onClick={() => void handleResetPassword()} className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold cursor-pointer">
                      <KeyRound className="w-3.5 h-3.5" /> Şifreyi Değiştir
                    </button>
                  </div>
                </div>

                {/* Lock & Delete */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleToggleLock()}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                      selectedUser.isLockedOut ? "bg-emerald-600 text-white" : "bg-amber-500 text-white"
                    }`}
                  >
                    {selectedUser.isLockedOut ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                    {selectedUser.isLockedOut ? "Hesap Kilidini Aç" : "Hesabı Kilitle"}
                  </button>

                  {confirmDelete ? (
                    <div className="flex items-center gap-2">
                      <button type="button" disabled={saving} onClick={() => void handleDeleteUser()} className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer">Kalıcı Sil</button>
                      <button type="button" onClick={() => setConfirmDelete(false)} className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer">İptal</button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => setConfirmDelete(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" /> Kullanıcıyı Sil
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function KullanicilarPage() {
  return (
    <AdminShell title="Kullanıcı Yönetimi" requireAdmin>
      <KullanicilarContent />
    </AdminShell>
  );
}
