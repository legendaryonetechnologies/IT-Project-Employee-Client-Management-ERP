import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  Coins,
  FileText,
  FolderKanban,
  Headphones,
  ListTodo,
  Plus,
  Receipt,
  RefreshCw,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import { db } from '@/database/db';
import { useUIStore } from '@/stores/uiStore';
import { PageHeader, StatCard } from '@/components/common/PageHeader';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, NativeSelect } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/common/StatusBadge';
import { deriveProjectHealth } from '@/domain/calculations';
import { formatCompactINR, formatDate, formatINR, formatPercent } from '@/utils/format';

const HEALTH_COLORS: Record<string, string> = {
  'On Track': '#15803D',
  'Attention Required': '#B45309',
  Blocked: '#DC2626',
  'On Hold': '#64748B',
  Completed: '#4F46C8',
};

export function DashboardPage() {
  const navigate = useNavigate();
  const activeBranchId = useUIStore((s) => s.activeBranchId);
  const [deptFilter, setDeptFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const data = useLiveQuery(async () => {
    const [
      clients, leads, proposals, projects, milestones, tasks, risks,
      sprints, employees, allocations, tickets, invoices, payments,
      maintenance, subscriptions, departments, activity, approvals,
    ] = await Promise.all([
      db.clients.toArray(),
      db.leads.toArray(),
      db.proposals.toArray(),
      db.projects.toArray(),
      db.milestones.toArray(),
      db.tasks.toArray(),
      db.risks.toArray(),
      db.sprints.toArray(),
      db.employees.toArray(),
      db.resourceAllocations.toArray(),
      db.supportTickets.toArray(),
      db.invoices.toArray(),
      db.customerPayments.toArray(),
      db.maintenanceContracts.toArray(),
      db.softwareSubscriptions.toArray(),
      db.departments.toArray(),
      db.activityLogs.orderBy('timestamp').reverse().limit(8).toArray(),
      db.clientApprovals.toArray(),
    ]);
    return {
      clients, leads, proposals, projects, milestones, tasks, risks,
      sprints, employees, allocations, tickets, invoices, payments,
      maintenance, subscriptions, departments, activity, approvals,
    };
  }, []);

  const computed = useMemo(() => {
    if (!data) return null;
    const todayISO = new Date().toISOString().slice(0, 10);

    const filteredProjects = data.projects.filter((p) => {
      if (activeBranchId !== 'all' && p.branchId !== activeBranchId) return false;
      if (deptFilter !== 'all' && p.departmentId !== deptFilter) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      return true;
    });

    const projectIds = new Set(filteredProjects.map((p) => p.id));

    const healthCounts: Record<string, number> = {
      'On Track': 0,
      'Attention Required': 0,
      Blocked: 0,
      'On Hold': 0,
      Completed: 0,
    };
    filteredProjects.forEach((p) => {
      const h = deriveProjectHealth(
        p,
        data.milestones.filter((m) => m.projectId === p.id),
        data.tasks.filter((t) => t.projectId === p.id),
        data.risks.filter((r) => r.projectId === p.id),
        todayISO
      );
      healthCounts[h] = (healthCounts[h] || 0) + 1;
    });

    const healthChart = Object.entries(healthCounts).map(([name, value]) => ({ name, value }));

    const activeClients = data.clients.filter((c) => c.status === 'Active').length;
    const newLeads = data.leads.filter((l) => l.status === 'New' || l.status === 'Contacted' || l.status === 'Qualified').length;
    const openProposals = data.proposals.filter((p) => ['Draft', 'Internal Review', 'Issued', 'Negotiation'].includes(p.status)).length;
    const activeProjects = filteredProjects.filter((p) => ['In Progress', 'Client Review', 'Planning', 'Blocked'].includes(p.status)).length;
    const attentionProjects = (healthCounts['Attention Required'] || 0) + (healthCounts['Blocked'] || 0);

    const activeSprintIds = new Set(
      data.sprints.filter((s) => s.status === 'Active' && projectIds.has(s.projectId)).map((s) => s.id)
    );
    const activeSprintTasks = data.tasks.filter((t) => t.sprintId && activeSprintIds.has(t.sprintId));
    const overdueTasks = data.tasks.filter(
      (t) => projectIds.has(t.projectId) && t.status !== 'Done' && t.status !== 'Cancelled' && t.dueDate && t.dueDate < todayISO
    ).length;

    const activeEmployees = data.employees.filter((e) =>
      activeBranchId === 'all' ? e.status === 'Active' : e.status === 'Active' && e.branchId === activeBranchId
    );
    const totalCapacityMins = activeEmployees.reduce((s, e) => s + e.standardWeeklyMinutes, 0);
    const allocatedMins = data.allocations
      .filter((a) => a.status === 'Active' && activeEmployees.some((e) => e.id === a.employeeId))
      .reduce((s, a) => s + a.plannedMinutesPerWeek, 0);
    const utilizationPct = totalCapacityMins > 0 ? Math.min(100, Math.round((allocatedMins / totalCapacityMins) * 100)) : 0;
    const availableHours = Math.max(0, Math.round((totalCapacityMins - allocatedMins) / 60));

    const openTickets = data.tickets.filter((t) => !['Resolved', 'Closed'].includes(t.status)).length;
    const validInvoices = data.invoices.filter((i) => i.status !== 'Voided' && i.status !== 'Draft');
    const invoicedTotal = validInvoices.reduce((s, i) => s + i.totalPaise, 0);
    const paidTotal = validInvoices.reduce((s, i) => s + i.paidPaise, 0);
    const outstandingTotal = Math.max(0, invoicedTotal - paidTotal);

    // Pipeline by stage
    const stageMap = new Map<string, number>();
    data.leads
      .filter((l) => l.status !== 'Lost' && l.status !== 'Won')
      .forEach((l) => {
        stageMap.set(l.pipelineStage, (stageMap.get(l.pipelineStage) || 0) + l.estimatedBudgetPaise / 100);
      });
    const pipelineChart = Array.from(stageMap.entries()).map(([stage, value]) => ({
      stage: stage.replace('Proposal Under Preparation', 'Prep').replace('Requirements Recorded', 'Reqs').replace('New Opportunity', 'New'),
      value: Math.round(value / 100000 * 10) / 10, // Lakhs
    }));

    // Revenue vs Collections by Project (top 6)
    const revChart = filteredProjects.slice(0, 6).map((p) => {
      const pInv = validInvoices.filter((i) => i.projectId === p.id);
      return {
        name: p.ref.replace('LEO-PRJ-', 'P'),
        Invoiced: Math.round(pInv.reduce((s, i) => s + i.totalPaise, 0) / 100),
        Collected: Math.round(pInv.reduce((s, i) => s + i.paidPaise, 0) / 100),
      };
    });

    // Team Capacity chart by department
    const capacityByDept = data.departments.slice(0, 6).map((d) => {
      const emps = data.employees.filter((e) => e.departmentId === d.id && e.status === 'Active');
      const capH = Math.round(emps.reduce((s, e) => s + e.standardWeeklyMinutes, 0) / 60);
      const allocH = Math.round(
        data.allocations
          .filter((a) => a.status === 'Active' && emps.some((e) => e.id === a.employeeId))
          .reduce((s, a) => s + a.plannedMinutesPerWeek, 0) / 60
      );
      return {
        dept: d.code,
        Capacity: capH,
        Allocated: allocH,
      };
    });

    // Support Queue by Priority
    const ticketPriorities = ['Critical', 'High', 'Medium', 'Low'].map((p) => ({
      priority: p,
      count: data.tickets.filter((t) => t.priority === p && !['Resolved', 'Closed'].includes(t.status)).length,
    }));

    // Upcoming milestones & approvals
    const upcomingMilestones = data.milestones
      .filter((m) => projectIds.has(m.projectId) && m.status !== 'Completed' && m.status !== 'Cancelled')
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 5);

    const upcomingRenewals = [
      ...data.maintenance.filter((m) => m.status === 'Expiring Soon' || m.status === 'Active').slice(0, 3).map((m) => ({
        id: m.id,
        title: `${m.ref} — ${m.contractType}`,
        date: m.expiryDate,
        type: 'Maintenance',
        status: m.status,
      })),
      ...data.subscriptions.filter((s) => s.status === 'Expiring Soon').slice(0, 3).map((s) => ({
        id: s.id,
        title: `${s.name} (${s.seats} seats)`,
        date: s.renewalDate,
        type: 'Subscription',
        status: s.status,
      })),
    ].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);

    const sprintSummary = {
      total: activeSprintTasks.length,
      done: activeSprintTasks.filter((t) => t.status === 'Done').length,
      blocked: activeSprintTasks.filter((t) => t.status === 'Blocked').length,
      inProgress: activeSprintTasks.filter((t) => ['In Progress', 'Code Review', 'Testing'].includes(t.status)).length,
    };

    const categories = Array.from(new Set(data.projects.map((p) => p.category)));

    return {
      activeClients, newLeads, openProposals, activeProjects, attentionProjects,
      activeSprintTasksCount: activeSprintTasks.length, overdueTasks, utilizationPct,
      availableHours, openTickets, invoicedTotal, paidTotal, outstandingTotal,
      healthChart, pipelineChart, revChart, capacityByDept, ticketPriorities,
      upcomingMilestones, upcomingRenewals, sprintSummary, categories,
      pendingApprovals: data.approvals.filter((a) => a.status === 'Awaiting Review').length,
    };
  }, [data, activeBranchId, deptFilter, categoryFilter]);

  if (!data || !computed) {
    return (
      <div className="flex items-center justify-center py-24 text-sm text-muted-foreground">
        Loading Technology Operations Overview...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Technology Operations Overview"
        description="Real-time operational snapshot across clients, software delivery, agile sprints, workforce capacity, support SLAs, and finances."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <NativeSelect
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="h-8 w-40 text-xs"
              aria-label="Filter by department"
            >
              <option value="all">All Departments</option>
              {data.departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </NativeSelect>
            <NativeSelect
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-8 w-44 text-xs"
              aria-label="Filter by project category"
            >
              <option value="all">All Project Categories</option>
              {computed.categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </NativeSelect>
            <Button size="sm" onClick={() => navigate('/projects')}>
              <Plus className="h-3.5 w-3.5" />
              New Project
            </Button>
          </div>
        }
      />

      {/* Quick Actions Strip */}
      <div className="flex flex-wrap gap-2">
        {[
          { label: 'Add Lead', to: '/leads', icon: Target },
          { label: 'Register Client', to: '/clients', icon: Building2 },
          { label: 'Create Proposal', to: '/proposals', icon: FileText },
          { label: 'Add Task', to: '/tasks', icon: ListTodo },
          { label: 'Kanban Board', to: '/kanban', icon: Briefcase },
          { label: 'Assign Resource', to: '/resources', icon: Users },
          { label: 'Log Timesheet', to: '/timesheets', icon: Clock },
          { label: 'Support Ticket', to: '/support-tickets', icon: Headphones },
          { label: 'Generate Invoice', to: '/invoices', icon: Receipt },
        ].map((qa) => (
          <button
            key={qa.label}
            type="button"
            onClick={() => navigate(qa.to)}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground shadow-sm hover:border-primary/50 hover:bg-accent/60 transition-colors"
          >
            <qa.icon className="h-3.5 w-3.5 text-primary" />
            {qa.label}
          </button>
        ))}
      </div>

      {/* KPI Groups: Commercial, Delivery, Workforce, Finance */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <StatCard label="Active Clients" value={computed.activeClients} sublabel="Managed accounts" icon={Building2} accent="indigo" onClick={() => navigate('/clients')} />
        <StatCard label="Active Sales Leads" value={computed.newLeads} sublabel={`${computed.openProposals} open proposals`} icon={Target} accent="violet" onClick={() => navigate('/leads')} />
        <StatCard label="Active Projects" value={computed.activeProjects} sublabel={`${computed.attentionProjects} need attention / blocked`} icon={FolderKanban} accent="blue" onClick={() => navigate('/projects')} />
        <StatCard label="Pending Client Approvals" value={computed.pendingApprovals} sublabel="Awaiting review" icon={CheckCircle2} accent="amber" onClick={() => navigate('/client-approvals')} />

        <StatCard label="Current Sprint Tasks" value={computed.activeSprintTasksCount} sublabel={`${computed.sprintSummary.done} completed • ${computed.sprintSummary.blocked} blocked`} icon={ListTodo} accent="teal" onClick={() => navigate('/sprint-dashboard')} />
        <StatCard label="Overdue Tasks" value={computed.overdueTasks} sublabel="Past planned due date" icon={AlertTriangle} accent="rose" onClick={() => navigate('/tasks')} />
        <StatCard label="Team Utilization" value={formatPercent(computed.utilizationPct)} sublabel={`${computed.availableHours}h weekly capacity open`} icon={Users} accent="indigo" onClick={() => navigate('/workload')} />
        <StatCard label="Open Support Tickets" value={computed.openTickets} sublabel="Across active SLA plans" icon={Headphones} accent="amber" onClick={() => navigate('/support-tickets')} />

        <StatCard label="Invoiced Revenue (Demo)" value={formatCompactINR(computed.invoicedTotal)} sublabel={`Full: ${formatINR(computed.invoicedTotal)}`} icon={Receipt} accent="emerald" onClick={() => navigate('/invoices')} />
        <StatCard label="Recorded Collections" value={formatCompactINR(computed.paidTotal)} sublabel="Allocated payments" icon={TrendingUp} accent="teal" onClick={() => navigate('/payments')} />
        <StatCard label="Outstanding Receivables" value={formatCompactINR(computed.outstandingTotal)} sublabel="Pending client settlement" icon={Coins} accent="rose" onClick={() => navigate('/collections')} />
        <StatCard label="Renewals Approaching" value={computed.upcomingRenewals.length} sublabel="Contracts & subscriptions" icon={RefreshCw} accent="violet" onClick={() => navigate('/renewals')} />
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Project Portfolio Health */}
        <Card>
          <CardHeader>
            <CardTitle>Project Portfolio Health</CardTitle>
            <CardDescription>Derived from milestone deadlines, blockers, and open risks</CardDescription>
          </CardHeader>
          <CardContent className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={computed.healthChart.filter((d) => d.value > 0)}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {computed.healthChart.filter((d) => d.value > 0).map((entry) => (
                    <Cell key={entry.name} fill={HEALTH_COLORS[entry.name] ?? '#64748B'} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Revenue vs Collections */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Invoiced Revenue vs. Recorded Collections</CardTitle>
            <CardDescription>Separated financial tracking per active demonstration project (INR)</CardDescription>
          </CardHeader>
          <CardContent className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={computed.revChart}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
                <XAxis dataKey="name" fontSize={11} />
                <YAxis fontSize={11} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(val: number) => `₹${val.toLocaleString('en-IN')}`} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Invoiced" fill="#4F46C8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Collected" fill="#0D9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Secondary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Sales Pipeline by Stage</CardTitle>
            <CardDescription>Estimated opportunity value (₹ Lakhs, excludes won/lost)</CardDescription>
          </CardHeader>
          <CardContent className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={computed.pipelineChart} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
                <XAxis type="number" fontSize={11} tickFormatter={(v) => `${v}L`} />
                <YAxis dataKey="stage" type="category" fontSize={11} width={65} />
                <Tooltip formatter={(val: number) => `₹${val} Lakhs`} />
                <Bar dataKey="value" fill="#805AD5" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Resource Capacity vs. Allocated</CardTitle>
            <CardDescription>Weekly planned hours by department</CardDescription>
          </CardHeader>
          <CardContent className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={computed.capacityByDept}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
                <XAxis dataKey="dept" fontSize={11} />
                <YAxis fontSize={11} />
                <Tooltip formatter={(val: number) => `${val} hrs`} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Capacity" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Allocated" fill="#4F46C8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Open Support Queue</CardTitle>
            <CardDescription>Active client tickets grouped by priority</CardDescription>
          </CardHeader>
          <CardContent className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={computed.ticketPriorities}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
                <XAxis dataKey="priority" fontSize={11} />
                <YAxis fontSize={11} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {computed.ticketPriorities.map((tp) => (
                    <Cell
                      key={tp.priority}
                      fill={
                        tp.priority === 'Critical'
                          ? '#DC2626'
                          : tp.priority === 'High'
                          ? '#B45309'
                          : tp.priority === 'Medium'
                          ? '#2563EB'
                          : '#64748B'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Operational Lists Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Upcoming Milestones</CardTitle>
              <CardDescription>Next scheduled delivery deadlines</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/milestones')}>View all</Button>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {computed.upcomingMilestones.map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-2 rounded-md border border-border/70 px-3 py-2">
                <div className="min-w-0">
                  <div className="text-[12.5px] font-medium truncate">{m.name}</div>
                  <div className="text-[11px] text-muted-foreground font-mono">Due {formatDate(m.dueDate)} • {m.weightPercent}% weight</div>
                </div>
                <StatusBadge status={m.status} showIcon={false} />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Upcoming Renewals</CardTitle>
              <CardDescription>Maintenance & software subscriptions</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/renewals')}>View all</Button>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {computed.upcomingRenewals.map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-2 rounded-md border border-border/70 px-3 py-2">
                <div className="min-w-0">
                  <div className="text-[12.5px] font-medium truncate">{r.title}</div>
                  <div className="text-[11px] text-muted-foreground">{r.type} • {formatDate(r.date)}</div>
                </div>
                <StatusBadge status={r.status} showIcon={false} />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Actual linked ERP events</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/activity')}>View all</Button>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {data.activity.map((act) => (
              <div key={act.id} className="flex items-start gap-2.5 text-xs">
                <Activity className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-foreground leading-snug">{act.description}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {act.userName} • {act.module} • {formatDate(act.timestamp)}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
