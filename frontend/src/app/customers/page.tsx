"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { api } from "@/lib/api";
import { Plus, Search, X, Loader2, Users, Star, Building2, Truck, User, Edit2, Trash2, Phone, Mail } from "lucide-react";

interface Customer {
  id: number; name: string; phone: string; email: string; address: string;
  city: string; customer_type: string; notes: string;
  outstanding_balance: number; total_purchases: number; is_active: boolean; created_at: string;
}

const TYPE_ICONS: Record<string, any> = {
  individual: User, company: Building2, fleet: Truck, vip: Star,
};
const TYPE_COLORS: Record<string, string> = {
  individual: "text-sky-400", company: "text-purple-400",
  fleet: "text-orange-400", vip: "text-yellow-400",
};
const TYPE_BADGES: Record<string, string> = {
  individual: "text-sky-400 bg-sky-400/10 border border-sky-400/20",
  company: "text-purple-400 bg-purple-400/10 border border-purple-400/20",
  fleet: "text-orange-400 bg-orange-400/10 border border-orange-400/20",
  vip: "text-yellow-400 bg-yellow-400/10 border border-yellow-400/20",
};

const fmtCurrency = (n: number) =>
  `ETB ${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n)}`;

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editCustomer, setEditCustomer] = useState<Customer | null>(null);
  const [formError, setFormError] = useState("");
  const [formLoading, setFormLoading] = useState(false);

  const searchTimeout = useRef<ReturnType<typeof setTimeout>>();

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.getCustomers({
        search: search || undefined,
        customer_type: filterType || undefined,
      });
      setCustomers(res.items || []);
      setTotal(res.total || 0);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [search, filterType]);

  useEffect(() => {
    clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(load, 300);
    return () => clearTimeout(searchTimeout.current);
  }, [load]);

  const deleteCustomer = async (id: number) => {
    if (!confirm("Archive this customer?")) return;
    try {
      await api.deleteCustomer(id);
      load();
    } catch (e: any) { alert(e.message); }
  };

  // ── Customer Form Modal ──────────────────────────────────────────────────
  const CustomerModal = () => {
    const [form, setForm] = useState({
      name: editCustomer?.name || "",
      phone: editCustomer?.phone || "",
      email: editCustomer?.email || "",
      address: editCustomer?.address || "",
      city: editCustomer?.city || "",
      customer_type: editCustomer?.customer_type || "individual",
      notes: editCustomer?.notes || "",
    });

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setFormLoading(true);
      setFormError("");
      try {
        if (editCustomer) {
          await api.updateCustomer(editCustomer.id, form);
        } else {
          await api.createCustomer(form);
        }
        setShowModal(false);
        setEditCustomer(null);
        load();
      } catch (err: any) {
        setFormError(err.message || "Failed to save customer");
      } finally {
        setFormLoading(false);
      }
    };

    return (
      <div className="modal-backdrop" onClick={() => { setShowModal(false); setEditCustomer(null); }}>
        <div className="modal-box" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <h2 className="text-white font-semibold">{editCustomer ? "Edit Customer" : "New Customer"}</h2>
            <button onClick={() => { setShowModal(false); setEditCustomer(null); }} className="text-[var(--text-muted)] hover:text-white"><X size={18} /></button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="input-label">Full Name / Company *</label>
              <input className="input" required value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                placeholder="Abdi Hassan Transport" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="input-label">Phone</label>
                <input className="input" value={form.phone}
                  onChange={e => setForm({ ...form, phone: e.target.value })}
                  placeholder="+251911001122" />
              </div>
              <div>
                <label className="input-label">Email</label>
                <input className="input" type="email" value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="input-label">City</label>
                <input className="input" value={form.city}
                  onChange={e => setForm({ ...form, city: e.target.value })}
                  placeholder="Jigjiga" />
              </div>
              <div>
                <label className="input-label">Customer Type</label>
                <select className="input" value={form.customer_type}
                  onChange={e => setForm({ ...form, customer_type: e.target.value })}>
                  <option value="individual">Individual</option>
                  <option value="company">Company</option>
                  <option value="fleet">Fleet</option>
                  <option value="vip">VIP</option>
                </select>
              </div>
            </div>
            <div>
              <label className="input-label">Address</label>
              <input className="input" value={form.address}
                onChange={e => setForm({ ...form, address: e.target.value })} />
            </div>
            <div>
              <label className="input-label">Notes</label>
              <textarea className="input resize-none" rows={2} value={form.notes}
                onChange={e => setForm({ ...form, notes: e.target.value })} />
            </div>
            {formError && <p className="text-[var(--danger)] text-sm">{formError}</p>}
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => { setShowModal(false); setEditCustomer(null); }}
                className="btn btn-secondary flex-1">Cancel</button>
              <button type="submit" disabled={formLoading} className="btn btn-primary flex-1">
                {formLoading ? <Loader2 size={14} className="animate-spin" /> : editCustomer ? "Update" : "Create Customer"}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  const totalBalance = customers.reduce((s, c) => s + c.outstanding_balance, 0);
  const totalRevenue = customers.reduce((s, c) => s + c.total_purchases, 0);

  return (
    <div className="erp-layout">
      {showModal && <CustomerModal />}
      <Sidebar />
      <main className="erp-main">
        <Topbar title="Customer Management" />
        <div className="erp-content space-y-5">

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="page-title">Customers (CRM)</h1>
              <p className="page-subtitle">{total} active customers</p>
            </div>
            <button onClick={() => { setEditCustomer(null); setShowModal(true); }} className="btn btn-primary">
              <Plus size={16} /> New Customer
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: "Total Customers", value: total, icon: Users, color: "text-[var(--accent)]" },
              { label: "Total Revenue", value: fmtCurrency(totalRevenue), icon: Building2, color: "text-[var(--success)]" },
              { label: "Outstanding Debt", value: fmtCurrency(totalBalance), icon: Truck, color: totalBalance > 0 ? "text-[var(--danger)]" : "text-[var(--success)]" },
              { label: "VIP Clients", value: customers.filter(c => c.customer_type === "vip").length, icon: Star, color: "text-yellow-400" },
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

          {/* Filters */}
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input className="input pl-9" placeholder="Search by name, phone, or email..."
                value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <select className="input w-auto min-w-[150px]" value={filterType}
              onChange={e => setFilterType(e.target.value)}>
              <option value="">All Types</option>
              <option value="individual">Individual</option>
              <option value="company">Company</option>
              <option value="fleet">Fleet</option>
              <option value="vip">VIP</option>
            </select>
          </div>

          {/* Table */}
          <div className="table-container">
            {loading ? (
              <div className="flex items-center justify-center py-16"><Loader2 size={24} className="animate-spin text-[var(--accent)]" /></div>
            ) : customers.length === 0 ? (
              <div className="text-center py-16 text-[var(--text-muted)]">
                <Users size={40} className="mx-auto mb-3 opacity-30" />
                <p className="text-sm">No customers found. <button onClick={() => setShowModal(true)} className="text-[var(--accent)] underline">Add first customer</button></p>
              </div>
            ) : (
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Type</th>
                    <th>City</th>
                    <th>Contact</th>
                    <th>Total Purchases</th>
                    <th>Outstanding</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map(customer => {
                    const TypeIcon = TYPE_ICONS[customer.customer_type] || User;
                    return (
                      <tr key={customer.id}>
                        <td>
                          <div className="text-white font-medium">{customer.name}</div>
                          <div className="text-[var(--text-muted)] text-xs">{customer.address}</div>
                        </td>
                        <td>
                          <span className={`badge text-xs flex items-center gap-1 w-fit ${TYPE_BADGES[customer.customer_type] || ""}`}>
                            <TypeIcon size={10} />
                            {customer.customer_type}
                          </span>
                        </td>
                        <td className="text-[var(--text-secondary)]">{customer.city || "-"}</td>
                        <td>
                          <div className="text-sm text-[var(--text-secondary)] flex items-center gap-1">
                            {customer.phone && <><Phone size={11} />{customer.phone}</>}
                          </div>
                          <div className="text-xs text-[var(--text-muted)] flex items-center gap-1">
                            {customer.email && <><Mail size={10} />{customer.email}</>}
                          </div>
                        </td>
                        <td className="text-[var(--success)] font-medium">{fmtCurrency(customer.total_purchases)}</td>
                        <td className={customer.outstanding_balance > 0 ? "text-[var(--danger)] font-medium" : "text-[var(--text-muted)]"}>
                          {fmtCurrency(customer.outstanding_balance)}
                        </td>
                        <td>
                          <div className="flex gap-1">
                            <button onClick={() => { setEditCustomer(customer); setShowModal(true); }}
                              className="btn btn-secondary text-xs px-2 py-1">
                              <Edit2 size={12} />
                            </button>
                            <button onClick={() => deleteCustomer(customer.id)}
                              className="btn btn-secondary text-xs px-2 py-1 text-[var(--danger)]">
                              <Trash2 size={12} />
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
