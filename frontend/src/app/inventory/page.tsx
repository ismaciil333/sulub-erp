"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { api } from "@/lib/api";
import { useTranslation } from "react-i18next";
import {
  Plus, Search, Filter, Package, AlertTriangle,
  Edit2, Trash2, ArrowUpDown, X, Loader2, BarChart2, Save
} from "lucide-react";

interface Part {
  id: number; sku: string; name: string; category: string; category_id: number;
  cost_price: number; selling_price: number; unit: string; reorder_level: number;
  location_bin: string | null; total_stock: number; status: string; is_active: boolean;
}
interface Category { id: number; name: string; code: string }
interface Warehouse { id: number; name: string }

const fmtCurrency = (n: number) =>
  new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

// ── Modal: Add Part ───────────────────────────────────────────────────────────
function AddPartModal({
  categories, onClose, onSaved,
}: { categories: Category[]; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation();
  const [form, setForm] = useState({
    sku: "", name: "", category_id: categories[0]?.id || 1,
    cost_price: 0, selling_price: 0, unit: "pcs", reorder_level: 5, location_bin: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      await api.createPart({ ...form, category_id: Number(form.category_id) });
      onSaved();
    } catch (err: any) {
      setError(err.message || t("common.error"));
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="text-white font-semibold">{t("inventory.add_part")}</h2>
          <button onClick={onClose} className="text-[var(--text-muted)] hover:text-white"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="input-label">{t("inventory.fields.sku")}</label>
              <input className="input" required value={form.sku}
                onChange={e => setForm({ ...form, sku: e.target.value })}
                placeholder="TYR-195-65-R15" />
            </div>
            <div>
              <label className="input-label">{t("inventory.fields.unit")}</label>
              <select className="input" value={form.unit}
                onChange={e => setForm({ ...form, unit: e.target.value })}>
                {["pcs", "set", "liter", "kg", "box"].map(u => <option key={u}>{u}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="input-label">{t("inventory.fields.part_name")}</label>
            <input className="input" required value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              placeholder="Toyota Hilux Oil Filter" />
          </div>
          <div>
            <label className="input-label">{t("inventory.fields.category")}</label>
            <select className="input" value={form.category_id}
              onChange={e => setForm({ ...form, category_id: Number(e.target.value) })}>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="input-label">{t("inventory.fields.cost_price")}</label>
              <input className="input" type="number" min="0" step="0.01" value={form.cost_price}
                onChange={e => setForm({ ...form, cost_price: Number(e.target.value) })} />
            </div>
            <div>
              <label className="input-label">{t("inventory.fields.sell_price")}</label>
              <input className="input" type="number" min="0" step="0.01" value={form.selling_price}
                onChange={e => setForm({ ...form, selling_price: Number(e.target.value) })} />
            </div>
            <div>
              <label className="input-label">{t("inventory.fields.reorder_at")}</label>
              <input className="input" type="number" min="0" value={form.reorder_level}
                onChange={e => setForm({ ...form, reorder_level: Number(e.target.value) })} />
            </div>
          </div>
          <div>
            <label className="input-label">{t("inventory.fields.bin_location")}</label>
            <input className="input" value={form.location_bin}
              onChange={e => setForm({ ...form, location_bin: e.target.value })}
              placeholder="A1-B3" />
          </div>
          {error && <p className="text-[var(--danger)] text-sm">{error}</p>}
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn btn-secondary flex-1">{t("inventory.cancel")}</button>
            <button type="submit" disabled={loading} className="btn btn-primary flex-1">
              {loading ? <Loader2 size={14} className="animate-spin" /> : <><Plus size={14} /> {t("inventory.create_part")}</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Modal: Edit Part ──────────────────────────────────────────────────────────
function EditPartModal({
  part, categories, onClose, onSaved,
}: { part: Part; categories: Category[]; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation();
  const [form, setForm] = useState({
    name: part.name,
    category_id: part.category_id,
    cost_price: part.cost_price,
    selling_price: part.selling_price,
    unit: part.unit,
    reorder_level: part.reorder_level,
    location_bin: part.location_bin || "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      await api.updatePart(part.id, { ...form, category_id: Number(form.category_id) });
      onSaved();
    } catch (err: any) {
      setError(err.message || t("common.error"));
    } finally { setLoading(false); }
  };

  const margin = form.selling_price > 0
    ? ((form.selling_price - form.cost_price) / form.selling_price * 100).toFixed(1)
    : "0.0";

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="text-white font-semibold">{t("inventory.edit_part")}</h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5 font-mono">{part.sku}</p>
          </div>
          <button onClick={onClose} className="text-[var(--text-muted)] hover:text-white"><X size={18} /></button>
        </div>

        {/* Live margin preview */}
        <div className="mb-4 px-3 py-2 rounded-lg bg-[var(--bg-hover)] border border-[var(--border)] flex items-center justify-between">
          <span className="text-xs text-[var(--text-muted)]">{t("inventory.fields.live_margin")}</span>
          <span className={`text-sm font-bold ${Number(margin) >= 20 ? "text-[var(--success)]" : Number(margin) >= 10 ? "text-amber-400" : "text-[var(--danger)]"}`}>
            {margin}%
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="input-label">{t("inventory.fields.part_name")}</label>
            <input className="input" required value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="input-label">{t("inventory.fields.category")}</label>
              <select className="input" value={form.category_id}
                onChange={e => setForm({ ...form, category_id: Number(e.target.value) })}>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="input-label">{t("inventory.fields.unit")}</label>
              <select className="input" value={form.unit}
                onChange={e => setForm({ ...form, unit: e.target.value })}>
                {["pcs", "set", "liter", "kg", "box"].map(u => <option key={u}>{u}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="input-label">{t("inventory.fields.cost_price")}</label>
              <input className="input" type="number" min="0" step="0.01" value={form.cost_price}
                onChange={e => setForm({ ...form, cost_price: Number(e.target.value) })} />
            </div>
            <div>
              <label className="input-label">{t("inventory.fields.sell_price")}</label>
              <input className="input" type="number" min="0" step="0.01" value={form.selling_price}
                onChange={e => setForm({ ...form, selling_price: Number(e.target.value) })} />
            </div>
            <div>
              <label className="input-label">{t("inventory.fields.reorder_at")}</label>
              <input className="input" type="number" min="0" value={form.reorder_level}
                onChange={e => setForm({ ...form, reorder_level: Number(e.target.value) })} />
            </div>
          </div>
          <div>
            <label className="input-label">{t("inventory.fields.bin_location")}</label>
            <input className="input" value={form.location_bin}
              onChange={e => setForm({ ...form, location_bin: e.target.value })}
              placeholder="A1-B3" />
          </div>
          {error && <p className="text-[var(--danger)] text-sm">{error}</p>}
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn btn-secondary flex-1">{t("inventory.cancel")}</button>
            <button type="submit" disabled={loading} className="btn btn-primary flex-1">
              {loading ? <Loader2 size={14} className="animate-spin" /> : <><Save size={14} /> {t("inventory.save_changes")}</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Modal: Adjust Stock ───────────────────────────────────────────────────────
function AdjustStockModal({
  part, warehouses, onClose, onSaved,
}: { part: Part; warehouses: Warehouse[]; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation();
  const [form, setForm] = useState({
    warehouse_id: warehouses[0]?.id || 1,
    quantity_change: 0, type: "in", reference: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      await api.adjustStock(part.id, {
        ...form,
        warehouse_id: Number(form.warehouse_id),
        quantity_change: Number(form.quantity_change),
      });
      onSaved();
    } catch (err: any) {
      setError(err.message || t("common.error"));
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box max-w-sm" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="text-white font-semibold">{t("inventory.adjust_stock")}</h2>
          <button onClick={onClose} className="text-[var(--text-muted)] hover:text-white"><X size={18} /></button>
        </div>
        <div className="mb-4 p-3 rounded-lg bg-[var(--bg-hover)] border border-[var(--border)]">
          <div className="text-white font-medium text-sm">{part.name}</div>
          <div className="text-[var(--text-muted)] text-xs">
            {part.sku} · {t("inventory.current_stock")}: <strong className="text-white">{part.total_stock}</strong> {part.unit}
          </div>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="input-label">{t("inventory.warehouse")}</label>
            <select className="input" value={form.warehouse_id}
              onChange={e => setForm({ ...form, warehouse_id: Number(e.target.value) })}>
              {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
          <div>
            <label className="input-label">{t("inventory.type")}</label>
            <div className="flex gap-2">
              {[["in", t("inventory.type_in")], ["out", t("inventory.type_out")], ["adjustment", t("inventory.type_adjust")]].map(([val, label]) => (
                <button key={val as string} type="button"
                  onClick={() => setForm({ ...form, type: val as string })}
                  className={`btn text-xs flex-1 ${form.type === val ? "btn-primary" : "btn-secondary"}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="input-label">{t("inventory.quantity_to_add")}</label>
            <input className="input" type="number" min="0.01" step="0.01" required
              value={form.quantity_change}
              onChange={e => setForm({ ...form, quantity_change: Number(e.target.value) })} />
          </div>
          <div>
            <label className="input-label">{t("inventory.reference")}</label>
            <input className="input" value={form.reference}
              onChange={e => setForm({ ...form, reference: e.target.value })}
              placeholder={t("inventory.reference_placeholder")} />
          </div>
          {error && <p className="text-[var(--danger)] text-sm">{error}</p>}
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn btn-secondary flex-1">{t("inventory.cancel")}</button>
            <button type="submit" disabled={loading} className="btn btn-primary flex-1">
              {loading ? <Loader2 size={14} className="animate-spin" /> : t("inventory.confirm")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function InventoryPage() {
  const { t } = useTranslation();
  const [parts, setParts] = useState<Part[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  // modal state
  const [modal, setModal] = useState<null | "add" | "edit" | "adjust">(null);
  const [activePart, setActivePart] = useState<Part | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<Part | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const searchTimeout = useRef<ReturnType<typeof setTimeout>>();

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [partsRes, catsRes, whsRes] = await Promise.all([
        api.getParts({ search: search || undefined, category_id: filterCat || undefined, status: filterStatus || undefined }),
        api.getCategories(),
        api.getWarehouses(),
      ]);
      setParts(partsRes.items || []);
      setTotal(partsRes.total || 0);
      setCategories(catsRes || []);
      setWarehouses(whsRes || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [search, filterCat, filterStatus]);

  useEffect(() => {
    clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(load, 300);
    return () => clearTimeout(searchTimeout.current);
  }, [load]);

  const handleDelete = async (part: Part) => {
    setDeleteLoading(true);
    try {
      await api.deletePart(part.id);
      setDeleteConfirm(null);
      load();
    } catch (e: any) {
      alert(e.message);
    } finally { setDeleteLoading(false); }
  };

  const closeModal = () => { setModal(null); setActivePart(null); };
  const savedAndClose = () => { closeModal(); load(); };

  const lowStock = parts.filter(p => p.status === "low_stock").length;
  const avgMargin = parts.length > 0
    ? parts.reduce((s, p) => s + (p.selling_price > 0 ? ((p.selling_price - p.cost_price) / p.selling_price) * 100 : 0), 0) / parts.length
    : 0;

  return (
    <div className="erp-layout">
      {/* Modals */}
      {modal === "add" && (
        <AddPartModal categories={categories} onClose={closeModal} onSaved={savedAndClose} />
      )}
      {modal === "edit" && activePart && (
        <EditPartModal part={activePart} categories={categories} onClose={closeModal} onSaved={savedAndClose} />
      )}
      {modal === "adjust" && activePart && (
        <AdjustStockModal part={activePart} warehouses={warehouses} onClose={closeModal} onSaved={savedAndClose} />
      )}

      {/* Delete confirm */}
      {deleteConfirm && (
        <div className="modal-backdrop" onClick={() => setDeleteConfirm(null)}>
          <div className="modal-box max-w-sm" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="text-white font-semibold">{t("inventory.delete_title")}</h2>
              <button onClick={() => setDeleteConfirm(null)} className="text-[var(--text-muted)] hover:text-white"><X size={18} /></button>
            </div>
            <div className="mb-5">
              <p className="text-[var(--text-secondary)] text-sm">
                {t("inventory.delete_confirm_1")}{" "}
                <strong className="text-white">{deleteConfirm.name}</strong>?
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                {t("inventory.delete_confirm_2")}
              </p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setDeleteConfirm(null)} className="btn btn-secondary flex-1">{t("inventory.cancel")}</button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                disabled={deleteLoading}
                className="btn flex-1 bg-[var(--danger)] hover:bg-red-600 text-white border-0">
                {deleteLoading ? <Loader2 size={14} className="animate-spin" /> : <><Trash2 size={14} /> {t("inventory.delete_btn")}</>}
              </button>
            </div>
          </div>
        </div>
      )}

      <Sidebar />
      <main className="erp-main">
        <Topbar title={t("inventory.title")} />
        <div className="erp-content space-y-5">

          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="page-title">{t("inventory.title")}</h1>
              <p className="page-subtitle">{total} {t("inventory.parts_registered")} · {lowStock} {t("inventory.low_stock_alerts")}</p>
            </div>
            <button onClick={() => setModal("add")} className="btn btn-primary">
              <Plus size={16} /> {t("inventory.add_part")}
            </button>
          </div>

          {/* Stats bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: t("inventory.total_parts"), value: total, icon: Package, color: "text-[var(--accent)]" },
              { label: t("inventory.status.low_stock"), value: lowStock, icon: AlertTriangle, color: lowStock > 0 ? "text-[var(--danger)]" : "text-[var(--success)]" },
              { label: t("inventory.avg_margin"), value: `${avgMargin.toFixed(1)}%`, icon: BarChart2, color: "text-[var(--success)]" },
              { label: t("inventory.categories"), value: categories.length, icon: Filter, color: "text-purple-400" },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="card flex items-center gap-3 py-3">
                <Icon size={16} className={color} />
                <div>
                  <div className="text-white font-bold">{value}</div>
                  <div className="text-[var(--text-muted)] text-xs">{label}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input className="input pl-9" placeholder={t("inventory.search_placeholder")}
                value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <select className="input w-auto min-w-[160px]" value={filterCat}
              onChange={e => setFilterCat(e.target.value)}>
              <option value="">{t("inventory.all_categories")}</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select className="input w-auto min-w-[140px]" value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}>
              <option value="">{t("inventory.all_status")}</option>
              <option value="low_stock">{t("inventory.status.low_stock")}</option>
              <option value="ok">{t("inventory.status.ok")}</option>
            </select>
            {(search || filterCat || filterStatus) && (
               <button onClick={() => { setSearch(""); setFilterCat(""); setFilterStatus(""); }}
                 className="btn btn-secondary text-xs">
                 <X size={12} /> {t("inventory.clear")}
               </button>
             )}
          </div>

          {/* Table */}
          <div className="table-container">
            {loading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 size={24} className="animate-spin text-[var(--accent)]" />
              </div>
            ) : parts.length === 0 ? (
              <div className="text-center py-16 text-[var(--text-muted)]">
                <Package size={40} className="mx-auto mb-3 opacity-30" />
                <p className="text-sm">
                  {t("inventory.no_parts")}{" "}
                  <button onClick={() => setModal("add")} className="text-[var(--accent)] underline">
                    {t("inventory.add_first_part")}
                  </button>
                </p>
              </div>
            ) : (
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>{t("inventory.table.sku")}</th>
                    <th>{t("inventory.table.name")}</th>
                    <th>{t("inventory.table.category")}</th>
                    <th>{t("inventory.table.stock")}</th>
                    <th>{t("inventory.table.cost_price")}</th>
                    <th>{t("inventory.table.selling_price")}</th>
                    <th>{t("inventory.table.margin")}</th>
                    <th>{t("inventory.table.status")}</th>
                    <th>{t("inventory.table.actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {parts.map(part => {
                    const m = part.selling_price > 0
                      ? ((part.selling_price - part.cost_price) / part.selling_price) * 100
                      : 0;
                    return (
                      <tr key={part.id}>
                        <td className="font-mono text-xs text-[var(--accent)]">{part.sku}</td>
                        <td className="text-white font-medium max-w-[200px] truncate">{part.name}</td>
                        <td className="text-[var(--text-secondary)]">{part.category}</td>
                        <td className={`font-bold ${part.status === "low_stock" ? "text-[var(--danger)]" : "text-white"}`}>
                          {part.total_stock}{" "}
                          <span className="text-xs text-[var(--text-muted)]">{part.unit}</span>
                        </td>
                        <td className="text-[var(--text-secondary)]">{fmtCurrency(part.cost_price)}</td>
                        <td className="text-white font-medium">{fmtCurrency(part.selling_price)}</td>
                        <td className={m >= 20 ? "text-[var(--success)]" : m >= 10 ? "text-amber-400" : "text-[var(--danger)]"}>
                          {m.toFixed(1)}%
                        </td>
                        <td>
                          {part.status === "low_stock"
                            ? <span className="badge badge-danger">{t("inventory.status.low_stock")}</span>
                            : <span className="badge badge-success">{t("inventory.status.ok")}</span>}
                        </td>
                        <td>
                          <div className="flex gap-1.5">
                            <button
                              onClick={() => { setActivePart(part); setModal("edit"); }}
                              className="btn btn-secondary text-xs px-2 py-1 text-[var(--accent)] hover:border-[var(--accent)]/50"
                              title={t("inventory.edit_part")}>
                              <Edit2 size={13} />
                            </button>
                            <button
                              onClick={() => { setActivePart(part); setModal("adjust"); }}
                              className="btn btn-secondary text-xs px-2 py-1"
                              title={t("inventory.adjust_stock")}>
                              <ArrowUpDown size={13} />
                            </button>
                            <button
                              onClick={() => setDeleteConfirm(part)}
                              className="btn btn-secondary text-xs px-2 py-1 text-[var(--danger)] hover:border-[var(--danger)]/50"
                              title={t("inventory.delete_btn")}>
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
