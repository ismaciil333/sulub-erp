"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { api } from "@/lib/api";
import { Plus, Search, X, Loader2, Building2, Globe, Phone, Mail, Edit2, Trash2, AlertTriangle } from "lucide-react";

interface Supplier {
  id: number; name: string; contact_person: string; phone: string; email: string;
  address: string; country: string; payment_terms: string;
  outstanding_debt: number; total_purchased: number; is_active: boolean; created_at: string;
}

const COUNTRY_FLAG: Record<string, string> = {
  "UAE": "🇦🇪", "China": "🇨🇳", "Kenya": "🇰🇪", "Ethiopia": "🇪🇹",
  "Djibouti": "🇩🇯", "Somalia": "🇸🇴", "Turkey": "🇹🇷", "Germany": "🇩🇪",
  "Japan": "🇯🇵", "India": "🇮🇳",
};

const fmtCurrency = (n: number) =>
  `ETB ${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n)}`;

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editSupplier, setEditSupplier] = useState<Supplier | null>(null);
  const [formError, setFormError] = useState("");
  const [formLoading, setFormLoading] = useState(false);

  const searchTimeout = useRef<ReturnType<typeof setTimeout>>();

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.getSuppliers({ search: search || undefined });
      setSuppliers(res.items || []);
      setTotal(res.total || 0);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [search]);

  useEffect(() => {
    clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(load, 300);
    return () => clearTimeout(searchTimeout.current);
  }, [load]);

  const deleteSupplier = async (id: number) => {
    if (!confirm("Archive this supplier?")) return;
    try {
      await api.deleteSupplier(id);
      load();
    } catch (e: any) { alert(e.message); }
  };

  const SupplierModal = () => {
    const [form, setForm] = useState({
      name: editSupplier?.name || "",
      contact_person: editSupplier?.contact_person || "",
      phone: editSupplier?.phone || "",
      email: editSupplier?.email || "",
      address: editSupplier?.address || "",
      country: editSupplier?.country || "UAE",
      payment_terms: editSupplier?.payment_terms || "",
      notes: "",
    });

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setFormLoading(true);
      setFormError("");
      try {
        if (editSupplier) {
          await api.updateSupplier(editSupplier.id, form);
        } else {
          await api.createSupplier(form);
        }
        setShowModal(false);
        setEditSupplier(null);
        load();
      } catch (err: any) {
        setFormError(err.message || "Failed to save");
      } finally {
        setFormLoading(false);
      }
    };

    return (
      <div className="modal-backdrop" onClick={() => { setShowModal(false); setEditSupplier(null); }}>
        <div className="modal-box" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <h2 className="text-white font-semibold">{editSupplier ? "Edit Supplier" : "New Supplier"}</h2>
            <button onClick={() => { setShowModal(false); setEditSupplier(null); }} className="text-[var(--text-muted)] hover:text-white"><X size={18} /></button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="input-label">Supplier Name *</label>
              <input className="input" required value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                placeholder="Al-Faris Auto Parts Dubai" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="input-label">Contact Person</label>
                <input className="input" value={form.contact_person}
                  onChange={e => setForm({ ...form, contact_person: e.target.value })} />
              </div>
              <div>
                <label className="input-label">Country</label>
                <select className="input" value={form.country}
                  onChange={e => setForm({ ...form, country: e.target.value })}>
                  {["UAE", "China", "Kenya", "Ethiopia", "Djibouti", "Turkey", "Germany", "Japan", "India", "Other"].map(c =>
                    <option key={c} value={c}>{COUNTRY_FLAG[c] || "🌍"} {c}</option>
                  )}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="input-label">Phone</label>
                <input className="input" value={form.phone}
                  onChange={e => setForm({ ...form, phone: e.target.value })}
                  placeholder="+971501234567" />
              </div>
              <div>
                <label className="input-label">Email</label>
                <input className="input" type="email" value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="input-label">Payment Terms</label>
              <input className="input" value={form.payment_terms}
                onChange={e => setForm({ ...form, payment_terms: e.target.value })}
                placeholder="Net 30, 50% upfront, etc." />
            </div>
            <div>
              <label className="input-label">Address</label>
              <input className="input" value={form.address}
                onChange={e => setForm({ ...form, address: e.target.value })} />
            </div>
            {formError && <p className="text-[var(--danger)] text-sm">{formError}</p>}
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => { setShowModal(false); setEditSupplier(null); }}
                className="btn btn-secondary flex-1">Cancel</button>
              <button type="submit" disabled={formLoading} className="btn btn-primary flex-1">
                {formLoading ? <Loader2 size={14} className="animate-spin" /> : editSupplier ? "Update" : "Add Supplier"}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  const totalDebt = suppliers.reduce((s, sup) => s + sup.outstanding_debt, 0);
  const totalPurchased = suppliers.reduce((s, sup) => s + sup.total_purchased, 0);

  return (
    <div className="erp-layout">
      {showModal && <SupplierModal />}
      <Sidebar />
      <main className="erp-main">
        <Topbar title="Supplier Management" />
        <div className="erp-content space-y-5">

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="page-title">Suppliers</h1>
              <p className="page-subtitle">{total} active suppliers · Dubai / China / East Africa supply chain</p>
            </div>
            <button onClick={() => { setEditSupplier(null); setShowModal(true); }} className="btn btn-primary">
              <Plus size={16} /> New Supplier
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: "Total Suppliers", value: total, icon: Building2, color: "text-[var(--accent)]" },
              { label: "Total Purchased", value: fmtCurrency(totalPurchased), icon: Globe, color: "text-[var(--success)]" },
              { label: "Outstanding Debt", value: fmtCurrency(totalDebt), icon: AlertTriangle, color: totalDebt > 0 ? "text-[var(--danger)]" : "text-[var(--success)]" },
              { label: "Countries", value: [...new Set(suppliers.map(s => s.country).filter(Boolean))].length, icon: Globe, color: "text-purple-400" },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="card flex items-center gap-3 py-3">
                <Icon size={16} className={color} />
                <div>
                  <div className="text-white font-bold text-sm">{value}</div>
                  <div className="text-[var(--text-muted)] text-xs">{label}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Search */}
          <div className="relative max-w-md">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input className="input pl-9" placeholder="Search by name, country, or contact..."
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>

          {/* Table */}
          <div className="table-container">
            {loading ? (
              <div className="flex items-center justify-center py-16"><Loader2 size={24} className="animate-spin text-[var(--accent)]" /></div>
            ) : suppliers.length === 0 ? (
              <div className="text-center py-16 text-[var(--text-muted)]">
                <Building2 size={40} className="mx-auto mb-3 opacity-30" />
                <p className="text-sm">No suppliers found. <button onClick={() => setShowModal(true)} className="text-[var(--accent)] underline">Add first supplier</button></p>
              </div>
            ) : (
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Supplier</th>
                    <th>Country</th>
                    <th>Contact</th>
                    <th>Payment Terms</th>
                    <th>Total Purchased</th>
                    <th>Outstanding Debt</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {suppliers.map(sup => (
                    <tr key={sup.id}>
                      <td>
                        <div className="text-white font-medium">{sup.name}</div>
                        <div className="text-[var(--text-muted)] text-xs">{sup.address}</div>
                      </td>
                      <td className="text-[var(--text-secondary)]">
                        {COUNTRY_FLAG[sup.country] || "🌍"} {sup.country}
                      </td>
                      <td>
                        {sup.contact_person && <div className="text-sm text-white">{sup.contact_person}</div>}
                        {sup.phone && <div className="text-xs text-[var(--text-muted)] flex items-center gap-1"><Phone size={10} />{sup.phone}</div>}
                        {sup.email && <div className="text-xs text-[var(--text-muted)] flex items-center gap-1"><Mail size={10} />{sup.email}</div>}
                      </td>
                      <td className="text-[var(--text-secondary)] text-sm">{sup.payment_terms || "-"}</td>
                      <td className="text-[var(--success)] font-medium">{fmtCurrency(sup.total_purchased)}</td>
                      <td className={sup.outstanding_debt > 0 ? "text-[var(--danger)] font-medium" : "text-[var(--text-muted)]"}>
                        {fmtCurrency(sup.outstanding_debt)}
                      </td>
                      <td>
                        <div className="flex gap-1">
                          <button onClick={() => { setEditSupplier(sup); setShowModal(true); }}
                            className="btn btn-secondary text-xs px-2 py-1"><Edit2 size={12} /></button>
                          <button onClick={() => deleteSupplier(sup.id)}
                            className="btn btn-secondary text-xs px-2 py-1 text-[var(--danger)]"><Trash2 size={12} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
