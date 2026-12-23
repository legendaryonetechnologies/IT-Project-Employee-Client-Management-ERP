import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { ArrowLeft, CheckCircle2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db, logActivity, nextRef } from '@/database/db';
import { useUIStore } from '@/stores/uiStore';
import { getRoleById } from '@/config/roles';
import { PageHeader, StatCard } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { FormModal } from '@/components/common/FormModal';
import { Button, Card, CardContent, CardHeader, CardTitle, FormField, Input, NativeSelect, Textarea } from '@/components/ui/primitives';
import { calculateEmployeeCapacity, calculateTimesheetLabourCostPaise } from '@/domain/calculations';
import { formatDate, formatINR, formatMinutes, getInitials } from '@/utils/format';
import { generateId } from '@/utils/id';
import type {
  AttendanceRecord,
  Candidate,
  Employee,
  EmployeeSkill,
  Holiday,
  LeaveRequest,
  OffboardingRecord,
  OnboardingRecord,
  PayrollRecord,
  PerformanceReview,
  ResourceAllocation,
  TimesheetEntry,
} from '@/types/entities';

// ==================== EMPLOYEES ====================

export function EmployeesPage() {
  const navigate = useNavigate();
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const departments = useLiveQuery(() => db.departments.toArray(), []) ?? [];
  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d.name])), [departments]);

  const columns: ColumnDef<Employee, unknown>[] = [
    { accessorKey: 'ref', header: 'Emp ID', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span> },
    {
      accessorKey: 'fullName',
      header: 'Employee',
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-full bg-accent text-accent-foreground flex items-center justify-center text-xs font-semibold shrink-0">
            {getInitials(row.original.fullName)}
          </div>
          <div>
            <div className="font-medium">{row.original.fullName}</div>
            <div className="text-xs text-muted-foreground">{row.original.designation}</div>
          </div>
        </div>
      ),
    },
    { id: 'dept', header: 'Department', cell: ({ row }) => <span className="text-xs">{deptMap.get(row.original.departmentId) ?? '—'}</span> },
    { accessorKey: 'employmentType', header: 'Type', cell: ({ row }) => <span className="text-xs">{row.original.employmentType}</span> },
    { accessorKey: 'experienceYears', header: 'Exp', cell: ({ row }) => <span className="text-xs tabular-nums">{row.original.experienceYears} yrs</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Employee Directory" description="Fictional IT workforce registry — zero real identity documents or banking details stored." />
      <DataTable
        data={employees}
        columns={columns}
        searchPlaceholder="Search employees, roles, IDs..."
        onRowClick={(r) => navigate(`/employees/${r.id}`)}
        exportTitle="Employee Directory"
        exportFilename="leo-employees"
        exportColumns={[
          { header: 'Emp ID', accessor: (r) => r.ref },
          { header: 'Name', accessor: (r) => r.fullName },
          { header: 'Designation', accessor: (r) => r.designation },
          { header: 'Department', accessor: (r) => deptMap.get(r.departmentId) ?? '' },
          { header: 'Type', accessor: (r) => r.employmentType },
          { header: 'Status', accessor: (r) => r.status },
        ]}
      />
    </div>
  );
}

export function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const data = useLiveQuery(async () => {
    if (!id) return null;
    const emp = await db.employees.get(id);
    if (!emp) return null;
    const [dept, allocations, timesheets, leaves, assets] = await Promise.all([
      db.departments.get(emp.departmentId),
      db.resourceAllocations.where('employeeId').equals(id).toArray(),
      db.timesheets.where('employeeId').equals(id).toArray(),
      db.leaveRequests.where('employeeId').equals(id).toArray(),
      db.assets.where('assignedEmployeeId').equals(id).toArray(),
    ]);
    return { emp, dept, allocations, timesheets, leaves, assets };
  }, [id]);

  if (!data) return <div className="py-16 text-center text-sm text-muted-foreground">Loading employee profile...</div>;
  const { emp, dept, allocations, timesheets, leaves, assets } = data;
  const cap = calculateEmployeeCapacity(emp, allocations, leaves);

  return (
    <div className="space-y-5">
      <Link to="/employees" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> Employee Directory
      </Link>
      <PageHeader title={emp.fullName} badge={<StatusBadge status={emp.status} />} description={`${emp.ref} • ${emp.designation} • ${dept?.name ?? '—'}`} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard label="Allocated Capacity" value={`${cap.allocatedPercent}%`} sublabel={`${Math.round(cap.allocatedMinutes / 60)}h / ${Math.round(cap.capacityMinutes / 60)}h wk`} icon={CheckCircle2} accent={cap.overAllocated ? 'rose' : 'indigo'} />
        <StatCard label="Logged Timesheets" value={timesheets.length} sublabel={`${formatMinutes(timesheets.reduce((s, t) => s + t.durationMinutes, 0), 'decimal')} total`} icon={CheckCircle2} accent="teal" />
        <StatCard label="Assigned Assets" value={assets.length} sublabel="Company IT inventory" icon={CheckCircle2} accent="blue" />
        <StatCard label="Demo Monthly Salary" value={formatINR(emp.demoMonthlySalaryPaise)} sublabel="Fictional profile" icon={CheckCircle2} accent="violet" />
      </div>
      <Card>
        <CardHeader><CardTitle>Profile Summary</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div><span className="text-xs text-muted-foreground block">Work Email</span>{emp.workEmail}</div>
          <div><span className="text-xs text-muted-foreground block">Phone Placeholder</span>{emp.phonePlaceholder}</div>
          <div><span className="text-xs text-muted-foreground block">Joining Date</span>{formatDate(emp.joiningDate)}</div>
          <div><span className="text-xs text-muted-foreground block">Employment Type</span>{emp.employmentType}</div>
          <div><span className="text-xs text-muted-foreground block">Internal Cost Rate</span>{formatINR(emp.internalCostRatePaisePerHour)} / hr</div>
          <div><span className="text-xs text-muted-foreground block">Billing Rate</span>{formatINR(emp.billingRatePaisePerHour)} / hr</div>
          <div className="sm:col-span-3"><span className="text-xs text-muted-foreground block">Recorded Skills</span>{emp.skills.join(', ')}</div>
        </CardContent>
      </Card>
    </div>
  );
}

// ==================== DEPARTMENTS & TEAMS ====================

export function DepartmentsPage() {
  const departments = useLiveQuery(() => db.departments.toArray(), []) ?? [];
  const teams = useLiveQuery(() => db.teams.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];

  return (
    <div className="space-y-5">
      <PageHeader title="Departments & Teams" description="Organizational units and cross-project delivery squads." />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {departments.map((d) => {
          const count = employees.filter((e) => e.departmentId === d.id).length;
          const deptTeams = teams.filter((t) => t.departmentId === d.id).length;
          return (
            <Card key={d.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-muted-foreground">{d.code}</span>
                  <StatusBadge status={d.status} showIcon={false} />
                </div>
                <CardTitle className="mt-1">{d.name}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground space-y-1.5">
                <p>{d.description}</p>
                <div className="pt-2 border-t border-border flex justify-between text-foreground font-medium">
                  <span>{count} Employees</span>
                  <span>{deptTeams} Teams</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ==================== RESOURCE ALLOCATION & WORKLOAD ====================

export function ResourceAllocationPage() {
  const allocations = useLiveQuery(() => db.resourceAllocations.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e.fullName])), [employees]);
  const projMap = useMemo(() => new Map(projects.map((p) => [p.id, `${p.ref} ${p.name}`])), [projects]);

  const columns: ColumnDef<ResourceAllocation, unknown>[] = [
    { id: 'emp', header: 'Employee', cell: ({ row }) => <span className="font-medium">{empMap.get(row.original.employeeId) ?? '—'}</span> },
    { id: 'proj', header: 'Project', cell: ({ row }) => <span className="text-xs">{projMap.get(row.original.projectId) ?? '—'}</span> },
    { accessorKey: 'projectRole', header: 'Role', cell: ({ row }) => <span className="text-xs text-muted-foreground">{row.original.projectRole}</span> },
    { accessorKey: 'allocationPercent', header: 'Allocation %', cell: ({ row }) => <span className="font-semibold tabular-nums">{row.original.allocationPercent}%</span> },
    { accessorKey: 'plannedMinutesPerWeek', header: 'Hrs / Wk', cell: ({ row }) => <span className="tabular-nums text-xs">{formatMinutes(row.original.plannedMinutesPerWeek, 'decimal')}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Resource Allocation" description="Project assignments with transparent availability checks and cost rate snapshots." />
      <DataTable data={allocations} columns={columns} searchPlaceholder="Search allocations..." />
    </div>
  );
}

export function WorkloadPlannerPage() {
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const allocations = useLiveQuery(() => db.resourceAllocations.toArray(), []) ?? [];
  const leaves = useLiveQuery(() => db.leaveRequests.toArray(), []) ?? [];

  const rows = useMemo(() => {
    return employees.slice(0, 24).map((emp) => ({
      emp,
      cap: calculateEmployeeCapacity(emp, allocations, leaves),
    }));
  }, [employees, allocations, leaves]);

  return (
    <div className="space-y-5">
      <PageHeader title="Workload Planner" description="Workforce capacity matrix highlighting available, fully allocated, over-allocated, and on-leave team members." />
      <Card>
        <CardContent className="p-4 space-y-2.5 overflow-x-auto">
          {rows.map(({ emp, cap }) => {
            const pct = Math.min(140, cap.allocatedPercent);
            const barColor = cap.onLeave
              ? 'bg-slate-400'
              : cap.overAllocated
              ? 'bg-red-600'
              : cap.allocatedPercent >= 80
              ? 'bg-amber-500'
              : cap.allocatedPercent > 0
              ? 'bg-primary'
              : 'bg-emerald-500';
            const stateLabel = cap.onLeave
              ? 'On Leave'
              : cap.overAllocated
              ? 'Over-Allocated'
              : cap.allocatedPercent >= 100
              ? 'Fully Allocated'
              : cap.allocatedPercent > 0
              ? 'Partially Allocated'
              : 'Available';
            return (
              <div key={emp.id} className="grid grid-cols-1 sm:grid-cols-12 items-center gap-3 min-w-[560px] border-b border-border/60 pb-2.5 last:border-b-0">
                <div className="sm:col-span-4">
                  <div className="text-sm font-medium">{emp.fullName}</div>
                  <div className="text-xs text-muted-foreground">{emp.designation}</div>
                </div>
                <div className="sm:col-span-5">
                  <div className="h-5 w-full rounded bg-secondary overflow-hidden relative">
                    <div className={`h-full ${barColor} transition-all`} style={{ width: `${Math.min(100, pct)}%` }} />
                    <span className="absolute right-2 top-0.5 text-[10.5px] font-semibold tabular-nums text-foreground">
                      {cap.allocatedPercent}% ({Math.round(cap.allocatedMinutes / 60)}h / {Math.round(cap.capacityMinutes / 60)}h)
                    </span>
                  </div>
                </div>
                <div className="sm:col-span-3 flex justify-end">
                  <StatusBadge status={stateLabel === 'Over-Allocated' ? 'Blocked' : stateLabel === 'Available' ? 'Available' : stateLabel === 'On Leave' ? 'On Leave' : 'In Progress'} showIcon={false} />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}

// ==================== SKILLS, ATTENDANCE, LEAVE, TIMESHEETS ====================

export function SkillsPage() {
  const skills = useLiveQuery(() => db.employeeSkills.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e.fullName])), [employees]);
  const columns: ColumnDef<EmployeeSkill, unknown>[] = [
    { id: 'emp', header: 'Employee', cell: ({ row }) => <span className="font-medium">{empMap.get(row.original.employeeId) ?? '—'}</span> },
    { accessorKey: 'skillName', header: 'Skill', cell: ({ row }) => <span className="font-medium text-primary">{row.original.skillName}</span> },
    { accessorKey: 'category', header: 'Category', cell: ({ row }) => <span className="text-xs">{row.original.category}</span> },
    { accessorKey: 'level', header: 'Level (Demo)', cell: ({ row }) => <StatusBadge status={row.original.level === 'Specialist' ? 'Approved' : 'In Progress'} showIcon={false} /> },
    { accessorKey: 'yearsExperience', header: 'Exp', cell: ({ row }) => <span className="text-xs tabular-nums">{row.original.yearsExperience} yrs</span> },
    { accessorKey: 'reviewStatus', header: 'Review', cell: ({ row }) => <StatusBadge status={row.original.reviewStatus} showIcon={false} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Skills & Competencies" description="Fictional self-reported and manager-reviewed technical capability directory." />
      <DataTable data={skills} columns={columns} searchPlaceholder="Search skills or employees..." />
    </div>
  );
}

export function AttendancePage() {
  const records = useLiveQuery(() => db.attendance.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e.fullName])), [employees]);
  const columns: ColumnDef<AttendanceRecord, unknown>[] = [
    { accessorKey: 'date', header: 'Date', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.date)}</span> },
    { id: 'emp', header: 'Employee', cell: ({ row }) => <span className="font-medium">{empMap.get(row.original.employeeId) ?? '—'}</span> },
    { accessorKey: 'shiftName', header: 'Shift', cell: ({ row }) => <span className="text-xs text-muted-foreground">{row.original.shiftName}</span> },
    { id: 'time', header: 'Check In / Out', cell: ({ row }) => <span className="text-xs font-mono tabular-nums">{row.original.checkIn ?? '—'} – {row.original.checkOut ?? '—'}</span> },
    { accessorKey: 'workingMinutes', header: 'Hours', cell: ({ row }) => <span className="text-xs tabular-nums font-medium">{formatMinutes(row.original.workingMinutes, 'decimal')}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Attendance" description="Local workforce attendance register — no biometric devices, surveillance, or location tracking." />
      <DataTable data={records} columns={columns} searchPlaceholder="Search attendance..." />
    </div>
  );
}

export function LeavePage() {
  const requests = useLiveQuery(() => db.leaveRequests.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const types = useLiveQuery(() => db.leaveTypes.toArray(), []) ?? [];
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e.fullName])), [employees]);
  const typeMap = useMemo(() => new Map(types.map((t) => [t.id, t.name])), [types]);

  const decide = async (r: LeaveRequest, status: 'Approved' | 'Rejected') => {
    await db.leaveRequests.update(r.id, { status, updatedAt: new Date().toISOString() });
    toast.success(`Leave request ${r.ref} ${status.toLowerCase()}.`);
  };

  const columns: ColumnDef<LeaveRequest, unknown>[] = [
    { accessorKey: 'ref', header: 'Ref', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span> },
    { id: 'emp', header: 'Employee', cell: ({ row }) => <span className="font-medium">{empMap.get(row.original.employeeId) ?? '—'}</span> },
    { id: 'type', header: 'Leave Type', cell: ({ row }) => <span className="text-xs">{typeMap.get(row.original.leaveTypeId) ?? '—'}</span> },
    { id: 'dates', header: 'Period', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.startDate)} – {formatDate(row.original.endDate)}</span> },
    { accessorKey: 'requestedDays', header: 'Days', cell: ({ row }) => <span className="text-xs tabular-nums font-semibold">{row.original.requestedDays}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Review',
      cell: ({ row }) =>
        row.original.status === 'Submitted' ? (
          <div className="flex gap-1">
            <Button size="sm" variant="outline" onClick={() => decide(row.original, 'Approved')}>Approve</Button>
            <Button size="sm" variant="ghost" onClick={() => decide(row.original, 'Rejected')}>Reject</Button>
          </div>
        ) : null,
    },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Leave Management" description="Configurable leave requests and approvals. Approved leave reduces employee weekly capacity." />
      <DataTable data={requests} columns={columns} searchPlaceholder="Search leave requests..." />
    </div>
  );
}

export function TimesheetsPage() {
  const entries = useLiveQuery(() => db.timesheets.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const role = getRoleById(useUIStore((s) => s.activeRoleId));
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e.fullName])), [employees]);
  const projMap = useMemo(() => new Map(projects.map((p) => [p.id, p.ref])), [projects]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ employeeId: '', projectId: '', hours: '4', billable: 'true', description: '', workDate: new Date().toISOString().slice(0, 10) });

  const approve = async (entry: TimesheetEntry) => {
    await db.timesheets.update(entry.id, { status: 'Approved', updatedAt: new Date().toISOString() });
    toast.success(`Timesheet ${entry.ref} approved for costing/billing.`);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find((x) => x.id === form.employeeId) ?? employees[0];
    if (!emp) return;
    const ref = await nextRef('LEO-TM');
    const now = new Date().toISOString();
    await db.timesheets.add({
      id: generateId(),
      ref,
      employeeId: emp.id,
      projectId: form.projectId || projects[0]?.id || '',
      workDate: form.workDate,
      durationMinutes: Math.max(15, Math.round((Number(form.hours) || 1) * 60)),
      billable: form.billable === 'true',
      description: form.description || 'Project delivery work',
      billingRateSnapshotPaise: emp.billingRatePaisePerHour,
      costRateSnapshotPaise: emp.internalCostRatePaisePerHour,
      status: 'Submitted',
      createdAt: now,
      updatedAt: now,
    });
    await logActivity({ userName: role.userName, module: 'Timesheets', action: 'Create', recordRef: ref, description: `Logged ${form.hours}h timesheet ${ref}.` });
    toast.success(`Timesheet ${ref} submitted.`);
    setModalOpen(false);
  };

  const columns: ColumnDef<TimesheetEntry, unknown>[] = [
    { accessorKey: 'ref', header: 'Ref', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span> },
    { accessorKey: 'workDate', header: 'Date', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.workDate)}</span> },
    { id: 'emp', header: 'Employee', cell: ({ row }) => <span className="font-medium">{empMap.get(row.original.employeeId) ?? '—'}</span> },
    { id: 'proj', header: 'Project', cell: ({ row }) => <span className="font-mono text-xs">{projMap.get(row.original.projectId) ?? '—'}</span> },
    { accessorKey: 'durationMinutes', header: 'Duration', cell: ({ row }) => <span className="font-medium tabular-nums">{formatMinutes(row.original.durationMinutes)}</span> },
    { accessorKey: 'billable', header: 'Billable', cell: ({ row }) => <span className="text-xs">{row.original.billable ? 'Yes' : 'Non-billable'}</span> },
    { id: 'cost', header: 'Labour Cost', cell: ({ row }) => <span className="text-xs tabular-nums">{formatINR(calculateTimesheetLabourCostPaise(row.original))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Action',
      cell: ({ row }) =>
        row.original.status === 'Submitted' ? (
          <Button size="sm" variant="outline" onClick={() => approve(row.original)}>Approve</Button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Timesheets"
        description="Log working hours, approve billable entries, and prevent duplicate time-and-material billing."
        actions={<Button onClick={() => setModalOpen(true)}><Plus className="h-4 w-4" /> Log Time</Button>}
      />
      <DataTable data={entries} columns={columns} searchPlaceholder="Search timesheets..." />
      <FormModal open={modalOpen} onOpenChange={setModalOpen} title="Log Timesheet Entry">
        <form onSubmit={handleAdd} className="space-y-3.5">
          <FormField label="Employee"><NativeSelect value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })}>{employees.map((e) => <option key={e.id} value={e.id}>{e.fullName}</option>)}</NativeSelect></FormField>
          <FormField label="Project"><NativeSelect value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}>{projects.map((p) => <option key={p.id} value={p.id}>{p.ref} {p.name}</option>)}</NativeSelect></FormField>
          <div className="grid grid-cols-3 gap-3">
            <FormField label="Work Date"><Input type="date" value={form.workDate} onChange={(e) => setForm({ ...form, workDate: e.target.value })} /></FormField>
            <FormField label="Hours"><Input type="number" step="0.5" min="0.5" value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} /></FormField>
            <FormField label="Billable"><NativeSelect value={form.billable} onChange={(e) => setForm({ ...form, billable: e.target.value })}><option value="true">Billable</option><option value="false">Non-billable</option></NativeSelect></FormField>
          </div>
          <FormField label="Description"><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></FormField>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button><Button type="submit">Submit Entry</Button></div>
        </form>
      </FormModal>
    </div>
  );
}

// ==================== HOLIDAYS, PERFORMANCE, PAYROLL, RECRUITMENT, ON/OFFBOARDING ====================

export function HolidaysPage() {
  const holidays = useLiveQuery(() => db.holidays.toArray(), []) ?? [];
  const columns: ColumnDef<Holiday, unknown>[] = [
    { accessorKey: 'name', header: 'Holiday', cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
    { accessorKey: 'date', header: 'Date', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.date)}</span> },
    { accessorKey: 'category', header: 'Category', cell: ({ row }) => <span className="text-xs">{row.original.category}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Holidays & Working Calendars" description="Configured holidays applied across attendance, leave, and resource capacity planning." />
      <DataTable data={holidays} columns={columns} searchPlaceholder="Search holidays..." />
    </div>
  );
}

export function PerformancePage() {
  const reviews = useLiveQuery(() => db.performanceReviews.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e.fullName])), [employees]);
  const columns: ColumnDef<PerformanceReview, unknown>[] = [
    { id: 'emp', header: 'Employee', cell: ({ row }) => <span className="font-medium">{empMap.get(row.original.employeeId) ?? '—'}</span> },
    { accessorKey: 'reviewPeriod', header: 'Period', cell: ({ row }) => <span className="text-xs font-mono">{row.original.reviewPeriod}</span> },
    { accessorKey: 'developmentGoals', header: 'Development Goals', cell: ({ row }) => <span className="text-xs text-muted-foreground line-clamp-1">{row.original.developmentGoals}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Performance Reviews" description="Human-reviewed qualitative development reviews — zero automated employee rankings." />
      <DataTable data={reviews} columns={columns} searchPlaceholder="Search reviews..." />
    </div>
  );
}

export function PayrollPage() {
  const records = useLiveQuery(() => db.payrollRecords.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e.fullName])), [employees]);
  const columns: ColumnDef<PayrollRecord, unknown>[] = [
    { accessorKey: 'ref', header: 'Ref', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span> },
    { id: 'emp', header: 'Employee', cell: ({ row }) => <span className="font-medium">{empMap.get(row.original.employeeId) ?? '—'}</span> },
    { accessorKey: 'payPeriod', header: 'Period', cell: ({ row }) => <span className="font-mono text-xs">{row.original.payPeriod}</span> },
    { accessorKey: 'grossPaise', header: 'Gross (Demo)', cell: ({ row }) => <span className="tabular-nums text-xs">{formatINR(row.original.grossPaise)}</span> },
    { accessorKey: 'deductionsPaise', header: 'Deductions', cell: ({ row }) => <span className="tabular-nums text-xs text-muted-foreground">{formatINR(row.original.deductionsPaise)}</span> },
    { accessorKey: 'netPayablePaise', header: 'Net Payable (Demo)', cell: ({ row }) => <span className="tabular-nums font-semibold">{formatINR(row.original.netPayablePaise)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Payroll (Demonstration Only)" description="Fictional sample payroll register — no real money is moved and no statutory rates are asserted." />
      <DataTable data={records} columns={columns} searchPlaceholder="Search payroll records..." />
    </div>
  );
}

export function RecruitmentPage() {
  const openings = useLiveQuery(() => db.jobOpenings.toArray(), []) ?? [];
  const candidates = useLiveQuery(() => db.candidates.toArray(), []) ?? [];
  const jobMap = useMemo(() => new Map(openings.map((j) => [j.id, j.designation])), [openings]);
  const columns: ColumnDef<Candidate, unknown>[] = [
    { accessorKey: 'ref', header: 'Ref', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span> },
    { accessorKey: 'fullName', header: 'Candidate (Fictional)', cell: ({ row }) => <span className="font-medium">{row.original.fullName}</span> },
    { id: 'role', header: 'Applied Role', cell: ({ row }) => <span className="text-xs">{jobMap.get(row.original.jobOpeningId) ?? '—'}</span> },
    { accessorKey: 'experienceYears', header: 'Exp', cell: ({ row }) => <span className="text-xs tabular-nums">{row.original.experienceYears} yrs</span> },
    { accessorKey: 'interviewDate', header: 'Interview', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.interviewDate)}</span> },
    { accessorKey: 'status', header: 'Stage', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Recruitment" description="Human-reviewed fictional applicant tracking — no automated candidate ranking or rejection." />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {openings.map((o) => (
          <Card key={o.id}>
            <CardContent className="p-3.5">
              <div className="flex justify-between text-[11px] text-muted-foreground font-mono"><span>{o.ref}</span><span>{o.openings} open</span></div>
              <div className="font-semibold text-sm mt-1">{o.designation}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{formatINR(o.salaryRangeMinPaise)} – {formatINR(o.salaryRangeMaxPaise)}</div>
            </CardContent>
          </Card>
        ))}
      </div>
      <DataTable data={candidates} columns={columns} searchPlaceholder="Search candidates..." />
    </div>
  );
}

export function OnboardingPage() {
  const records = useLiveQuery(() => db.onboardingRecords.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e.fullName])), [employees]);

  const toggleItem = async (rec: OnboardingRecord, itemId: string) => {
    const items = rec.items.map((it) => (it.id === itemId ? { ...it, completed: !it.completed, completedAt: !it.completed ? new Date().toISOString().slice(0, 10) : undefined } : it));
    const allDone = items.every((i) => i.completed);
    await db.onboardingRecords.update(rec.id, { items, status: allDone ? 'Completed' : 'In Progress', updatedAt: new Date().toISOString() });
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Employee Onboarding" description="Administrative checklists for newly joined team members. Does not create external system accounts." />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {records.map((rec) => (
          <Card key={rec.id}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle>{empMap.get(rec.employeeId) ?? 'Employee'}</CardTitle>
              <StatusBadge status={rec.status} />
            </CardHeader>
            <CardContent className="space-y-2">
              {rec.items.map((it) => (
                <label key={it.id} className="flex items-center gap-2.5 text-xs cursor-pointer rounded border border-border/60 p-2 hover:bg-secondary/40">
                  <input type="checkbox" checked={it.completed} onChange={() => toggleItem(rec, it.id)} className="rounded border-border" />
                  <span className={it.completed ? 'line-through text-muted-foreground flex-1' : 'flex-1'}>{it.label}</span>
                  <span className="text-[10.5px] text-muted-foreground">{it.ownerRole}</span>
                </label>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function OffboardingPage() {
  const records = useLiveQuery(() => db.offboardingRecords.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e.fullName])), [employees]);

  const toggleItem = async (rec: OffboardingRecord, itemId: string) => {
    const items = rec.items.map((it) => (it.id === itemId ? { ...it, completed: !it.completed } : it));
    await db.offboardingRecords.update(rec.id, { items, status: items.every((i) => i.completed) ? 'Completed' : 'In Progress', updatedAt: new Date().toISOString() });
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Employee Offboarding" description="Controlled exit handover documentation and asset return tracking." />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {records.map((rec) => (
          <Card key={rec.id}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle>{empMap.get(rec.employeeId) ?? 'Employee'} (Exit {formatDate(rec.exitDate)})</CardTitle>
              <StatusBadge status={rec.status} />
            </CardHeader>
            <CardContent className="space-y-2">
              {rec.items.map((it) => (
                <label key={it.id} className="flex items-center gap-2.5 text-xs cursor-pointer rounded border border-border/60 p-2">
                  <input type="checkbox" checked={it.completed} onChange={() => toggleItem(rec, it.id)} />
                  <span className={it.completed ? 'line-through text-muted-foreground flex-1' : 'flex-1'}>{it.label}</span>
                  <span className="text-[10.5px] text-muted-foreground">{it.ownerRole}</span>
                </label>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
