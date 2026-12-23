import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Bell,
  CheckCheck,
  Download,
  ExternalLink,
  RotateCcw,
  Save,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { clearAllTables, createBackupPayload, restoreBackupPayload, validateBackupPayload } from '@/database/backup';
import { ensureSeeded } from '@/database/seed';
import { useUIStore, type ThemeMode } from '@/stores/uiStore';
import { ROLES, type RoleId } from '@/config/roles';
import { BRAND } from '@/config/brand';
import { BrandLogo, DeveloperCredit } from '@/components/branding/BrandLogo';
import { PageHeader, StatCard } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { FormModal } from '@/components/common/FormModal';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, FormField, Input, NativeSelect } from '@/components/ui/primitives';
import { downloadJSON, exportToCSV, exportToExcel, exportToPDF } from '@/utils/export';
import { formatCompactINR, formatDate, formatDateTime, formatINR } from '@/utils/format';
import type { ActivityLog, DocumentRecord } from '@/types/entities';

// ==================== REPORTS & ANALYTICS ====================

export function ReportsPage() {
  const data = useLiveQuery(async () => {
    const [leads, projects, tasks, bugs, employees, tickets, invoices] = await Promise.all([
      db.leads.toArray(),
      db.projects.toArray(),
      db.tasks.toArray(),
      db.bugs.toArray(),
      db.employees.toArray(),
      db.supportTickets.toArray(),
      db.invoices.toArray(),
    ]);
    return { leads, projects, tasks, bugs, employees, tickets, invoices };
  }, []);

  const reportData = useMemo(() => {
    if (!data) return [];
    const byModel = new Map<string, number>();
    data.projects.forEach((p) => {
      byModel.set(p.commercialModel, (byModel.get(p.commercialModel) || 0) + p.originalBudgetPaise / 100);
    });
    return Array.from(byModel.entries()).map(([model, value]) => ({ model, value: Math.round(value) }));
  }, [data]);

  if (!data) return <div className="py-12 text-center text-sm text-muted-foreground">Loading analytics...</div>;

  const validInv = data.invoices.filter((i) => i.status !== 'Voided' && i.status !== 'Draft');
  const exportSummary = async (fmt: 'csv' | 'excel' | 'pdf') => {
    const headers = ['Category', 'Count', 'Metric'];
    const rows: (string | number)[][] = [
      ['Sales Leads', data.leads.length, `${data.leads.filter((l) => l.status === 'Won').length} won`],
      ['Projects', data.projects.length, formatINR(data.projects.reduce((s, p) => s + p.originalBudgetPaise, 0))],
      ['Tasks', data.tasks.length, `${data.tasks.filter((t) => t.status === 'Done').length} done`],
      ['Bugs', data.bugs.length, `${data.bugs.filter((b) => b.severity === 'Critical').length} critical`],
      ['Employees', data.employees.length, 'Active demo workforce'],
      ['Support Tickets', data.tickets.length, `${data.tickets.filter((t) => !['Resolved', 'Closed'].includes(t.status)).length} open`],
      ['Invoiced Revenue', validInv.length, formatINR(validInv.reduce((s, i) => s + i.totalPaise, 0))],
    ];
    if (fmt === 'csv') exportToCSV('leo-executive-report', headers, rows);
    if (fmt === 'excel') await exportToExcel('leo-executive-report', 'Summary', headers, rows);
    if (fmt === 'pdf') exportToPDF('leo-executive-report', 'Executive Business Intelligence Summary', 'Generated from live local IndexedDB records', headers, rows);
    toast.success(`Exported ${fmt.toUpperCase()} report.`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports & Analytics Centre"
        description="Consolidated sales, delivery, development, workforce, support, and financial intelligence using actual stored records."
        actions={
          <div className="flex gap-1.5">
            <Button variant="outline" size="sm" onClick={() => exportSummary('csv')}>CSV</Button>
            <Button variant="outline" size="sm" onClick={() => exportSummary('excel')}>Excel</Button>
            <Button variant="outline" size="sm" onClick={() => exportSummary('pdf')}>PDF</Button>
          </div>
        }
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard label="Total Contract Value" value={formatCompactINR(data.projects.reduce((s, p) => s + p.originalBudgetPaise, 0))} icon={Download} accent="indigo" />
        <StatCard label="Task Completion" value={`${data.tasks.length ? Math.round((data.tasks.filter((t) => t.status === 'Done').length / data.tasks.length) * 100) : 0}%`} sublabel={`${data.tasks.length} total tasks`} icon={CheckCheck} accent="teal" />
        <StatCard label="Open Support Tickets" value={data.tickets.filter((t) => !['Resolved', 'Closed'].includes(t.status)).length} icon={Bell} accent="amber" />
        <StatCard label="Invoiced Revenue" value={formatCompactINR(validInv.reduce((s, i) => s + i.totalPaise, 0))} icon={Download} accent="emerald" />
      </div>
      <Card>
        <CardHeader><CardTitle>Contracted Value by Commercial Model</CardTitle><CardDescription>Demonstration INR distribution across active and completed projects</CardDescription></CardHeader>
        <CardContent className="h-[290px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={reportData}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
              <XAxis dataKey="model" fontSize={11} />
              <YAxis fontSize={11} tickFormatter={(v) => `₹${Math.round(v / 100000)}L`} />
              <Tooltip formatter={(val: number) => `₹${val.toLocaleString('en-IN')}`} />
              <Bar dataKey="value" fill="#4F46C8" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}

// ==================== NOTIFICATIONS ====================

export function NotificationsPage() {
  const notifs = useLiveQuery(() => db.notifications.orderBy('createdAt').reverse().toArray(), []) ?? [];
  const markAllRead = async () => {
    await db.notifications.toCollection().modify({ read: true });
    toast.success('All notifications marked read.');
  };
  return (
    <div className="space-y-5">
      <PageHeader title="Notifications" description="Local operational alerts for milestones, renewals, approvals, and overdue invoices." actions={<Button variant="outline" size="sm" onClick={markAllRead}><CheckCheck className="h-3.5 w-3.5" /> Mark All Read</Button>} />
      <div className="space-y-2">
        {notifs.map((n) => (
          <Card key={n.id} className={n.read ? 'opacity-70' : 'border-primary/40'}>
            <CardContent className="p-3.5 flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-medium">{n.title}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{n.message}</div>
                <div className="text-[11px] text-muted-foreground mt-1">{n.category} • {formatDateTime(n.createdAt)}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <StatusBadge status={n.severity === 'critical' ? 'Critical' : n.severity === 'warning' ? 'Pending' : 'Open'} showIcon={false} />
                {!n.read && (
                  <Button size="sm" variant="ghost" onClick={() => db.notifications.update(n.id, { read: true })}>Read</Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ==================== DOCUMENTS ====================

export function DocumentsPage() {
  const docs = useLiveQuery(() => db.documents.toArray(), []) ?? [];
  const columns: ColumnDef<DocumentRecord, unknown>[] = [
    { accessorKey: 'title', header: 'Document Title', cell: ({ row }) => <span className="font-medium">{row.original.title}</span> },
    { accessorKey: 'category', header: 'Category', cell: ({ row }) => <StatusBadge status="Active" showIcon={false} /> },
    { accessorKey: 'notes', header: 'Details', cell: ({ row }) => <span className="text-xs text-muted-foreground">{row.original.notes ?? '—'}</span> },
    { accessorKey: 'createdAt', header: 'Created', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.createdAt)}</span> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Documents" description="Centralized local document repository for proposals, invoices, reports, and handover files." />
      <DataTable data={docs} columns={columns} searchPlaceholder="Search documents..." />
    </div>
  );
}

// ==================== ACTIVITY HISTORY ====================

export function ActivityPage() {
  const logs = useLiveQuery(() => db.activityLogs.orderBy('timestamp').reverse().toArray(), []) ?? [];
  const columns: ColumnDef<ActivityLog, unknown>[] = [
    { accessorKey: 'timestamp', header: 'Timestamp', cell: ({ row }) => <span className="text-xs font-mono tabular-nums">{formatDateTime(row.original.timestamp)}</span> },
    { accessorKey: 'userName', header: 'Simulated User', cell: ({ row }) => <span className="text-xs font-medium">{row.original.userName}</span> },
    { accessorKey: 'module', header: 'Module', cell: ({ row }) => <span className="text-xs">{row.original.module}</span> },
    { accessorKey: 'action', header: 'Action', cell: ({ row }) => <StatusBadge status="In Progress" showIcon={false} /> },
    { accessorKey: 'description', header: 'Event Description', cell: ({ row }) => <span className="text-xs">{row.original.description}</span> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Activity History" description="Local chronological log of ERP events (not represented as tamper-proof production auditing)." />
      <DataTable data={logs} columns={columns} searchPlaceholder="Search activity logs..." />
    </div>
  );
}

// ==================== SETTINGS, BACKUP, RESTORE, RESET ====================

export function SettingsPage() {
  const settings = useLiveQuery(() => db.settings.get('default'), []);
  const { theme, setTheme, activeRoleId, setActiveRoleId, tableDensity, setTableDensity } = useUIStore();
  const [companyName, setCompanyName] = useState('');
  const [taxRate, setTaxRate] = useState('18');
  const [resetOpen, setResetOpen] = useState(false);
  const [resetText, setResetText] = useState('');

  const handleSaveBusiness = async () => {
    await db.settings.update('default', {
      companyName: companyName || settings?.companyName || 'Legendary One',
      defaultTaxRatePercent: Math.max(0, Number(taxRate) || 18),
      updatedAt: new Date().toISOString(),
    });
    toast.success('Workspace settings saved to IndexedDB.');
  };

  const handleBackup = async () => {
    const payload = await createBackupPayload();
    downloadJSON(`leo-techflow-backup-${new Date().toISOString().slice(0, 10)}.json`, payload);
    toast.success('Versioned JSON backup exported.');
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const check = validateBackupPayload(parsed);
      if (!check.valid || !check.payload) {
        toast.error(check.error || 'Invalid backup file.');
        return;
      }
      await restoreBackupPayload(check.payload);
      toast.success(`Backup restored successfully (${check.recordCount} records).`);
    } catch {
      toast.error('Failed to parse backup JSON. Existing data preserved.');
    } finally {
      e.target.value = '';
    }
  };

  const handleReset = async () => {
    if (resetText !== 'RESET') {
      toast.error('Please type RESET exactly to confirm.');
      return;
    }
    await clearAllTables();
    await ensureSeeded(true);
    setResetOpen(false);
    setResetText('');
    toast.success('Demonstration dataset reset cleanly.');
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Settings" description="Configure workspace profile, theme, simulated role permissions, JSON backups, and demo data reset." />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle>Appearance & Role Preferences</CardTitle></CardHeader>
          <CardContent className="space-y-3.5">
            <FormField label="Theme Mode">
              <NativeSelect value={theme} onChange={(e) => setTheme(e.target.value as ThemeMode)}>
                <option value="light">Light Theme</option>
                <option value="dark">Dark Theme</option>
                <option value="system">System Default</option>
              </NativeSelect>
            </FormField>
            <FormField label="Table Density">
              <NativeSelect value={tableDensity} onChange={(e) => setTableDensity(e.target.value as 'comfortable' | 'compact')}>
                <option value="comfortable">Comfortable</option>
                <option value="compact">Compact</option>
              </NativeSelect>
            </FormField>
            <FormField label="Simulated User Role">
              <NativeSelect value={activeRoleId} onChange={(e) => setActiveRoleId(e.target.value as RoleId)}>
                {ROLES.map((r) => <option key={r.id} value={r.id}>{r.name} — {r.shortName}</option>)}
              </NativeSelect>
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Business Profile</CardTitle></CardHeader>
          <CardContent className="space-y-3.5">
            <FormField label="Organization Display Name">
              <Input value={companyName || settings?.companyName || ''} onChange={(e) => setCompanyName(e.target.value)} />
            </FormField>
            <FormField label="Default Demo Tax Rate (%)">
              <Input type="number" min="0" max="50" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} />
            </FormField>
            <Button onClick={handleSaveBusiness}><Save className="h-4 w-4" /> Save Settings</Button>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Data Management (Backup, Restore & Demo Reset)</CardTitle>
            <CardDescription>All ERP data lives persistently in browser IndexedDB. Always export a backup before restoring or resetting.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={handleBackup}><Download className="h-4 w-4" /> Export JSON Backup</Button>
            <label className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md border border-border bg-surface text-sm font-medium cursor-pointer hover:bg-secondary/60">
              <Upload className="h-4 w-4" /> Restore Backup JSON
              <input type="file" accept="application/json" onChange={handleRestore} className="hidden" />
            </label>
            <Button variant="destructive" onClick={() => setResetOpen(true)}><RotateCcw className="h-4 w-4" /> Reset Demo Data</Button>
          </CardContent>
        </Card>
      </div>

      <FormModal open={resetOpen} onOpenChange={setResetOpen} title="Confirm Controlled Demo Reset" size="sm">
        <div className="space-y-3">
          <div className="flex items-start gap-2 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 p-3 text-xs text-red-800 dark:text-red-200">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
            <span>This clears local IndexedDB changes and restores the fresh fictional demonstration dataset. Type <strong>RESET</strong> below to proceed.</span>
          </div>
          <Input value={resetText} onChange={(e) => setResetText(e.target.value)} placeholder="Type RESET" />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setResetOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleReset} disabled={resetText !== 'RESET'}>Confirm Reset</Button>
          </div>
        </div>
      </FormModal>
    </div>
  );
}

// ==================== ABOUT LEO TECHFLOW ====================

export function AboutPage() {
  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader title={`About ${BRAND.shortName}`} description={BRAND.fullName} />
      <Card>
        <CardContent className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
            <BrandLogo size="lg" showText subtitle={BRAND.tagline} />
            <a href={BRAND.websiteUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline">
              Visit Official Website <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div><span className="text-xs text-muted-foreground block">Product Name</span><strong>{BRAND.fullName}</strong></div>
            <div><span className="text-xs text-muted-foreground block">Short Name</span><strong>{BRAND.shortName}</strong></div>
            <div><span className="text-xs text-muted-foreground block">Developer</span><strong>{BRAND.companyName}</strong> ({BRAND.companyTagline})</div>
            <div><span className="text-xs text-muted-foreground block">Application Version</span><span className="font-mono">v{BRAND.version}</span></div>
          </div>
          <div className="rounded-lg border border-amber-200 bg-amber-50/70 dark:bg-amber-950/30 dark:border-amber-800/50 p-4 text-xs text-amber-900 dark:text-amber-200 space-y-1">
            <div className="font-semibold">{BRAND.demoNotice}</div>
            <p>All client, employee, project, payroll, support, asset, and invoice records are fictional. No backend services, external APIs, payment processors, real repositories, or surveillance features are used.</p>
          </div>
          <div className="text-xs text-muted-foreground">
            <strong>Core Stack:</strong> React 18, TypeScript (Strict), Vite, Tailwind CSS, TanStack Table, Recharts, Dexie.js (IndexedDB), Zustand, React Router, jsPDF, ExcelJS, Sonner, Vitest.
          </div>
          <div className="pt-2 border-t border-border">
            <DeveloperCredit />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
