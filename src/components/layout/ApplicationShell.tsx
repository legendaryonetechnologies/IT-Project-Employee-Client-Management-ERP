import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { BrandLogo, DeveloperCredit } from '@/components/branding/BrandLogo';
import { NAVIGATION_GROUPS, findNavItemByPath } from '@/config/navigation';
import { ROLES, getRoleById, type RoleId } from '@/config/roles';
import { BRAND } from '@/config/brand';
import { useUIStore } from '@/stores/uiStore';
import { db } from '@/database/db';
import { cn } from '@/utils/cn';
import { GlobalSearchModal } from './GlobalSearchModal';

export function ApplicationShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    theme,
    setTheme,
    sidebarCollapsed,
    toggleSidebar,
    mobileMenuOpen,
    setMobileMenuOpen,
    activeRoleId,
    setActiveRoleId,
    activeBranchId,
    setActiveBranchId,
    setGlobalSearchOpen,
  } = useUIStore();

  const role = getRoleById(activeRoleId);
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];

  // Live operational counters
  const badgeCounts = useLiveQuery(async () => {
    const [newLeads, openTickets, pendingApprovals, overdueInvoices, unreadNotifs, openBugs] =
      await Promise.all([
        db.leads.where('status').equals('New').count(),
        db.supportTickets.where('status').anyOf(['Open', 'Escalated', 'In Progress']).count(),
        db.clientApprovals.where('status').equals('Awaiting Review').count(),
        db.invoices.where('status').equals('Overdue').count(),
        db.notifications.filter((n) => !n.read && !n.dismissed).count(),
        db.bugs.where('severity').equals('Critical').count(),
      ]);
    return {
      leads: newLeads,
      tickets: openTickets,
      approvals: pendingApprovals,
      invoices: overdueInvoices,
      notifications: unreadNotifs,
      blocked: openBugs,
    };
  }, []);

  // Track expanded sidebar groups
  const { group: currentGroup, item: currentItem } = findNavItemByPath(location.pathname);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    NAVIGATION_GROUPS.forEach((g) => {
      init[g.id] = !!g.defaultOpen;
    });
    return init;
  });

  useEffect(() => {
    if (currentGroup && !openGroups[currentGroup.id]) {
      setOpenGroups((prev) => ({ ...prev, [currentGroup.id]: true }));
    }
  }, [currentGroup?.id]);

  // Apply theme class to document root
  useEffect(() => {
    const root = document.documentElement;
    const isDark =
      theme === 'dark' ||
      (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    root.classList.toggle('dark', isDark);
  }, [theme]);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, setMobileMenuOpen]);

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const visibleGroups = NAVIGATION_GROUPS.filter((g) => role.allowedGroups.includes(g.id));

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-fg select-none">
      {/* Brand header */}
      <div
        className={cn(
          'flex h-[60px] items-center border-b border-sidebar-border px-3 shrink-0',
          sidebarCollapsed && !isMobile ? 'justify-center' : 'justify-between'
        )}
      >
        <Link to="/dashboard" className="min-w-0">
          <BrandLogo
            size={sidebarCollapsed && !isMobile ? 'sm' : 'md'}
            showText={!sidebarCollapsed || isMobile}
            subtitle="IT Delivery ERP"
            lightText
          />
        </Link>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="p-1.5 rounded-md text-sidebar-muted hover:text-white hover:bg-white/10"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          !sidebarCollapsed && (
            <button
              type="button"
              onClick={toggleSidebar}
              className="p-1.5 rounded-md text-sidebar-muted hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )
        )}
      </div>

      {/* Expand button when collapsed */}
      {sidebarCollapsed && !isMobile && (
        <div className="flex justify-center py-2 border-b border-sidebar-border">
          <button
            type="button"
            onClick={toggleSidebar}
            className="p-1.5 rounded-md text-sidebar-muted hover:text-white hover:bg-white/10"
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Workspace / Branch selector */}
      {(!sidebarCollapsed || isMobile) && (
        <div className="px-3 py-2.5 border-b border-sidebar-border shrink-0">
          <label className="text-[10px] font-semibold uppercase tracking-wider text-sidebar-muted block mb-1">
            Branch Workspace
          </label>
          <select
            value={activeBranchId}
            onChange={(e) => setActiveBranchId(e.target.value)}
            className="w-full rounded-md bg-white/10 border border-white/15 px-2.5 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-300"
          >
            <option value="all" className="text-slate-900">All Branches ({branches.length})</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id} className="text-slate-900">
                {b.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2 py-2.5 space-y-1">
        {visibleGroups.map((group) => {
          const isOpen = !!openGroups[group.id];
          if (sidebarCollapsed && !isMobile) {
            return (
              <div key={group.id} className="space-y-0.5 pb-1.5 mb-1.5 border-b border-sidebar-border/60 last:border-b-0">
                {group.items.slice(0, 3).map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.id}
                      to={item.path}
                      title={item.label}
                      className={({ isActive }) =>
                        cn(
                          'flex h-9 w-full items-center justify-center rounded-md transition-colors',
                          isActive
                            ? 'bg-sidebar-active text-white shadow-sm'
                            : 'text-sidebar-muted hover:bg-white/10 hover:text-white'
                        )
                      }
                    >
                      <Icon className="h-4 w-4" />
                    </NavLink>
                  );
                })}
              </div>
            );
          }

          return (
            <div key={group.id} className="mb-1">
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-sidebar-muted hover:text-white transition-colors"
              >
                <span className="truncate">{group.label}</span>
                {isOpen ? (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-70" />
                )}
              </button>
              {isOpen && (
                <div className="mt-0.5 space-y-0.5 pl-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const count = item.badgeKey ? badgeCounts?.[item.badgeKey] ?? 0 : 0;
                    return (
                      <NavLink
                        key={item.id}
                        to={item.path}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center justify-between gap-2 rounded-md px-2.5 py-[6.5px] text-[12.5px] font-medium transition-colors duration-150',
                            isActive
                              ? 'bg-sidebar-active text-white shadow-sm'
                              : 'text-sidebar-fg/80 hover:bg-white/10 hover:text-white'
                          )
                        }
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon className="h-[15px] w-[15px] shrink-0 opacity-90" />
                          <span className="truncate">{item.label}</span>
                        </div>
                        {count > 0 && (
                          <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold text-white tabular-nums leading-none">
                            {count}
                          </span>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Footer Attribution */}
      {(!sidebarCollapsed || isMobile) && (
        <div className="border-t border-sidebar-border px-3 py-2.5 shrink-0 space-y-1">
          <div className="text-[10.5px] text-sidebar-muted truncate">
            {BRAND.shortName} v{BRAND.version}
          </div>
          <DeveloperCredit light />
        </div>
      )}
    </div>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 border-r border-sidebar-border transition-all duration-200 no-print',
          sidebarCollapsed ? 'w-[72px]' : 'w-[260px]'
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="absolute left-0 top-0 h-full w-[272px] shadow-elevated">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        {/* Subtle Demonstration Notice Bar */}
        <div className="no-print bg-indigo-50/90 dark:bg-indigo-950/50 border-b border-indigo-200/70 dark:border-indigo-800/50 px-4 py-1 text-center text-[11px] font-medium text-indigo-800 dark:text-indigo-200">
          {BRAND.demoNotice} — Simulated permissions, fictional records, zero external integrations.
        </div>

        {/* Header */}
        <header className="no-print flex h-[56px] shrink-0 items-center justify-between gap-3 border-b border-border bg-surface px-3 sm:px-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="lg:hidden">
              <BrandLogo size="sm" />
            </div>
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground min-w-0">
              <Link to="/dashboard" className="hover:text-foreground transition-colors shrink-0">
                {BRAND.shortName}
              </Link>
              {currentGroup && (
                <>
                  <span>/</span>
                  <span className="truncate">{currentGroup.label}</span>
                </>
              )}
              {currentItem && (
                <>
                  <span>/</span>
                  <span className="font-medium text-foreground truncate">{currentItem.label}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={() => setGlobalSearchOpen(true)}
              className="hidden md:flex items-center gap-2 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs text-muted-foreground hover:border-primary/40 hover:text-foreground transition-colors"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Search ERP...</span>
              <kbd className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                Ctrl K
              </kbd>
            </button>
            <button
              type="button"
              onClick={() => setGlobalSearchOpen(true)}
              className="md:hidden rounded-md p-1.5 text-muted-foreground hover:bg-secondary"
              aria-label="Global search"
            >
              <Search className="h-4 w-4" />
            </button>

            {/* Quick Create */}
            <select
              value=""
              onChange={(e) => {
                if (e.target.value) navigate(e.target.value);
              }}
              aria-label="Quick create"
              className="hidden sm:block h-8 rounded-md border border-primary/30 bg-accent/60 px-2 text-xs font-medium text-accent-foreground focus:outline-none focus:ring-2 focus:ring-ring cursor-pointer"
            >
              <option value="">+ Quick Action</option>
              <option value="/leads">Add Lead</option>
              <option value="/clients">Register Client</option>
              <option value="/proposals">Create Proposal</option>
              <option value="/projects">Create Project</option>
              <option value="/tasks">Add Task</option>
              <option value="/timesheets">Record Timesheet</option>
              <option value="/support-tickets">Create Support Ticket</option>
              <option value="/invoices">Generate Invoice</option>
            </select>
            <button
              type="button"
              onClick={() => navigate('/tasks')}
              className="sm:hidden rounded-md bg-primary p-1.5 text-primary-foreground"
              aria-label="Quick add task"
            >
              <Plus className="h-4 w-4" />
            </button>

            {/* Notifications */}
            <button
              type="button"
              onClick={() => navigate('/notifications')}
              className="relative rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
              aria-label="Notifications"
            >
              <Bell className="h-[18px] w-[18px]" />
              {(badgeCounts?.notifications ?? 0) > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-destructive px-1 text-[9.5px] font-bold text-white tabular-nums">
                  {badgeCounts?.notifications}
                </span>
              )}
            </button>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
              aria-label="Toggle theme"
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
            </button>

            {/* Simulated Role Switcher */}
            <div className="hidden xl:flex items-center gap-1.5 pl-2 border-l border-border">
              <div className="flex flex-col text-right leading-tight">
                <span className="text-[11.5px] font-semibold text-foreground">{role.userName}</span>
                <span className="text-[10px] text-muted-foreground">Simulated Role</span>
              </div>
              <select
                value={activeRoleId}
                onChange={(e) => setActiveRoleId(e.target.value as RoleId)}
                aria-label="Switch simulated role"
                className="h-8 rounded-md border border-border bg-surface px-2 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {ROLES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </header>

        {/* Scrollable Workspace Content */}
        <main className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 lg:px-7">
          <div className="mx-auto max-w-[1600px]">
            <Outlet />
          </div>
          <footer className="no-print mt-10 pt-4 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-muted-foreground">
            <span>
              {BRAND.fullName} — {BRAND.tagline}
            </span>
            <DeveloperCredit />
          </footer>
        </main>
      </div>

      <GlobalSearchModal />
    </div>
  );
}
