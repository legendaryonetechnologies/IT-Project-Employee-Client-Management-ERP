import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, CheckCircle2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db, logActivity, nextRef } from '@/database/db';
import { useUIStore } from '@/stores/uiStore';
import { getRoleById } from '@/config/roles';
import { PageHeader, StatCard } from '@/components/common/PageHeader';
import { PriorityBadge, StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { FormModal } from '@/components/common/FormModal';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, FormField, Input, NativeSelect, Textarea } from '@/components/ui/primitives';
import { calculateSprintMetrics } from '@/domain/calculations';
import { formatDate, formatMinutes } from '@/utils/format';
import { generateId } from '@/utils/id';
import type { Bug, Release, Sprint, Task, TaskStatus, TechnicalDocument, TestCase, TestRun } from '@/types/entities';

// ==================== TASK MANAGEMENT ====================

export function TasksPage() {
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const role = getRoleById(useUIStore((s) => s.activeRoleId));
  const [modalOpen, setModalOpen] = useState(false);
  const [projFilter, setProjFilter] = useState('all');

  const projMap = useMemo(() => new Map(projects.map((p) => [p.id, p.ref])), [projects]);
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e.fullName])), [employees]);

  const [form, setForm] = useState({
    title: '',
    projectId: '',
    type: 'Task' as Task['type'],
    priority: 'Medium' as Task['priority'],
    estimatedHours: '6',
    storyPoints: '3',
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    description: '',
  });

  const filtered = useMemo(() => (projFilter === 'all' ? tasks : tasks.filter((t) => t.projectId === projFilter)), [tasks, projFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return toast.error('Task title is required.');
    const ref = await nextRef('LEO-TSK');
    const now = new Date().toISOString();
    await db.tasks.add({
      id: generateId(),
      ref,
      projectId: form.projectId || projects[0]?.id || '',
      title: form.title.trim(),
      description: form.description || 'Scoped engineering task.',
      type: form.type,
      assigneeId: employees[1]?.id,
      reporterId: employees[0]?.id,
      priority: form.priority,
      estimatedMinutes: Math.round((Number(form.estimatedHours) || 0) * 60),
      storyPoints: Number(form.storyPoints) || undefined,
      dueDate: form.dueDate,
      labels: ['frontend'],
      dependencyIds: [],
      order: tasks.length + 1,
      status: 'To Do',
      createdAt: now,
      updatedAt: now,
    });
    await logActivity({ userName: role.userName, module: 'Tasks', action: 'Create', recordRef: ref, targetRoute: '/tasks', description: `Created task ${ref} — ${form.title}.` });
    toast.success(`Task ${ref} created.`);
    setModalOpen(false);
    setForm((f) => ({ ...f, title: '', description: '' }));
  };

  const columns: ColumnDef<Task, unknown>[] = [
    { accessorKey: 'ref', header: 'Task ID', cell: ({ row }) => <span className="font-mono text-xs font-medium">{row.original.ref}</span> },
    {
      accessorKey: 'title',
      header: 'Task',
      cell: ({ row }) => (
        <div>
          <div className="font-medium text-foreground">{row.original.title}</div>
          <div className="text-xs text-muted-foreground">{projMap.get(row.original.projectId) ?? '—'} • {row.original.type}</div>
        </div>
      ),
    },
    { id: 'assignee', header: 'Assignee', cell: ({ row }) => <span className="text-xs">{row.original.assigneeId ? empMap.get(row.original.assigneeId) : 'Unassigned'}</span> },
    { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <PriorityBadge priority={row.original.priority} /> },
    { accessorKey: 'estimatedMinutes', header: 'Estimate', cell: ({ row }) => <span className="text-xs tabular-nums">{formatMinutes(row.original.estimatedMinutes, 'decimal')}</span> },
    { accessorKey: 'storyPoints', header: 'Pts', cell: ({ row }) => <span className="text-xs font-mono tabular-nums">{row.original.storyPoints ?? '—'}</span> },
    { accessorKey: 'dueDate', header: 'Due', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.dueDate)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Task Management"
        description="Epics, user stories, engineering tasks, design tasks, and documentation items with dependency validation."
        actions={<Button onClick={() => setModalOpen(true)}><Plus className="h-4 w-4" /> Add Task</Button>}
      />
      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search task ID, title..."
        filterComponent={
          <NativeSelect value={projFilter} onChange={(e) => setProjFilter(e.target.value)} className="h-8 w-44 text-xs">
            <option value="all">All Projects</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.ref} — {p.name.slice(0, 22)}</option>)}
          </NativeSelect>
        }
      />
      <FormModal open={modalOpen} onOpenChange={setModalOpen} title="Add Task">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <FormField label="Task Title" required><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Project">
              <NativeSelect value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.ref} {p.name}</option>)}
              </NativeSelect>
            </FormField>
            <FormField label="Type">
              <NativeSelect value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as Task['type'] })}>
                {['User Story', 'Feature', 'Task', 'Technical Task', 'Design Task', 'Testing Task', 'Documentation Task'].map((t) => <option key={t} value={t}>{t}</option>)}
              </NativeSelect>
            </FormField>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <FormField label="Priority">
              <NativeSelect value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Task['priority'] })}>
                {['Low', 'Medium', 'High', 'Critical'].map((p) => <option key={p} value={p}>{p}</option>)}
              </NativeSelect>
            </FormField>
            <FormField label="Est. Hours"><Input type="number" min="0" value={form.estimatedHours} onChange={(e) => setForm({ ...form, estimatedHours: e.target.value })} /></FormField>
            <FormField label="Story Pts"><Input type="number" min="0" value={form.storyPoints} onChange={(e) => setForm({ ...form, storyPoints: e.target.value })} /></FormField>
          </div>
          <FormField label="Due Date"><Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></FormField>
          <FormField label="Description"><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Task</Button>
          </div>
        </form>
      </FormModal>
    </div>
  );
}

// ==================== KANBAN BOARD ====================

const KANBAN_COLS: { key: TaskStatus; label: string }[] = [
  { key: 'Backlog', label: 'Backlog' },
  { key: 'To Do', label: 'To Do' },
  { key: 'In Progress', label: 'In Progress' },
  { key: 'Code Review', label: 'Review' },
  { key: 'Testing', label: 'Testing' },
  { key: 'Done', label: 'Done' },
];

export function KanbanPage() {
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const [projFilter, setProjFilter] = useState('all');
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e.fullName])), [employees]);
  const WIP_LIMIT = 8;

  const filtered = useMemo(() => (projFilter === 'all' ? tasks : tasks.filter((t) => t.projectId === projFilter)), [tasks, projFilter]);

  const moveStatus = async (taskId: string, status: TaskStatus) => {
    await db.tasks.update(taskId, {
      status,
      completedAt: status === 'Done' ? new Date().toISOString().slice(0, 10) : undefined,
      updatedAt: new Date().toISOString(),
    });
    toast.success(`Task moved to ${status}`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Kanban Board"
        description="Accessible workflow board with WIP limit warnings and direct status transitions across delivery stages."
        actions={
          <NativeSelect value={projFilter} onChange={(e) => setProjFilter(e.target.value)} className="h-8 w-56 text-xs">
            <option value="all">All Projects ({tasks.length} tasks)</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.ref} — {p.name}</option>)}
          </NativeSelect>
        }
      />

      <div className="flex gap-3 overflow-x-auto pb-4">
        {KANBAN_COLS.map((col) => {
          const items = filtered.filter((t) => t.status === col.key);
          const overWip = col.key === 'In Progress' && items.length > WIP_LIMIT;
          return (
            <div key={col.key} className="w-[270px] shrink-0 rounded-[10px] border border-border bg-surface-secondary/60 p-2.5">
              <div className="flex items-center justify-between mb-2.5 px-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-foreground">{col.label}</span>
                  {overWip && <AlertTriangle className="h-3.5 w-3.5 text-amber-600" aria-label="WIP Limit Exceeded" />}
                </div>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${overWip ? 'bg-amber-100 text-amber-800' : 'bg-secondary text-foreground'}`}>
                  {items.length}
                </span>
              </div>
              <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-0.5">
                {items.slice(0, 25).map((task) => (
                  <div key={task.id} className="rounded-md border border-border bg-card p-2.5 shadow-sm space-y-2">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-[10.5px] text-muted-foreground">{task.ref}</span>
                      <PriorityBadge priority={task.priority} />
                    </div>
                    <div className="text-[12.5px] font-medium leading-snug text-foreground">{task.title}</div>
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span className="truncate max-w-[140px]">{task.assigneeId ? empMap.get(task.assigneeId) : 'Unassigned'}</span>
                      <span className="font-mono tabular-nums">{task.storyPoints ? `${task.storyPoints}pt` : formatMinutes(task.estimatedMinutes, 'decimal')}</span>
                    </div>
                    <NativeSelect
                      value={task.status}
                      onChange={(e) => moveStatus(task.id, e.target.value as TaskStatus)}
                      className="h-7 text-[11px]"
                      aria-label={`Move ${task.ref}`}
                    >
                      {['Backlog', 'To Do', 'In Progress', 'Blocked', 'Code Review', 'Testing', 'Client Review', 'Done'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </NativeSelect>
                  </div>
                ))}
                {items.length === 0 && <div className="py-6 text-center text-[11px] text-muted-foreground">No tasks</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ==================== PRODUCT BACKLOG ====================

export function BacklogPage() {
  const tasks = useLiveQuery(() => db.tasks.filter((t) => !t.sprintId || t.status === 'Backlog').toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const projMap = useMemo(() => new Map(projects.map((p) => [p.id, p.ref])), [projects]);

  const columns: ColumnDef<Task, unknown>[] = [
    { accessorKey: 'ref', header: 'Item ID', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span> },
    { accessorKey: 'title', header: 'Backlog Item', cell: ({ row }) => <div><div className="font-medium">{row.original.title}</div><div className="text-xs text-muted-foreground">{projMap.get(row.original.projectId)} • {row.original.type}</div></div> },
    { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <PriorityBadge priority={row.original.priority} /> },
    { accessorKey: 'storyPoints', header: 'Story Points', cell: ({ row }) => <span className="font-mono text-xs tabular-nums">{row.original.storyPoints ?? '—'}</span> },
    { accessorKey: 'estimatedMinutes', header: 'Est. Hours', cell: ({ row }) => <span className="text-xs tabular-nums">{formatMinutes(row.original.estimatedMinutes, 'decimal')}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Product Backlog" description="Prioritized epics, user stories, and tasks awaiting sprint commitment. Story points remain distinct from hours." />
      <DataTable data={tasks} columns={columns} searchPlaceholder="Search backlog..." />
    </div>
  );
}

// ==================== SPRINT PLANNING ====================

export function SprintPlanningPage() {
  const sprints = useLiveQuery(() => db.sprints.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const projMap = useMemo(() => new Map(projects.map((p) => [p.id, p.name])), [projects]);

  const columns: ColumnDef<Sprint, unknown>[] = [
    { accessorKey: 'ref', header: 'Sprint #', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span> },
    { accessorKey: 'name', header: 'Sprint', cell: ({ row }) => <div><div className="font-medium">{row.original.name}</div><div className="text-xs text-muted-foreground">{projMap.get(row.original.projectId)}</div></div> },
    { id: 'dates', header: 'Window', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.startDate)} → {formatDate(row.original.endDate)}</span> },
    {
      id: 'metrics',
      header: 'Progress',
      cell: ({ row }) => {
        const m = calculateSprintMetrics(row.original, tasks);
        return <span className="text-xs tabular-nums">{m.completedCount}/{m.totalTasks} tasks ({m.completionPercent}%)</span>;
      },
    },
    { accessorKey: 'committedStoryPoints', header: 'Committed Pts', cell: ({ row }) => <span className="font-mono text-xs tabular-nums">{row.original.committedStoryPoints}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Sprint Planning" description="Sprint schedules, committed scope snapshots, and post-start scope change tracking." />
      <DataTable data={sprints} columns={columns} searchPlaceholder="Search sprints..." />
    </div>
  );
}

// ==================== SPRINT DASHBOARD ====================

export function SprintDashboardPage() {
  const sprints = useLiveQuery(() => db.sprints.toArray(), []) ?? [];
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const [selectedId, setSelectedId] = useState<string>('');

  const sprint = useMemo(() => sprints.find((s) => s.id === selectedId) ?? sprints.find((s) => s.status === 'Active') ?? sprints[0], [sprints, selectedId]);
  const metrics = useMemo(() => (sprint ? calculateSprintMetrics(sprint, tasks) : null), [sprint, tasks]);

  const velocityData = useMemo(() => {
    return sprints.slice(0, 8).map((s) => {
      const m = calculateSprintMetrics(s, tasks);
      return { name: s.ref.replace('LEO-SPR-', 'S'), Committed: m.committedPoints, Completed: m.completedPoints };
    });
  }, [sprints, tasks]);

  const distData = useMemo(() => {
    if (!sprint) return [];
    const st = tasks.filter((t) => t.sprintId === sprint.id);
    return ['To Do', 'In Progress', 'Code Review', 'Testing', 'Blocked', 'Done'].map((status) => ({
      status,
      count: st.filter((t) => t.status === status).length,
    }));
  }, [sprint, tasks]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sprint Dashboard"
        description="Committed vs. completed work, scope changes, and recorded sprint velocity."
        actions={
          <NativeSelect value={sprint?.id ?? ''} onChange={(e) => setSelectedId(e.target.value)} className="h-8 w-64 text-xs">
            {sprints.map((s) => <option key={s.id} value={s.id}>{s.ref} — {s.name}</option>)}
          </NativeSelect>
        }
      />

      {metrics && sprint && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <StatCard label="Committed Tasks" value={metrics.totalTasks} sublabel={`${metrics.completedCount} done`} icon={CheckCircle2} accent="indigo" />
            <StatCard label="Remaining Tasks" value={metrics.remainingCount} sublabel={`${metrics.blockedCount} blocked`} icon={AlertTriangle} accent={metrics.blockedCount > 0 ? 'rose' : 'blue'} />
            <StatCard label="Completed Story Points" value={`${metrics.completedPoints} / ${metrics.totalPoints}`} sublabel={`Committed: ${metrics.committedPoints} pts`} icon={CheckCircle2} accent="teal" />
            <StatCard label="Completion Rate" value={`${metrics.completionPercent}%`} sublabel={`Ends ${formatDate(sprint.endDate)}`} icon={CheckCircle2} accent="emerald" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader><CardTitle>Sprint Work Distribution</CardTitle><CardDescription>{sprint.goal}</CardDescription></CardHeader>
              <CardContent className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={distData}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
                    <XAxis dataKey="status" fontSize={11} />
                    <YAxis fontSize={11} allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {distData.map((d) => (
                        <Cell key={d.status} fill={d.status === 'Done' ? '#15803D' : d.status === 'Blocked' ? '#DC2626' : '#4F46C8'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Recorded Sprint Velocity</CardTitle><CardDescription>Committed vs. completed story points across sprints</CardDescription></CardHeader>
              <CardContent className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={velocityData}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
                    <XAxis dataKey="name" fontSize={11} />
                    <YAxis fontSize={11} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="Committed" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Completed" fill="#0D9488" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

// ==================== BUGS, TESTING, RELEASES, TECH DOCS ====================

export function BugsPage() {
  const bugs = useLiveQuery(() => db.bugs.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const projMap = useMemo(() => new Map(projects.map((p) => [p.id, p.ref])), [projects]);

  const columns: ColumnDef<Bug, unknown>[] = [
    { accessorKey: 'ref', header: 'Bug ID', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span> },
    { accessorKey: 'title', header: 'Defect', cell: ({ row }) => <div><div className="font-medium">{row.original.title}</div><div className="text-xs text-muted-foreground">{projMap.get(row.original.projectId)} • {row.original.buildReference}</div></div> },
    { accessorKey: 'severity', header: 'Severity', cell: ({ row }) => <PriorityBadge priority={row.original.severity} /> },
    { accessorKey: 'environmentLabel', header: 'Env', cell: ({ row }) => <span className="text-xs">{row.original.environmentLabel}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Bug Tracking" description="Fictional software defect log with severity tracking and QA verification states." />
      <DataTable data={bugs} columns={columns} searchPlaceholder="Search bugs..." />
    </div>
  );
}

export function TestCasesPage() {
  const cases = useLiveQuery(() => db.testCases.toArray(), []) ?? [];
  const columns: ColumnDef<TestCase, unknown>[] = [
    { accessorKey: 'ref', header: 'TC ID', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span> },
    { accessorKey: 'title', header: 'Scenario', cell: ({ row }) => <div><div className="font-medium">{row.original.title}</div><div className="text-xs text-muted-foreground">{row.original.module}</div></div> },
    { accessorKey: 'category', header: 'Category', cell: ({ row }) => <span className="text-xs">{row.original.category}</span> },
    { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <PriorityBadge priority={row.original.priority} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Test Cases" description="Structured demonstration QA test library linked to software modules." />
      <DataTable data={cases} columns={columns} searchPlaceholder="Search test cases..." />
    </div>
  );
}

export function TestExecutionPage() {
  const runs = useLiveQuery(() => db.testRuns.toArray(), []) ?? [];
  const columns: ColumnDef<TestRun, unknown>[] = [
    { accessorKey: 'ref', header: 'Run ID', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span> },
    { accessorKey: 'name', header: 'Test Run', cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
    { accessorKey: 'environmentLabel', header: 'Environment', cell: ({ row }) => <span className="text-xs">{row.original.environmentLabel}</span> },
    {
      id: 'passRate',
      header: 'Demo Pass Rate',
      cell: ({ row }) => {
        const passed = row.original.results.filter((r) => r.outcome === 'Passed — Demo Record').length;
        const total = row.original.results.length;
        return <span className="text-xs font-medium tabular-nums">{passed}/{total} ({total ? Math.round((passed / total) * 100) : 0}%)</span>;
      },
    },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Test Execution" description="Manually recorded fictional QA test run results — no external tests are triggered." />
      <DataTable data={runs} columns={columns} searchPlaceholder="Search test runs..." />
    </div>
  );
}

export function ReleasesPage() {
  const releases = useLiveQuery(() => db.releases.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const projMap = useMemo(() => new Map(projects.map((p) => [p.id, p.name])), [projects]);

  const columns: ColumnDef<Release, unknown>[] = [
    { accessorKey: 'ref', header: 'Release #', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span> },
    { accessorKey: 'title', header: 'Release', cell: ({ row }) => <div><div className="font-medium">{row.original.title}</div><div className="text-xs text-muted-foreground">{projMap.get(row.original.projectId)} • {row.original.version}</div></div> },
    { accessorKey: 'plannedDate', header: 'Planned Date', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.plannedDate)}</span> },
    {
      id: 'checks',
      header: 'Readiness',
      cell: ({ row }) => {
        const done = row.original.readinessChecks.filter((c) => c.done).length;
        return <span className="text-xs tabular-nums">{done}/{row.original.readinessChecks.length} checks</span>;
      },
    },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Release Management" description="Simulated release tracking records — does not deploy software or connect to repositories." />
      <DataTable data={releases} columns={columns} searchPlaceholder="Search releases..." />
    </div>
  );
}

export function TechnicalDocsPage() {
  const docs = useLiveQuery(() => db.technicalDocuments.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const projMap = useMemo(() => new Map(projects.map((p) => [p.id, p.ref])), [projects]);

  const columns: ColumnDef<TechnicalDocument, unknown>[] = [
    { accessorKey: 'title', header: 'Document Title', cell: ({ row }) => <span className="font-medium">{row.original.title}</span> },
    { id: 'project', header: 'Project', cell: ({ row }) => <span className="font-mono text-xs">{projMap.get(row.original.projectId)}</span> },
    { accessorKey: 'category', header: 'Category', cell: ({ row }) => <span className="text-xs">{row.original.category}</span> },
    { accessorKey: 'revision', header: 'Rev', cell: ({ row }) => <span className="font-mono text-xs">v{row.original.revision}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Technical Documentation" description="Local architecture summaries, design references, and handover notes (no real secrets or source code)." />
      <DataTable data={docs} columns={columns} searchPlaceholder="Search technical docs..." />
    </div>
  );
}
