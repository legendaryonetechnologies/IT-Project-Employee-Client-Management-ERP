import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { ArrowLeft, CheckCircle2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db, logActivity, nextRef } from '@/database/db';
import { useUIStore } from '@/stores/uiStore';
import { getRoleById } from '@/config/roles';
import { COMMERCIAL_MODELS, PROJECT_METHODOLOGIES, SERVICE_CATEGORIES } from '@/config/defaults';
import { PageHeader, StatCard } from '@/components/common/PageHeader';
import { PriorityBadge, StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { FormModal } from '@/components/common/FormModal';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, FormField, Input, NativeSelect, Textarea } from '@/components/ui/primitives';
import {
  calculateMilestoneProgress,
  calculateProjectProfitability,
  calculateTaskProgress,
  deriveProjectHealth,
} from '@/domain/calculations';
import { formatDate, formatINR, formatMinutes, rupeesToPaise } from '@/utils/format';
import { generateId } from '@/utils/id';
import type { ChangeRequest, ClientApproval, Project, ProjectMilestone, ProjectRequirement, ProjectRisk } from '@/types/entities';

// ==================== PROJECT PORTFOLIO ====================

export function ProjectPortfolioPage() {
  const navigate = useNavigate();
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const milestones = useLiveQuery(() => db.milestones.toArray(), []) ?? [];
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const risks = useLiveQuery(() => db.risks.toArray(), []) ?? [];
  const [view, setView] = useState('all');

  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.companyName])), [clients]);

  const enriched = useMemo(() => {
    return projects.map((p) => {
      const pMs = milestones.filter((m) => m.projectId === p.id);
      const pTasks = tasks.filter((t) => t.projectId === p.id);
      const pRisks = risks.filter((r) => r.projectId === p.id);
      return {
        ...p,
        clientName: clientMap.get(p.clientId) ?? '—',
        health: deriveProjectHealth(p, pMs, pTasks, pRisks),
        milestoneProgress: calculateMilestoneProgress(pMs),
        taskProgress: calculateTaskProgress(pTasks),
        openMilestones: pMs.filter((m) => m.status !== 'Completed' && m.status !== 'Cancelled').length,
      };
    });
  }, [projects, milestones, tasks, risks, clientMap]);

  const filtered = useMemo(() => {
    if (view === 'active') return enriched.filter((p) => ['In Progress', 'Client Review', 'Planning', 'Blocked'].includes(p.status));
    if (view === 'attention') return enriched.filter((p) => p.health === 'Attention Required' || p.health === 'Blocked');
    if (view === 'completed') return enriched.filter((p) => p.status === 'Completed');
    return enriched;
  }, [enriched, view]);

  const columns: ColumnDef<(typeof enriched)[number], unknown>[] = [
    { accessorKey: 'ref', header: 'Project ID', cell: ({ row }) => <span className="font-mono text-xs font-medium">{row.original.ref}</span> },
    {
      accessorKey: 'name',
      header: 'Project / Client',
      cell: ({ row }) => (
        <div>
          <div className="font-medium text-foreground">{row.original.name}</div>
          <div className="text-xs text-muted-foreground">{row.original.clientName}</div>
        </div>
      ),
    },
    { accessorKey: 'commercialModel', header: 'Model', cell: ({ row }) => <span className="text-xs">{row.original.commercialModel}</span> },
    { accessorKey: 'originalBudgetPaise', header: 'Contract Value', cell: ({ row }) => <span className="font-semibold tabular-nums">{formatINR(row.original.originalBudgetPaise + row.original.approvedChangeBudgetPaise)}</span> },
    {
      accessorKey: 'milestoneProgress',
      header: 'Milestone Progress',
      cell: ({ row }) => (
        <div className="w-28 space-y-1">
          <div className="flex justify-between text-[11px] tabular-nums"><span>{row.original.milestoneProgress}%</span><span className="text-muted-foreground">{row.original.openMilestones} left</span></div>
          <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
            <div className="h-full bg-primary rounded-full" style={{ width: `${row.original.milestoneProgress}%` }} />
          </div>
        </div>
      ),
    },
    { accessorKey: 'health', header: 'Health', cell: ({ row }) => <StatusBadge status={row.original.health} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} showIcon={false} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Project Portfolio"
        description="Portfolio-level governance with derived project health, weighted milestone progress, and revised approved budgets."
      />
      <div className="flex flex-wrap gap-1.5">
        {[['all', `All (${enriched.length})`], ['active', 'Active'], ['attention', 'Attention / Blocked'], ['completed', 'Completed']].map(([k, lbl]) => (
          <Button key={k} size="sm" variant={view === k ? 'default' : 'outline'} onClick={() => setView(k)}>{lbl}</Button>
        ))}
      </div>
      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search portfolio..."
        onRowClick={(r) => navigate(`/projects/${r.id}`)}
        exportTitle="Project Portfolio"
        exportFilename="leo-portfolio"
        exportColumns={[
          { header: 'ID', accessor: (r) => r.ref },
          { header: 'Project', accessor: (r) => r.name },
          { header: 'Client', accessor: (r) => r.clientName },
          { header: 'Contract Value (INR)', accessor: (r) => (r.originalBudgetPaise + r.approvedChangeBudgetPaise) / 100 },
          { header: 'Milestone %', accessor: (r) => r.milestoneProgress },
          { header: 'Health', accessor: (r) => r.health },
        ]}
      />
    </div>
  );
}

// ==================== PROJECTS ====================

export function ProjectsPage() {
  const navigate = useNavigate();
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const departments = useLiveQuery(() => db.departments.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const role = getRoleById(useUIStore((s) => s.activeRoleId));
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    name: '',
    clientId: '',
    category: SERVICE_CATEGORIES[2] as string,
    methodology: 'Scrum' as Project['methodology'],
    commercialModel: COMMERCIAL_MODELS[0] as string,
    budgetRupees: '350000',
    startDate: new Date().toISOString().slice(0, 10),
    targetEndDate: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
    description: '',
  });

  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.companyName])), [clients]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('Project name is required.');
    const ref = await nextRef('LEO-PRJ');
    const now = new Date().toISOString();
    const id = generateId();
    await db.projects.add({
      id,
      ref,
      name: form.name.trim(),
      clientId: form.clientId || clients[0]?.id || '',
      branchId: branches[0]?.id || '',
      departmentId: departments[0]?.id || '',
      category: form.category,
      description: form.description || 'Software delivery project.',
      approvedScope: form.description || 'Initial scoped delivery.',
      managerId: employees[0]?.id,
      teamLeadId: employees[2]?.id,
      teamIds: [],
      startDate: form.startDate,
      targetEndDate: form.targetEndDate,
      originalBudgetPaise: rupeesToPaise(Number(form.budgetRupees) || 0),
      approvedChangeBudgetPaise: 0,
      estimatedMinutes: 12000,
      commercialModel: form.commercialModel,
      methodology: form.methodology,
      priority: 'High',
      status: 'Planning',
      createdAt: now,
      updatedAt: now,
    });
    await logActivity({
      userName: role.userName,
      module: 'Projects',
      action: 'Create',
      recordRef: ref,
      targetRoute: `/projects/${id}`,
      description: `Created project ${ref} — ${form.name}.`,
    });
    toast.success(`Project ${ref} created.`);
    setModalOpen(false);
    setForm((f) => ({ ...f, name: '', description: '' }));
  };

  const columns: ColumnDef<Project, unknown>[] = [
    { accessorKey: 'ref', header: 'ID', cell: ({ row }) => <span className="font-mono text-xs font-medium">{row.original.ref}</span> },
    {
      accessorKey: 'name',
      header: 'Project',
      cell: ({ row }) => (
        <div>
          <div className="font-medium">{row.original.name}</div>
          <div className="text-xs text-muted-foreground">{clientMap.get(row.original.clientId) ?? '—'} • {row.original.methodology}</div>
        </div>
      ),
    },
    { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <PriorityBadge priority={row.original.priority} /> },
    { accessorKey: 'originalBudgetPaise', header: 'Budget', cell: ({ row }) => <span className="font-semibold tabular-nums">{formatINR(row.original.originalBudgetPaise)}</span> },
    { accessorKey: 'targetEndDate', header: 'Target Date', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.targetEndDate)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Projects"
        description="Manage software development projects across Agile, Scrum, Kanban, Waterfall, and Hybrid methodologies."
        actions={<Button onClick={() => setModalOpen(true)}><Plus className="h-4 w-4" /> Create Project</Button>}
      />
      <DataTable data={projects} columns={columns} searchPlaceholder="Search projects..." onRowClick={(r) => navigate(`/projects/${r.id}`)} />
      <FormModal open={modalOpen} onOpenChange={setModalOpen} title="Create Software Project" size="lg">
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <FormField label="Project Name" required className="sm:col-span-2">
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </FormField>
          <FormField label="Client">
            <NativeSelect value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.companyName}</option>)}
            </NativeSelect>
          </FormField>
          <FormField label="Methodology">
            <NativeSelect value={form.methodology} onChange={(e) => setForm({ ...form, methodology: e.target.value as Project['methodology'] })}>
              {PROJECT_METHODOLOGIES.map((m) => <option key={m} value={m}>{m}</option>)}
            </NativeSelect>
          </FormField>
          <FormField label="Commercial Model">
            <NativeSelect value={form.commercialModel} onChange={(e) => setForm({ ...form, commercialModel: e.target.value })}>
              {COMMERCIAL_MODELS.map((m) => <option key={m} value={m}>{m}</option>)}
            </NativeSelect>
          </FormField>
          <FormField label="Approved Budget (INR)">
            <Input type="number" value={form.budgetRupees} onChange={(e) => setForm({ ...form, budgetRupees: e.target.value })} />
          </FormField>
          <FormField label="Start Date">
            <Input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
          </FormField>
          <FormField label="Target Completion">
            <Input type="date" value={form.targetEndDate} onChange={(e) => setForm({ ...form, targetEndDate: e.target.value })} />
          </FormField>
          <FormField label="Description & Approved Scope" className="sm:col-span-2">
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </FormField>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Create Project</Button>
          </div>
        </form>
      </FormModal>
    </div>
  );
}

// ==================== PROJECT DETAIL WORKSPACE ====================

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');

  const data = useLiveQuery(async () => {
    if (!id) return null;
    const project = await db.projects.get(id);
    if (!project) return null;
    const [client, milestones, requirements, tasks, sprints, bugs, risks, changes, approvals, allocations, timesheets, invoices, expenses] = await Promise.all([
      db.clients.get(project.clientId),
      db.milestones.where('projectId').equals(id).toArray(),
      db.requirements.where('projectId').equals(id).toArray(),
      db.tasks.where('projectId').equals(id).toArray(),
      db.sprints.where('projectId').equals(id).toArray(),
      db.bugs.where('projectId').equals(id).toArray(),
      db.risks.where('projectId').equals(id).toArray(),
      db.changeRequests.where('projectId').equals(id).toArray(),
      db.clientApprovals.where('projectId').equals(id).toArray(),
      db.resourceAllocations.where('projectId').equals(id).toArray(),
      db.timesheets.where('projectId').equals(id).toArray(),
      db.invoices.where('projectId').equals(id).toArray(),
      db.vendorExpenses.where('projectId').equals(id).toArray(),
    ]);
    return { project, client, milestones, requirements, tasks, sprints, bugs, risks, changes, approvals, allocations, timesheets, invoices, expenses };
  }, [id]);

  if (data === null) {
    return (
      <div className="py-16 text-center">
        <p className="text-sm text-muted-foreground">Project not found.</p>
        <Button variant="outline" className="mt-3" onClick={() => navigate('/projects')}>Back to Projects</Button>
      </div>
    );
  }
  if (!data) return <div className="py-16 text-center text-sm text-muted-foreground">Loading project workspace...</div>;

  const { project, client, milestones, requirements, tasks, sprints, bugs, risks, changes, approvals, timesheets, invoices, expenses } = data;
  const msProgress = calculateMilestoneProgress(milestones);
  const taskProgress = calculateTaskProgress(tasks);
  const health = deriveProjectHealth(project, milestones, tasks, risks);
  const prof = calculateProjectProfitability(project, changes, invoices, timesheets, expenses, 12);

  const tabs = [
    ['overview', 'Overview'],
    ['milestones', `Milestones (${milestones.length})`],
    ['requirements', `Requirements (${requirements.length})`],
    ['tasks', `Tasks (${tasks.length})`],
    ['bugs', `Bugs (${bugs.length})`],
    ['changes', `Changes (${changes.length})`],
    ['risks', `Risks (${risks.length})`],
    ['approvals', `Approvals (${approvals.length})`],
    ['finance', 'Budget & Billing'],
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Link to="/projects" className="inline-flex items-center gap-1 hover:text-foreground"><ArrowLeft className="h-3.5 w-3.5" /> Projects</Link>
        <span>/</span>
        <span className="font-mono">{project.ref}</span>
      </div>

      <PageHeader
        title={project.name}
        badge={
          <div className="flex gap-1.5">
            <StatusBadge status={health} />
            <StatusBadge status={project.status} showIcon={false} />
          </div>
        }
        description={`${client?.companyName ?? 'Client'} • ${project.commercialModel} • ${project.methodology} • Target ${formatDate(project.targetEndDate)}`}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard label="Revised Contract" value={formatINR(prof.revisedContractPaise)} sublabel={`Base: ${formatINR(prof.originalContractPaise)}`} icon={CheckCircle2} accent="indigo" />
        <StatCard label="Milestone Progress" value={`${msProgress}%`} sublabel={`Task completion: ${taskProgress}%`} icon={CheckCircle2} accent="teal" />
        <StatCard label="Net Invoiced" value={formatINR(prof.netInvoicedPaise)} sublabel={`Collected: ${formatINR(prof.collectedPaise)}`} icon={CheckCircle2} accent="blue" />
        <StatCard label="Gross Contribution" value={formatINR(prof.grossContributionPaise)} sublabel={`Margin: ${prof.contributionMarginPercent}%`} icon={CheckCircle2} accent={prof.grossContributionPaise >= 0 ? 'emerald' : 'rose'} />
      </div>

      <div className="flex flex-wrap gap-1 border-b border-border pb-2">
        {tabs.map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              tab === k ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <Card>
          <CardHeader><CardTitle>Project Overview</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="text-muted-foreground">{project.description}</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-border">
              <div><span className="text-xs text-muted-foreground block">Start Date</span>{formatDate(project.startDate)}</div>
              <div><span className="text-xs text-muted-foreground block">Target End</span>{formatDate(project.targetEndDate)}</div>
              <div><span className="text-xs text-muted-foreground block">Estimated Hours</span>{formatMinutes(project.estimatedMinutes, 'decimal')}</div>
              <div><span className="text-xs text-muted-foreground block">Sprints</span>{sprints.length}</div>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === 'milestones' && (
        <Card>
          <CardHeader><CardTitle>Delivery & Billing Milestones</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {milestones.map((m) => (
              <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3 text-xs">
                <div>
                  <div className="font-medium text-sm">{m.name}</div>
                  <div className="text-muted-foreground">{m.phase} • Due {formatDate(m.dueDate)} • Weight: {m.weightPercent}%</div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold tabular-nums">{formatINR(m.billingAmountPaise)}</span>
                  <StatusBadge status={m.status} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {tab === 'requirements' && (
        <Card>
          <CardHeader><CardTitle>Requirements Baseline</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {requirements.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3 text-xs">
                <div><div className="font-medium text-sm">{r.ref} — {r.title}</div><div className="text-muted-foreground">{r.category} • Rev {r.revision}</div></div>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {tab === 'tasks' && (
        <Card>
          <CardHeader><CardTitle>Tasks & Stories</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {tasks.map((t) => (
              <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-2.5 text-xs">
                <div><span className="font-mono text-muted-foreground mr-2">{t.ref}</span><span className="font-medium">{t.title}</span></div>
                <div className="flex items-center gap-2"><PriorityBadge priority={t.priority} /><StatusBadge status={t.status} showIcon={false} /></div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {tab === 'bugs' && (
        <Card>
          <CardHeader><CardTitle>Project Defects</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {bugs.length === 0 && <p className="text-xs text-muted-foreground">No bugs logged for this project.</p>}
            {bugs.map((b) => (
              <div key={b.id} className="flex items-center justify-between rounded-md border border-border p-2.5 text-xs">
                <div><span className="font-mono mr-2 text-muted-foreground">{b.ref}</span><span className="font-medium">{b.title}</span></div>
                <StatusBadge status={b.status} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {tab === 'changes' && (
        <Card>
          <CardHeader><CardTitle>Change Requests</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {changes.length === 0 && <p className="text-xs text-muted-foreground">No change requests submitted.</p>}
            {changes.map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-md border border-border p-3 text-xs">
                <div><div className="font-medium text-sm">{c.ref} — {c.title}</div><div className="text-muted-foreground">{c.reason}</div></div>
                <div className="flex items-center gap-2"><span className="font-semibold tabular-nums">{formatINR(c.costImpactPaise)}</span><StatusBadge status={c.status} /></div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {tab === 'risks' && (
        <Card>
          <CardHeader><CardTitle>Risks & Issues</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {risks.length === 0 && <p className="text-xs text-muted-foreground">No risks recorded.</p>}
            {risks.map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-md border border-border p-3 text-xs">
                <div><div className="font-medium text-sm">{r.title}</div><div className="text-muted-foreground">Impact: {r.impact} • {r.mitigationPlan}</div></div>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {tab === 'approvals' && (
        <Card>
          <CardHeader><CardTitle>Client Deliverable Approvals</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {approvals.map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded-md border border-border p-3 text-xs">
                <div><div className="font-medium text-sm">{a.deliverableTitle}</div><div className="text-muted-foreground">{a.approvalType} • Due {formatDate(a.dueDate)}</div></div>
                <StatusBadge status={a.status} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {tab === 'finance' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader><CardTitle>Cost Breakdown (Demo)</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="flex justify-between"><span>Approved Labour Cost</span><span className="font-medium tabular-nums">{formatINR(prof.labourCostPaise)}</span></div>
              <div className="flex justify-between"><span>External Vendor Expenses</span><span className="font-medium tabular-nums">{formatINR(prof.externalExpensePaise)}</span></div>
              <div className="flex justify-between"><span>Shared Overhead (12%)</span><span className="font-medium tabular-nums">{formatINR(prof.overheadPaise)}</span></div>
              <div className="flex justify-between font-bold text-sm border-t pt-2"><span>Total Recorded Cost</span><span className="tabular-nums">{formatINR(prof.totalCostPaise)}</span></div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Invoices & Collections</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs">
              {invoices.map((i) => (
                <div key={i.id} className="flex justify-between border border-border rounded p-2">
                  <span className="font-mono">{i.ref}</span>
                  <span className="tabular-nums font-medium">{formatINR(i.totalPaise)} ({i.status})</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

// ==================== ROADMAP, MILESTONES, REQUIREMENTS, CHANGES, RISKS, APPROVALS ====================

export function RoadmapPage() {
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const milestones = useLiveQuery(() => db.milestones.toArray(), []) ?? [];

  return (
    <div className="space-y-5">
      <PageHeader title="Project Roadmap" description="Cross-project visual timeline of planned phases, milestones, and target completion windows." />
      <Card>
        <CardContent className="p-4 space-y-3 overflow-x-auto">
          {projects.slice(0, 12).map((p) => {
            const pMs = milestones.filter((m) => m.projectId === p.id);
            const prog = calculateMilestoneProgress(pMs);
            return (
              <div key={p.id} className="min-w-[640px] border-b border-border/60 pb-3 last:border-b-0">
                <div className="flex items-center justify-between mb-1.5">
                  <Link to={`/projects/${p.id}`} className="text-sm font-medium hover:text-primary">{p.ref} — {p.name}</Link>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{formatDate(p.startDate)} → {formatDate(p.targetEndDate)}</span>
                    <StatusBadge status={p.status} showIcon={false} />
                  </div>
                </div>
                <div className="relative h-6 rounded-md bg-secondary/70 overflow-hidden flex items-center">
                  <div className="h-full bg-primary/80 transition-all" style={{ width: `${Math.max(8, prog)}%` }} />
                  <span className="absolute left-2 text-[11px] font-semibold text-white drop-shadow-sm tabular-nums">{prog}% milestone progress</span>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}

export function MilestonesPage() {
  const milestones = useLiveQuery(() => db.milestones.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const projMap = useMemo(() => new Map(projects.map((p) => [p.id, `${p.ref} ${p.name}`])), [projects]);

  const markComplete = async (m: ProjectMilestone) => {
    await db.milestones.update(m.id, { status: 'Completed', completedDate: new Date().toISOString().slice(0, 10), updatedAt: new Date().toISOString() });
    toast.success(`Milestone "${m.name}" marked completed.`);
  };

  const columns: ColumnDef<ProjectMilestone, unknown>[] = [
    { id: 'project', header: 'Project', cell: ({ row }) => <span className="text-xs font-medium">{projMap.get(row.original.projectId) ?? '—'}</span> },
    { accessorKey: 'name', header: 'Milestone', cell: ({ row }) => <div><div className="font-medium text-sm">{row.original.name}</div><div className="text-xs text-muted-foreground">{row.original.phase}</div></div> },
    { accessorKey: 'weightPercent', header: 'Weight', cell: ({ row }) => <span className="tabular-nums text-xs">{row.original.weightPercent}%</span> },
    { accessorKey: 'billingAmountPaise', header: 'Billing Value', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.billingAmountPaise)}</span> },
    { accessorKey: 'dueDate', header: 'Due Date', cell: ({ row }) => <span className="tabular-nums text-xs">{formatDate(row.original.dueDate)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Action',
      cell: ({ row }) =>
        row.original.status !== 'Completed' ? (
          <Button size="sm" variant="outline" onClick={() => markComplete(row.original)}>Complete</Button>
        ) : <span className="text-xs text-muted-foreground">Done</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Project Milestones" description="Weighted delivery and commercial billing milestones across all active projects." />
      <DataTable data={milestones} columns={columns} searchPlaceholder="Search milestones..." />
    </div>
  );
}

export function RequirementsPage() {
  const reqs = useLiveQuery(() => db.requirements.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const projMap = useMemo(() => new Map(projects.map((p) => [p.id, p.ref])), [projects]);

  const columns: ColumnDef<ProjectRequirement, unknown>[] = [
    { accessorKey: 'ref', header: 'Req ID', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span> },
    { id: 'proj', header: 'Project', cell: ({ row }) => <span className="font-mono text-xs">{projMap.get(row.original.projectId) ?? '—'}</span> },
    { accessorKey: 'title', header: 'Requirement', cell: ({ row }) => <div><div className="font-medium">{row.original.title}</div><div className="text-xs text-muted-foreground">{row.original.category}</div></div> },
    { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <PriorityBadge priority={row.original.priority} /> },
    { accessorKey: 'revision', header: 'Rev', cell: ({ row }) => <span className="text-xs font-mono">v{row.original.revision}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Project Requirements" description="Structured functional and non-functional requirements with preserved approved baseline revisions." />
      <DataTable data={reqs} columns={columns} searchPlaceholder="Search requirements..." />
    </div>
  );
}

export function ChangeRequestsPage() {
  const changes = useLiveQuery(() => db.changeRequests.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const projMap = useMemo(() => new Map(projects.map((p) => [p.id, p.name])), [projects]);

  const approveChange = async (cr: ChangeRequest) => {
    if (cr.appliedToBaseline) return toast.info('Already applied to project baseline.');
    await db.transaction('rw', db.changeRequests, db.projects, async () => {
      const proj = await db.projects.get(cr.projectId);
      if (proj) {
        await db.projects.update(proj.id, {
          approvedChangeBudgetPaise: (proj.approvedChangeBudgetPaise || 0) + cr.costImpactPaise,
          updatedAt: new Date().toISOString(),
        });
      }
      await db.changeRequests.update(cr.id, {
        status: 'Approved',
        appliedToBaseline: true,
        updatedAt: new Date().toISOString(),
      });
    });
    toast.success(`${cr.ref} approved and applied to project budget once.`);
  };

  const columns: ColumnDef<ChangeRequest, unknown>[] = [
    { accessorKey: 'ref', header: 'CR #', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span> },
    { accessorKey: 'title', header: 'Change Request', cell: ({ row }) => <div><div className="font-medium">{row.original.title}</div><div className="text-xs text-muted-foreground">{projMap.get(row.original.projectId) ?? '—'}</div></div> },
    { accessorKey: 'costImpactPaise', header: 'Cost Impact', cell: ({ row }) => <span className="tabular-nums font-semibold">{formatINR(row.original.costImpactPaise)}</span> },
    { accessorKey: 'scheduleImpactDays', header: 'Schedule Impact', cell: ({ row }) => <span className="text-xs tabular-nums">+{row.original.scheduleImpactDays} days</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Action',
      cell: ({ row }) =>
        !row.original.appliedToBaseline ? (
          <Button size="sm" variant="outline" onClick={() => approveChange(row.original)}>Approve</Button>
        ) : <span className="text-xs text-emerald-700 dark:text-emerald-300">Applied</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Change Requests" description="Controlled scope changes applied to project baselines strictly once with full cost and schedule impact history." />
      <DataTable data={changes} columns={columns} searchPlaceholder="Search change requests..." />
    </div>
  );
}

export function RisksPage() {
  const risks = useLiveQuery(() => db.risks.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const projMap = useMemo(() => new Map(projects.map((p) => [p.id, p.ref])), [projects]);

  const columns: ColumnDef<ProjectRisk, unknown>[] = [
    { accessorKey: 'type', header: 'Type', cell: ({ row }) => <span className="text-xs font-medium">{row.original.type}</span> },
    { id: 'proj', header: 'Project', cell: ({ row }) => <span className="font-mono text-xs">{projMap.get(row.original.projectId) ?? '—'}</span> },
    { accessorKey: 'title', header: 'Title', cell: ({ row }) => <div><div className="font-medium">{row.original.title}</div><div className="text-xs text-muted-foreground">{row.original.mitigationPlan}</div></div> },
    { accessorKey: 'probability', header: 'Probability', cell: ({ row }) => <span className="text-xs">{row.original.probability}</span> },
    { accessorKey: 'impact', header: 'Impact', cell: ({ row }) => <PriorityBadge priority={row.original.impact} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Project Risks & Issues" description="Dedicated risk and issue register flagging projects requiring management attention." />
      <DataTable data={risks} columns={columns} searchPlaceholder="Search risks and issues..." />
    </div>
  );
}

export function ClientApprovalsPage() {
  const approvals = useLiveQuery(() => db.clientApprovals.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.companyName])), [clients]);

  const recordApproval = async (a: ClientApproval) => {
    await db.clientApprovals.update(a.id, {
      status: 'Recorded Approved',
      approvedDate: new Date().toISOString().slice(0, 10),
      updatedAt: new Date().toISOString(),
    });
    toast.success(`Recorded demo approval for "${a.deliverableTitle}".`);
  };

  const columns: ColumnDef<ClientApproval, unknown>[] = [
    { accessorKey: 'deliverableTitle', header: 'Deliverable', cell: ({ row }) => <div><div className="font-medium">{row.original.deliverableTitle}</div><div className="text-xs text-muted-foreground">{clientMap.get(row.original.clientId) ?? '—'}</div></div> },
    { accessorKey: 'approvalType', header: 'Type', cell: ({ row }) => <span className="text-xs">{row.original.approvalType}</span> },
    { accessorKey: 'dueDate', header: 'Due Date', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.dueDate)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Action',
      cell: ({ row }) =>
        row.original.status !== 'Recorded Approved' ? (
          <Button size="sm" variant="outline" onClick={() => recordApproval(row.original)}>Record Approved</Button>
        ) : <span className="text-xs text-muted-foreground">{formatDate(row.original.approvedDate)}</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Client Approvals" description="Manually recorded fictional client acceptance entries — does not imply real external sign-off." />
      <DataTable data={approvals} columns={columns} searchPlaceholder="Search approvals..." />
    </div>
  );
}
