"use client";

import { useEffect, useState, useCallback } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { api } from "@/lib/api";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar
} from "recharts";
import {
  Package, ShoppingCart, Users, TrendingUp, AlertTriangle,
  Building2, ArrowUpRight, ArrowDownRight, Clock, CheckCircle2, XCircle, Loader2
} from "lucide-react";

interface DashboardStats {
  inventory: { total_parts: number; stock_value: number; low_stock_count: number };
  orders: {
    total: number; pending: number; revenue_this_month: number;
    revenue_last_month: number; revenue_growth_pct: number; profit_this_month: number;
  };
  crm: { total_customers: number; total_suppliers: number };
  top_parts: Array<{ name: string; sku: string; qty_sold: number; revenue: number }>;
  recent_orders: Array<any>;
  monthly_trend: Array<{ month: string; revenue: number }>;
}

const STATUS_STYLES: Record<string, string> = {
  pending: "badge-warning",
  paid: "badge-success",
  delivered: "badge-success",
  cancelled: "badge-danger",
  draft: "text-[var(--text-muted)] bg-[var(--bg-hover)] border border-[var(--border)]",
};

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "decimal", maximumFractionDigits: 0 }).format(n);

const fmtCurrency = (n: number) => `ETB ${fmt(n)}`;

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.getDashboardStats();
      setStats(data);
    } catch (e: any) {
      setError(e.message || "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const KPICard = ({
    icon: Icon, label, value, sub, growth, color = "text-[var(--accent)]"
  }: {
    icon: any; label: string; value: string; sub?: string;
    growth?: number; color?: string;
  }) => (
    <div className="card hover:border-[var(--border-hover)] transition-all duration-200">
      <div className="flex items-start justify-between mb-3">
        <div className={`p-2 rounded-lg bg-[var(--bg-hover)] ${color}`}>
          <Icon size={18} />
        </div>
        {growth !== undefined && (
          <span className={`flex items-center gap-1 text-xs font-medium ${growth >= 0 ? "text-[var(--success)]" : "text-[var(--danger)]"}`}>
            {growth >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
            {Math.abs(growth).toFixed(1)}%
          </span>
        )}
      </div>
      <div className="text-2xl font-bold text-white mb-1">{value}</div>
      <div className="text-xs text-[var(--text-muted)] uppercase tracking-wider">{label}</div>
      {sub && <div className="text-xs text-[var(--text-secondary)] mt-1">{sub}</div>}
    </div>
  );

  if (loading) {
    return (
      <div className="erp-layout">
        <Sidebar />
        <main className="erp-main">
          <Topbar title="Operations Dashboard" />
          <div className="erp-content flex items-center justify-center">
            <div className="flex flex-col items-center gap-3 text-[var(--text-muted)]">
              <Loader2 size={32} className="animate-spin text-[var(--accent)]" />
              <span className="text-sm">Loading operations data...</span>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="erp-layout">
        <Sidebar />
        <main className="erp-main">
          <Topbar title="Operations Dashboard" />
          <div className="erp-content flex items-center justify-center">
            <div className="card text-center max-w-md">
              <XCircle size={32} className="text-[var(--danger)] mx-auto mb-3" />
              <h3 className="text-white font-semibold mb-2">Backend Offline</h3>
              <p className="text-[var(--text-secondary)] text-sm mb-4">{error || "Cannot connect to API"}</p>
              <button onClick={load} className="btn btn-primary">Retry</button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="erp-layout">
      <Sidebar />
      <main className="erp-main">
        <Topbar title="Operations Dashboard" />
        <div className="erp-content space-y-6">

          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="page-title">Operations Overview</h1>
              <p className="page-subtitle">Real-time data · Sulub SpareParts · Jigjiga HQ</p>
            </div>
            <button onClick={load} className="btn btn-secondary text-xs">
              ↻ Refresh
            </button>
          </div>

          {/* Low stock alert */}
          {stats.inventory.low_stock_count > 0 && (
            <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
              <AlertTriangle size={16} className="text-amber-400 shrink-0" />
              <span className="text-sm text-amber-300">
                <strong>{stats.inventory.low_stock_count}</strong> parts are below reorder level.{" "}
                <a href="/inventory?filter=low_stock" className="underline">View inventory →</a>
              </span>
            </div>
          )}

          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KPICard
              icon={TrendingUp}
              label="Revenue This Month"
              value={fmtCurrency(stats.orders.revenue_this_month)}
              growth={stats.orders.revenue_growth_pct}
              color="text-[var(--accent)]"
            />
            <KPICard
              icon={TrendingUp}
              label="Profit This Month"
              value={fmtCurrency(stats.orders.profit_this_month)}
              color="text-[var(--success)]"
            />
            <KPICard
              icon={Package}
              label="Inventory Value"
              value={fmtCurrency(stats.inventory.stock_value)}
              sub={`${stats.inventory.total_parts} active parts`}
              color="text-purple-400"
            />
            <KPICard
              icon={ShoppingCart}
              label="Pending Orders"
              value={String(stats.orders.pending)}
              sub={`${stats.orders.total} total orders`}
              color="text-amber-400"
            />
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KPICard icon={Users} label="Customers" value={String(stats.crm.total_customers)} color="text-sky-400" />
            <KPICard icon={Building2} label="Suppliers" value={String(stats.crm.total_suppliers)} color="text-orange-400" />
            <KPICard icon={Package} label="Parts Tracked" value={String(stats.inventory.total_parts)} color="text-indigo-400" />
            <KPICard
              icon={AlertTriangle}
              label="Low Stock"
              value={String(stats.inventory.low_stock_count)}
              color={stats.inventory.low_stock_count > 0 ? "text-[var(--danger)]" : "text-[var(--success)]"}
            />
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Revenue Trend */}
            <div className="card lg:col-span-2">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-white">Revenue Trend — Last 6 Months</h2>
                <span className="badge badge-success text-xs">Live</span>
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={stats.monthly_trend} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2a3142" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#64748b" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#64748b" }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                  <Tooltip
                    contentStyle={{ background: "#151822", border: "1px solid #2a3142", borderRadius: "6px" }}
                    labelStyle={{ color: "#f8fafc" }}
                    formatter={(v: any) => [fmtCurrency(v), "Revenue"]}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={2} fill="url(#revenueGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Top Parts */}
            <div className="card">
              <h2 className="text-sm font-semibold text-white mb-4">Top Selling Parts</h2>
              {stats.top_parts.length === 0 ? (
                <div className="text-center py-8 text-[var(--text-muted)] text-sm">
                  No sales data yet.<br />Create paid orders to see top sellers.
                </div>
              ) : (
                <div className="space-y-3">
                  {stats.top_parts.map((p, i) => (
                    <div key={p.sku} className="flex items-center gap-3">
                      <span className="text-xs font-bold text-[var(--text-muted)] w-4">#{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm text-white truncate font-medium">{p.name}</div>
                        <div className="text-xs text-[var(--text-muted)]">{p.qty_sold} sold</div>
                      </div>
                      <div className="text-xs text-[var(--success)] font-semibold shrink-0">
                        {fmtCurrency(p.revenue)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recent Orders */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-white">Recent Orders</h2>
              <a href="/orders" className="text-xs text-[var(--accent)] hover:underline">View all →</a>
            </div>
            {stats.recent_orders.length === 0 ? (
              <div className="text-center py-10 text-[var(--text-muted)] text-sm">
                No orders yet. <a href="/orders" className="text-[var(--accent)] underline">Create first order →</a>
              </div>
            ) : (
              <div className="table-container">
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th>Order #</th>
                      <th>Customer</th>
                      <th>Status</th>
                      <th>Total</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.recent_orders.map((order) => (
                      <tr key={order.id}>
                        <td className="font-mono text-xs text-[var(--accent)]">{order.order_number}</td>
                        <td className="text-white">{order.customer_name || "Walk-in"}</td>
                        <td>
                          <span className={`badge ${STATUS_STYLES[order.status] || ""}`}>
                            {order.status}
                          </span>
                        </td>
                        <td className="font-medium text-white">{fmtCurrency(order.total)}</td>
                        <td className="text-[var(--text-muted)] text-xs">
                          {new Date(order.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>
      </main>
    </div>
  );
}
