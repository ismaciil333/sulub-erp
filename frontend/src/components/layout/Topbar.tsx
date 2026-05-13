"use client";

import { Menu, User, Server } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";

export function Topbar({ title }: { title: string }) {
  const { toggleSidebar, user } = useAppStore();

  return (
    <header className="h-16 bg-[var(--bg-card)] border-b border-[var(--border)] flex items-center justify-between px-4 sticky top-0 z-10">
      <div className="flex items-center gap-4">
        <button 
          onClick={toggleSidebar}
          className="p-1.5 text-[var(--text-secondary)] hover:text-white hover:bg-[var(--bg-hover)] rounded-md transition-colors"
        >
          <Menu size={20} />
        </button>
        <h1 className="text-[15px] font-semibold text-[var(--text-primary)]">{title}</h1>
      </div>

      <div className="flex items-center gap-2">
        <LanguageSwitcher className="hidden sm:flex mr-2" />
        <div className="flex items-center gap-2 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-md">
          <Server size={14} className="text-emerald-500" />
          <span className="text-xs font-medium text-emerald-500 uppercase tracking-wider">Online</span>
        </div>
        
        <div className="flex items-center gap-2 pl-4 border-l border-[var(--border)]">
          <div className="w-8 h-8 rounded-full bg-[var(--bg-hover)] flex items-center justify-center text-[var(--accent)]">
            <User size={16} />
          </div>
          <div className="hidden md:block">
            <div className="text-sm font-medium text-white leading-tight">{user?.full_name || "Admin"}</div>
            <div className="text-xs text-[var(--text-secondary)]">{user?.role || "System"}</div>
          </div>
        </div>
      </div>
    </header>
  );
}
