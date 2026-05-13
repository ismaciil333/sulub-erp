"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Package, Activity, LogOut, ShoppingCart, Users, Building2,
  BarChart2, Settings, Menu, X, ChevronRight
} from "lucide-react";
import { useAppStore } from "@/store/useAppStore";

import { useTranslation } from "react-i18next";

const NAV_ITEMS = [
  { key: "nav.dashboard", href: "/", icon: Activity },
  { key: "nav.inventory", href: "/inventory", icon: Package },
  { key: "nav.orders", href: "/orders", icon: ShoppingCart },
  { key: "nav.customers", href: "/customers", icon: Users },
  { key: "nav.suppliers", href: "/suppliers", icon: Building2 },
  { key: "nav.analytics", href: "/analytics", icon: BarChart2 },
  { key: "nav.settings", href: "/settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const { isSidebarOpen, toggleSidebar, logout, user } = useAppStore();
  const { t } = useTranslation();

  return (
    <>
      {/* Mobile overlay */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-20 bg-black/50 md:hidden" onClick={toggleSidebar} />
      )}

      {/* Sidebar */}
      <aside className={`
        flex flex-col h-full bg-[var(--bg-sidebar)] border-r border-[var(--border)]
        transition-all duration-300 ease-in-out shrink-0
        ${isSidebarOpen ? "w-60" : "w-0 overflow-hidden md:w-16"}
        fixed md:relative z-30 md:z-auto
      `}>
        {/* Logo */}
        <div className="h-16 flex items-center px-4 border-b border-[var(--border)] shrink-0">
          <div className="flex items-center gap-3 overflow-hidden whitespace-nowrap">
            <div className="w-7 h-7 bg-[var(--accent)] rounded-md flex items-center justify-center shrink-0 text-white font-bold text-xs">
              S
            </div>
            {isSidebarOpen && (
              <div>
                <div className="font-bold text-sm text-white tracking-tight leading-none">Sulub ERP</div>
                <div className="text-[10px] text-[var(--text-muted)] mt-0.5">SpareParts OS</div>
              </div>
            )}
          </div>
        </div>

        {/* Nav */}
        <div className="flex-1 overflow-y-auto py-3">
          <div className="px-2 space-y-0.5">
            {NAV_ITEMS.map((item) => {
              const isActive = item.href === "/"
                ? pathname === "/"
                : pathname?.startsWith(item.href);
              const Icon = item.icon;
              const itemName = t(item.key);

              return (
                <Link
                  key={item.key}
                  href={item.href}
                  title={!isSidebarOpen ? itemName : undefined}
                  className={`
                    flex items-center gap-3 px-3 py-2.5 text-sm rounded-md transition-all duration-150 group
                    ${isActive
                      ? "bg-[var(--accent)]/15 text-[var(--accent)] font-medium border border-[var(--accent)]/20"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-white"
                    }
                  `}
                >
                  <Icon size={16} className="shrink-0" />
                  {isSidebarOpen && (
                    <>
                      <span className="flex-1 truncate">{itemName}</span>
                      {isActive && <ChevronRight size={12} className="opacity-60" />}
                    </>
                  )}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-[var(--border)] shrink-0">
          {isSidebarOpen && user && (
            <div className="px-3 py-2 mb-2 rounded-md bg-[var(--bg-hover)]">
              <div className="text-xs text-white font-medium truncate">{user.full_name}</div>
              <div className="text-[10px] text-[var(--text-muted)] truncate capitalize">{user.role}</div>
            </div>
          )}
          <button
            onClick={logout}
            title={t("nav.logout")}
            className="flex items-center gap-3 w-full px-3 py-2.5 text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-white rounded-md transition-colors"
          >
            <LogOut size={16} className="shrink-0" />
            {isSidebarOpen && <span>{t("nav.logout")}</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
