import { create } from 'zustand';
import { api } from '@/lib/api';

interface User {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
}

interface AppState {
  isAuthenticated: boolean;
  isInitialized: boolean;
  user: User | null;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
  initAuth: () => Promise<void>;
  isSidebarOpen: boolean;
  toggleSidebar: () => void;
  language: string;
  setLanguage: (lang: string) => void;
}

export const useAppStore = create<AppState>((set) => ({
  isAuthenticated: false,
  isInitialized: false,
  user: null,
  token: null,
  isSidebarOpen: true,
  language: typeof window !== 'undefined' ? (localStorage.getItem('erp_language') || 'en') : 'en',
  
  setLanguage: (lang: string) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('erp_language', lang);
    }
    set({ language: lang });
  },

  login: (token, user) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('erp_token', token);
    }
    set({ isAuthenticated: true, user, token });
  },
  
  logout: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('erp_token');
    }
    set({ isAuthenticated: false, user: null, token: null });
  },
  
  initAuth: async () => {
    if (typeof window === 'undefined') return;
    
    const token = localStorage.getItem('erp_token');
    if (!token) {
      set({ isInitialized: true, isAuthenticated: false, user: null, token: null });
      return;
    }

    try {
      const user = await api.getMe();
      if (user && user.id) {
        set({ isInitialized: true, isAuthenticated: true, user, token });
      } else {
        throw new Error("Invalid user data");
      }
    } catch (error) {
      console.error("Auth initialization failed:", error);
      localStorage.removeItem('erp_token');
      set({ isInitialized: true, isAuthenticated: false, user: null, token: null });
    }
  },

  toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
}));
