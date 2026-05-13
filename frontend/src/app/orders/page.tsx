"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { api } from "@/lib/api";
import {
  Plus, Search, X, Loader2, ShoppingCart, Clock, CheckCircle2,
  XCircle, Package, Eye, ChevronDown
} from "lucide-react";

interface OrderItem { id: number; part_name: string; sku: string; quantity: number; unit_price: number; total_price: number }
interface Order {
  id: number; order_number: string; customer_name: string; status: string;
  payment_method: string; payment_status: string; subtotal: number;
  discount: number; tax: number; total: number; amount_paid: number;
  notes: string; created_at: string; items: OrderItem[];
}
interface Part { id: number; sku: string; name: string; total_stock: number; selling_price: number; unit: string }
interface Customer { id: number; name: string; phone: string }
interface Warehouse { id: number; name: string }

const STATUS_STYLES: Record<string, string> = {
  pending: "badge-warning", paid: "badge-success", delivered: "badge-success",
  cancelled: "badge-danger", draft: "text-[var(--text-muted)]",
};
const STATUS_ICONS: Record<string, any> = {
  pending: Clock, paid: CheckCircle2, delivered: CheckCircle2, cancelled: XCircle, draft: Package,
};

const fmtCurrency = (n: number) =>
  `ETB ${new Intl.NumberFormat("en-US", { minimumFractionDigits: 2 }).format(n)}`;

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const searchTimeout = useRef<ReturnType<typeof setTimeout>>();

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.getOrders({ search: search || undefined, status: filterStatus || undefined });
      setOrders(res.items || []);
      setTotal(res.total || 0);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [search, filterStatus]);

  useEffect(() => {
    clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(load, 300);
    return () => clearTimeout(searchTimeout.current);
  }, [load]);

  const updateStatus = async (orderId: number, status: string, amount?: number) => {
    try {
      await api.updateOrderStatus(orderId, { status, amount_paid: amount });
      load();
      setShowDetailModal(false);
    } catch (e: any) {
      alert(e.message);
    }
  };

  // ── Create Order Modal ───────────────────────────────────────────────────
  const CreateOrderModal = () => {
    const [parts, setParts] = useState<Part[]>([]);
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
    const [cartItems, setCartItems] = useState<Array<{ part: Part; qty: number; price: number }>>([]);
    const [form, setForm] = useState({
      customer_id: "", customer_name: "", payment_method: "cash",
      discount: 0, tax: 0, notes: "", warehouse_id: "", status: "pending",
    });
    const [partSearch, setPartSearch] = useState("");
    const [partResults, setPartResults] = useState<Part[]>([]);
    const [formLoading, setFormLoading] = useState(false);
    const [formError, setFormError] = useState("");

    useEffect(() => {
      Promise.all([
        api.getParts({ limit: 200 }),
        api.getCustomers({ limit: 200 }),
        api.getWarehouses(),
      ]).then(([pr, cr, wr]) => {
        setParts(pr.items || []);
        setCustomers(cr.items || []);
        setWarehouses(wr || []);
      });
    }, []);

    useEffect(() => {
      if (partSearch.trim()) {
        setPartResults(parts.filter(p =>
          p.name.toLowerCase().includes(partSearch.toLowerCase()) ||
          p.sku.toLowerCase().includes(partSearch.toLowerCase())
        ).slice(0, 8));
      } else {
        setPartResults([]);
      }
    }, [partSearch, parts]);

    const addToCart = (part: Part) => {
      const existing = cartItems.find(i => i.part.id === part.id);
      if (existing) {
        setCartItems(cartItems.map(i => i.part.id === part.id ? { ...i, qty: i.qty + 1 } : i));
      } else {
        setCartItems([...cartItems, { part, qty: 1, price: part.selling_price }]);
      }
      setPartSearch("");
      setPartResults([]);
    };

    const subtotal = cartItems.reduce((sum, i) => sum + i.qty * i.price, 0);
    const taxAmt = subtotal * (form.tax / 100);
    const totalAmt = subtotal - form.discount + taxAmt;

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (cartItems.length === 0) { setFormError("Add at least one item"); return; }
      setFormLoading(true);
      setFormError("");
      try {
        await api.createOrder({
          customer_id: form.customer_id ? Number(form.customer_id) : undefined,
          customer_name: form.customer_name || undefined,
          warehouse_id: form.warehouse_id ? Number(form.warehouse_id) : undefined,
          items: cartItems.map(i => ({ part_id: i.part.id, quantity: i.qty, unit_price: i.price })),
          payment_method: form.payment_method,
          discount: form.discount,
          tax: form.tax,
          notes: form.notes,
          status: form.status,
        });
        setShowCreateModal(false);
        load();
      } catch (err: any) {
        setFormError(err.message || "Failed to create order");
      } finally {
        setFormLoading(false);
      }
    };

    return (
      <div className="modal-backdrop" onClick={() => setShowCreateModal(false)}>
        <div className="modal-box max-w-2xl" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <h2 className="text-white font-semibold">New Order</h2>
            <button onClick={() => setShowCreateModal(false)} className="text-[var(--text-muted)] hover:text-white"><X size={18} /></button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            {/* Customer */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="input-label">Customer (optional)</label>
                <select className="input" value={form.customer_id}
                  onChange={e => setForm({ ...form, customer_id: e.target.value })}>
                  <option value="">Walk-in Customer</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              {!form.customer_id && (
                <div>
                  <label className="input-label">Walk-in Name</label>
                  <input className="input" value={form.customer_name}
                    onChange={e => setForm({ ...form, customer_name: e.target.value })}
                    placeholder="Customer name" />
                </div>
              )}
            </div>

            {/* Part Search */}
            <div className="relative">
              <label className="input-label">Search & Add Parts</label>
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input className="input pl-9" placeholder="Search by name or SKU..."
                  value={partSearch} onChange={e => setPartSearch(e.target.value)} />
              </div>
              {partResults.length > 0 && (
                <div className="absolute z-10 w-full mt-1 bg-[var(--bg-card)] border border-[var(--border)] rounded-lg shadow-xl overflow-hidden">
                  {partResults.map(p => (
                    <button key={p.id} type="button" onClick={() => addToCart(p)}
                      className="w-full text-left px-4 py-2 hover:bg-[var(--bg-hover)] transition-colors border-b border-[var(--border)] last:border-0">
                      <span className="text-white text-sm font-medium">{p.name}</span>
                      <span className="ml-2 text-[var(--text-muted)] text-xs">{p.sku}</span>
                      <span className="float-right text-[var(--accent)] text-xs">ETB {p.selling_price} · {p.total_stock} {p.unit}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Cart */}
            {cartItems.length > 0 && (
              <div className="border border-[var(--border)] rounded-lg overflow-hidden">
                <table className="erp-table">
                  <thead><tr><th>Part</th><th>Qty</th><th>Price</th><th>Total</th><th></th></tr></thead>
                  <tbody>
                    {cartItems.map((item, idx) => (
                      <tr key={idx}>
                        <td className="text-white text-sm">{item.part.name}</td>
                        <td>
                          <input type="number" min="0.01" step="0.01"
                            className="input w-20 py-1 text-sm"
                            value={item.qty}
                            onChange={e => setCartItems(cartItems.map((i, ii) => ii === idx ? { ...i, qty: Number(e.target.value) } : i))} />
                        </td>
                        <td>
                          <input type="number" min="0" step="0.01"
                            className="input w-24 py-1 text-sm"
                            value={item.price}
                            onChange={e => setCartItems(cartItems.map((i, ii) => ii === idx ? { ...i, price: Number(e.target.value) } : i))} />
                        </td>
                        <td className="text-white font-medium">ETB {(item.qty * item.price).toFixed(2)}</td>
                        <td>
                          <button type="button" onClick={() => setCartItems(cartItems.filter((_, ii) => ii !== idx))}
                            className="text-[var(--danger)] hover:text-red-400"><X size={14} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="input-label">Payment Method</label>
                <select className="input" value={form.payment_method}
                  onChange={e => setForm({ ...form, payment_method: e.target.value })}>
                  {["cash", "bank_transfer", "credit", "mobile_money"].map(m =>
                    <option key={m} value={m}>{m.replace("_", " ").toUpperCase()}</option>
                  )}
                </select>
              </div>
              <div>
                <label className="input-label">Discount (ETB)</label>
                <input className="input" type="number" min="0" value={form.discount}
                  onChange={e => setForm({ ...form, discount: Number(e.target.value) })} />
              </div>
              <div>
                <label className="input-label">Tax %</label>
                <input className="input" type="number" min="0" max="100" value={form.tax}
                  onChange={e => setForm({ ...form, tax: Number(e.target.value) })} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="input-label">Warehouse</label>
                <select className="input" value={form.warehouse_id}
                  onChange={e => setForm({ ...form, warehouse_id: e.target.value })}>
                  <option value="">Default</option>
                  {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div>
                <label className="input-label">Initial Status</label>
                <select className="input" value={form.status}
                  onChange={e => setForm({ ...form, status: e.target.value })}>
                  <option value="draft">Draft</option>
                  <option value="pending">Pending</option>
                  <option value="paid">Paid (deducts stock)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="input-label">Notes</label>
              <textarea className="input resize-none" rows={2} value={form.notes}
                onChange={e => setForm({ ...form, notes: e.target.value })} />
            </div>

            {/* Totals */}
            <div className="bg-[var(--bg-hover)] rounded-lg p-3 space-y-1 text-sm">
              <div className="flex justify-between text-[var(--text-secondary)]"><span>Subtotal</span><span>ETB {subtotal.toFixed(2)}</span></div>
              <div className="flex justify-between text-[var(--text-secondary)]"><span>Discount</span><span>- ETB {Number(form.discount).toFixed(2)}</span></div>
              <div className="flex justify-between text-[var(--text-secondary)]"><span>Tax ({form.tax}%)</span><span>ETB {taxAmt.toFixed(2)}</span></div>
              <div className="flex justify-between text-white font-bold text-base border-t border-[var(--border)] pt-1 mt-1">
                <span>TOTAL</span><span>ETB {totalAmt.toFixed(2)}</span>
              </div>
            </div>

            {formError && <p className="text-[var(--danger)] text-sm">{formError}</p>}
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary flex-1">Cancel</button>
              <button type="submit" disabled={formLoading} className="btn btn-primary flex-1">
                {formLoading ? <Loader2 size={14} className="animate-spin" /> : "Create Order"}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  // ── Order Detail Modal ───────────────────────────────────────────────────
  const OrderDetailModal = () => {
    if (!selectedOrder) return null;
    const [amountPaid, setAmountPaid] = useState(selectedOrder.amount_paid || 0);

    return (
      <div className="modal-backdrop" onClick={() => setShowDetailModal(false)}>
        <div className="modal-box max-w-xl" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <div>
              <h2 className="text-white font-semibold">{selectedOrder.order_number}</h2>
              <p className="text-xs text-[var(--text-muted)]">{new Date(selectedOrder.created_at).toLocaleString()}</p>
            </div>
            <button onClick={() => setShowDetailModal(false)} className="text-[var(--text-muted)] hover:text-white"><X size={18} /></button>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <span className={`badge ${STATUS_STYLES[selectedOrder.status] || ""}`}>{selectedOrder.status.toUpperCase()}</span>
              <span className="badge text-[var(--text-muted)] bg-[var(--bg-hover)] border border-[var(--border)]">
                {selectedOrder.payment_method.replace("_", " ").toUpperCase()}
              </span>
              <span className={`badge ${selectedOrder.payment_status === "paid" ? "badge-success" : selectedOrder.payment_status === "partial" ? "badge-warning" : "badge-danger"}`}>
                {selectedOrder.payment_status.toUpperCase()}
              </span>
            </div>

            <div className="p-3 bg-[var(--bg-hover)] rounded-lg text-sm">
              <div className="text-[var(--text-secondary)]">Customer</div>
              <div className="text-white font-medium">{selectedOrder.customer_name || "Walk-in Customer"}</div>
            </div>

            <div className="border border-[var(--border)] rounded-lg overflow-hidden">
              <table className="erp-table">
                <thead><tr><th>Part</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead>
                <tbody>
                  {selectedOrder.items.map(item => (
                    <tr key={item.id}>
                      <td className="text-white text-sm">{item.part_name}<br /><span className="text-xs text-[var(--text-muted)]">{item.sku}</span></td>
                      <td>{item.quantity}</td>
                      <td>ETB {item.unit_price.toFixed(2)}</td>
                      <td className="font-medium text-white">ETB {item.total_price.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="text-sm space-y-1">
              <div className="flex justify-between text-[var(--text-secondary)]"><span>Subtotal</span><span>ETB {selectedOrder.subtotal.toFixed(2)}</span></div>
              <div className="flex justify-between text-[var(--text-secondary)]"><span>Discount</span><span>- ETB {selectedOrder.discount.toFixed(2)}</span></div>
              <div className="flex justify-between text-[var(--text-secondary)]"><span>Tax</span><span>ETB {selectedOrder.tax.toFixed(2)}</span></div>
              <div className="flex justify-between text-white font-bold text-base pt-1 border-t border-[var(--border)]"><span>TOTAL</span><span>ETB {selectedOrder.total.toFixed(2)}</span></div>
            </div>

            {selectedOrder.status !== "cancelled" && selectedOrder.status !== "delivered" && (
              <div className="pt-2 border-t border-[var(--border)] space-y-3">
                <div>
                  <label className="input-label">Amount Received (ETB)</label>
                  <input className="input" type="number" min="0" step="0.01"
                    value={amountPaid} onChange={e => setAmountPaid(Number(e.target.value))} />
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedOrder.status === "pending" && (
                    <button onClick={() => updateStatus(selectedOrder.id, "paid", amountPaid)}
                      className="btn btn-primary flex-1">Mark as Paid</button>
                  )}
                  {selectedOrder.status === "paid" && (
                    <button onClick={() => updateStatus(selectedOrder.id, "delivered")}
                      className="btn btn-primary flex-1">Mark Delivered</button>
                  )}
                  <button onClick={() => updateStatus(selectedOrder.id, "cancelled")}
                    className="btn btn-secondary text-[var(--danger)] border-[var(--danger)]/30 flex-1">Cancel Order</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const statusCounts = orders.reduce((acc, o) => {
    acc[o.status] = (acc[o.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="erp-layout">
      {showCreateModal && <CreateOrderModal />}
      {showDetailModal && <OrderDetailModal />}

      <Sidebar />
      <main className="erp-main">
        <Topbar title="Order Management" />
        <div className="erp-content space-y-5">

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="page-title">Orders</h1>
              <p className="page-subtitle">{total} total orders</p>
            </div>
            <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
              <Plus size={16} /> New Order
            </button>
          </div>

          {/* Status tabs */}
          <div className="flex gap-2 overflow-x-auto">
            {[["", "All", total], ["pending", "Pending", statusCounts.pending || 0],
              ["paid", "Paid", statusCounts.paid || 0], ["delivered", "Delivered", statusCounts.delivered || 0],
              ["cancelled", "Cancelled", statusCounts.cancelled || 0]].map(([val, label, count]) => (
              <button key={String(val)}
                onClick={() => setFilterStatus(String(val))}
                className={`btn text-xs shrink-0 ${filterStatus === String(val) ? "btn-primary" : "btn-secondary"}`}>
                {label} <span className="ml-1 opacity-70">({count})</span>
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input className="input pl-9" placeholder="Search by order number or customer..."
                value={search} onChange={e => setSearch(e.target.value)} />
            </div>
          </div>

          {/* Table */}
          <div className="table-container">
            {loading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 size={24} className="animate-spin text-[var(--accent)]" />
              </div>
            ) : orders.length === 0 ? (
              <div className="text-center py-16 text-[var(--text-muted)]">
                <ShoppingCart size={40} className="mx-auto mb-3 opacity-30" />
                <p className="text-sm">No orders found. <button onClick={() => setShowCreateModal(true)} className="text-[var(--accent)] underline">Create first order</button></p>
              </div>
            ) : (
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Order #</th>
                    <th>Customer</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Payment</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map(order => {
                    const StatusIcon = STATUS_ICONS[order.status] || Package;
                    return (
                      <tr key={order.id}>
                        <td className="font-mono text-xs text-[var(--accent)]">{order.order_number}</td>
                        <td className="text-white">{order.customer_name || "Walk-in"}</td>
                        <td className="text-[var(--text-secondary)]">{order.items?.length || 0} item(s)</td>
                        <td className="text-white font-bold">ETB {order.total.toFixed(2)}</td>
                        <td className="text-[var(--text-secondary)] text-xs">{order.payment_method?.replace("_", " ")}</td>
                        <td>
                          <span className={`badge ${STATUS_STYLES[order.status] || ""} flex items-center gap-1 w-fit`}>
                            <StatusIcon size={10} />
                            {order.status}
                          </span>
                        </td>
                        <td className="text-[var(--text-muted)] text-xs">{new Date(order.created_at).toLocaleDateString()}</td>
                        <td>
                          <button
                            onClick={() => { setSelectedOrder(order); setShowDetailModal(true); }}
                            className="btn btn-secondary text-xs px-2 py-1">
                            <Eye size={12} />
                          </button>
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
