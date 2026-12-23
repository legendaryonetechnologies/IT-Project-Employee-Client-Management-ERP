import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { RoleId } from '@/config/roles';

export type ThemeMode = 'light' | 'dark' | 'system';

interface UIState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  activeRoleId: RoleId;
  activeBranchId: string; // 'all' or branch id
  globalSearchOpen: boolean;
  quickCreateType: string | null;
  tableDensity: 'comfortable' | 'compact';

  setTheme: (theme: ThemeMode) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileMenuOpen: (open: boolean) => void;
  setActiveRoleId: (roleId: RoleId) => void;
  setActiveBranchId: (branchId: string) => void;
  setGlobalSearchOpen: (open: boolean) => void;
  setQuickCreateType: (type: string | null) => void;
  setTableDensity: (density: 'comfortable' | 'compact') => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileMenuOpen: false,
      activeRoleId: 'administrator',
      activeBranchId: 'all',
      globalSearchOpen: false,
      quickCreateType: null,
      tableDensity: 'comfortable',

      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setMobileMenuOpen: (mobileMenuOpen) => set({ mobileMenuOpen }),
      setActiveRoleId: (activeRoleId) => set({ activeRoleId }),
      setActiveBranchId: (activeBranchId) => set({ activeBranchId }),
      setGlobalSearchOpen: (globalSearchOpen) => set({ globalSearchOpen }),
      setQuickCreateType: (quickCreateType) => set({ quickCreateType }),
      setTableDensity: (tableDensity) => set({ tableDensity }),
    }),
    {
      name: 'leo-techflow-ui-prefs',
      partialize: (state) => ({
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        activeRoleId: state.activeRoleId,
        activeBranchId: state.activeBranchId,
        tableDensity: state.tableDensity,
      }),
    }
  )
);
