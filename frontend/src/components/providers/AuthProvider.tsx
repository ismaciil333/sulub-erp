"use client";

import { useEffect } from "react";
import { useAppStore } from "@/store/useAppStore";
import { usePathname, useRouter } from "next/navigation";
import { Activity } from "lucide-react";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { isInitialized, isAuthenticated, initAuth } = useAppStore();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  useEffect(() => {
    if (isInitialized) {
      if (!isAuthenticated && pathname !== "/login") {
        router.push("/login");
      } else if (isAuthenticated && pathname === "/login") {
        router.push("/");
      }
    }
  }, [isInitialized, isAuthenticated, pathname, router]);

  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-[var(--bg-root)] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Activity className="animate-pulse text-[var(--accent)]" size={32} />
          <div className="text-[var(--text-secondary)] font-medium">Initializing System...</div>
        </div>
      </div>
    );
  }

  // If not authenticated and not on login page, don't render children to prevent flashes
  if (!isAuthenticated && pathname !== "/login") {
    return null; 
  }

  return <>{children}</>;
}
