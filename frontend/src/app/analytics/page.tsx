"use client";

import { useEffect, useState } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { api } from "@/lib/api";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from "recharts";
import { TrendingUp, DollarSign, Package, Users, Loader2 } from "lucide-react";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

const fmtCurrency = (n: number) =>
  `ETB ${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n)}`;

export default function AnalyticsPage() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getDashboardStats().then(setStats).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="erp-layout"><Sidebar />
      <main className="erp-main"><Topbar title="Analytics" />
        <div className="erp-content flex items-center justify-center">
          <Loader2 size={28} className="animate-spin text-[var(--accent)]" />
        </div>
      </main>
    </div>
  );

  const pieData = stats?.top_parts?.map((p: any, i: number) => ({
    name: p.name.length > 20 ? p.name.slice(0, 20) + "…" : p.name,
    value: p.revenue,
  })) || [];

  return (
    <div className="erp-layout">
      <Sidebar />
      <main className="erp-main">
        <Topbar title="Analytics & Reports" />
        <div className="erp-content space-y-6">
          <div>
            <h1 className="page-title">Business Analytics</h1>
            <p className="page-subtitle">Revenue, profit, and sales performance</p>
          </div>

          {/* KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Revenue This Month", value: fmtCurrency(stats?.orders?.revenue_this_month || 0), icon: TrendingUp, color: "text-[var(--accent)]" },
              { label: "Profit This Month", value: fmtCurrency(stats?.orders?.profit_this_month || 0), icon: DollarSign, color: "text-[var(--success)]" },
              { label: "Stock Value", value: fmtCurrency(stats?.inventory?.stock_value || 0), icon: Package, color: "text-purple-400" },
              { label: "Active Customers", value: stats?.crm?.total_customers || 0, icon: Users, color: "text-sky-400" },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="card">
                <Icon size={18} className={`${color} mb-3`} />
                <div className="text-2xl font-bold text-white mb-1">{value}</div>
                <div className="text-xs text-[var(--text-muted)] uppercase tracking-wider">{label}</div>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card">
              <h2 className="text-sm font-semibold text-white mb-4">Monthly Revenue — Last 6 Months</h2>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={stats?.monthly_trend || []} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2a3142" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#64748b" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#64748b" }} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
                  <Tooltip
                    contentStyle={{ background: "#151822", border: "1px solid #2a3142", borderRadius: "6px" }}
                    formatter={(v: any) => [fmtCurrency(v), "Revenue"]}
                  />
                  <Bar dataKey="revenue" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="card">
              <h2 className="text-sm font-semibold text-white mb-4">Revenue by Top Products</h2>
              {pieData.length === 0 ? (
                <div className="flex items-center justify-center h-[220px] text-[var(--text-muted)] text-sm">
                  No sales data available yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name }) => name}>
                      {pieData.map((_: any, index: number) => (
                        <Cell key={index} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: any) => fmtCurrency(v)} contentStyle={{ background: "#151822", border: "1px solid #2a3142" }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Top Parts table */}
          <div className="card">
            <h2 className="text-sm font-semibold text-white mb-4">Top Performing Products</h2>
            {(stats?.top_parts || []).length === 0 ? (
              <p className="text-[var(--text-muted)] text-sm text-center py-8">
                Create paid orders to see product performance analytics.
              </p>
            ) : (
              <div className="table-container">
                <table className="erp-table">
                  <thead>
                    <tr><th>Rank</th><th>Product</th><th>SKU</th><th>Units Sold</th><th>Revenue</th></tr>
                  </thead>
                  <tbody>
                    {stats.top_parts.map((p: any, i: number) => (
                      <tr key={p.sku}>
                        <td className="text-[var(--text-muted)] text-sm">#{i + 1}</td>
                        <td className="text-white font-medium">{p.name}</td>
                        <td className="font-mono text-xs text-[var(--accent)]">{p.sku}</td>
                        <td className="text-white">{p.qty_sold}</td>
                        <td className="text-[var(--success)] font-medium">{fmtCurrency(p.revenue)}</td>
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
