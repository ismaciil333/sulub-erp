"use client";

import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { useAppStore } from "@/store/useAppStore";
import { Settings, User, Shield, Globe, Bell } from "lucide-react";

export default function SettingsPage() {
  const { user } = useAppStore();

  return (
    <div className="erp-layout">
      <Sidebar />
      <main className="erp-main">
        <Topbar title="Settings" />
        <div className="erp-content space-y-6">
          <div>
            <h1 className="page-title">System Settings</h1>
            <p className="page-subtitle">Configure Sulub ERP for your business</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Company */}
            <div className="card space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <Globe size={16} className="text-[var(--accent)]" />
                <h2 className="text-white font-semibold text-sm">Company Information</h2>
              </div>
              <div>
                <label className="input-label">Company Name</label>
                <input className="input" defaultValue="Sulub SpareParts" readOnly />
              </div>
              <div>
                <label className="input-label">Location</label>
                <input className="input" defaultValue="Jigjiga, Somali Region, Ethiopia" readOnly />
              </div>
              <div>
                <label className="input-label">Default Currency</label>
                <select className="input">
                  <option value="ETB">ETB — Ethiopian Birr</option>
                  <option value="USD">USD — US Dollar</option>
                  <option value="AED">AED — UAE Dirham</option>
                </select>
              </div>
              <div>
                <label className="input-label">Tax Rate (%)</label>
                <input className="input" type="number" defaultValue={15} min={0} max={100} />
              </div>
              <button className="btn btn-primary w-full">Save Company Settings</button>
            </div>

            {/* User Account */}
            <div className="card space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <User size={16} className="text-[var(--success)]" />
                <h2 className="text-white font-semibold text-sm">My Account</h2>
              </div>
              <div>
                <label className="input-label">Full Name</label>
                <input className="input" defaultValue={user?.full_name || ""} readOnly />
              </div>
              <div>
                <label className="input-label">Username</label>
                <input className="input" defaultValue={user?.username || ""} readOnly />
              </div>
              <div>
                <label className="input-label">Email</label>
                <input className="input" defaultValue={user?.email || ""} readOnly />
              </div>
              <div>
                <label className="input-label">Role</label>
                <input className="input capitalize" defaultValue={user?.role || ""} readOnly />
              </div>
              <div className="border-t border-[var(--border)] pt-4">
                <h3 className="text-sm text-white font-medium mb-3">Change Password</h3>
                <div className="space-y-3">
                  <input className="input" type="password" placeholder="Current password" />
                  <input className="input" type="password" placeholder="New password (min 8 chars)" />
                  <button className="btn btn-primary w-full">Update Password</button>
                </div>
              </div>
            </div>

            {/* System Info */}
            <div className="card space-y-3">
              <div className="flex items-center gap-2 mb-2">
                <Shield size={16} className="text-purple-400" />
                <h2 className="text-white font-semibold text-sm">System Information</h2>
              </div>
              {[
                ["Version", "Sulub ERP v2.0.0"],
                ["Backend", "FastAPI + SQLite"],
                ["Frontend", "Next.js 15 + Tailwind"],
                ["Deployment", "Local Development"],
                ["API Endpoint", "http://localhost:8000/api"],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between items-center py-2 border-b border-[var(--border)] last:border-0">
                  <span className="text-[var(--text-secondary)] text-sm">{label}</span>
                  <span className="text-white text-sm font-mono text-xs">{value}</span>
                </div>
              ))}
            </div>

            {/* Notifications */}
            <div className="card space-y-3">
              <div className="flex items-center gap-2 mb-2">
                <Bell size={16} className="text-amber-400" />
                <h2 className="text-white font-semibold text-sm">Notification Preferences</h2>
              </div>
              {[
                "Low stock alerts",
                "New order notifications",
                "Payment reminders",
                "Supplier updates",
              ].map((label) => (
                <label key={label} className="flex items-center justify-between py-2 border-b border-[var(--border)] last:border-0 cursor-pointer">
                  <span className="text-[var(--text-secondary)] text-sm">{label}</span>
                  <input type="checkbox" defaultChecked className="w-4 h-4 accent-[var(--accent)]" />
                </label>
              ))}
            </div>
          </div>

          <div className="card border-[var(--danger)]/30">
            <h2 className="text-white font-semibold text-sm mb-1">Danger Zone</h2>
            <p className="text-[var(--text-muted)] text-xs mb-3">These actions are irreversible. Be careful.</p>
            <div className="flex gap-3">
              <button className="btn btn-secondary text-[var(--danger)] border-[var(--danger)]/30 text-xs">
                Export All Data
              </button>
              <button className="btn btn-secondary text-[var(--danger)] border-[var(--danger)]/30 text-xs">
                Clear Cache
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
