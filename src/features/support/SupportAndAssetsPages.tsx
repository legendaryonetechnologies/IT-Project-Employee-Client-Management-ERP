import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { PriorityBadge, StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { FormModal } from '@/components/common/FormModal';
import { Button, FormField, Input, NativeSelect, Textarea } from '@/components/ui/primitives';
import { formatDate, formatINR, formatMinutes } from '@/utils/format';
import { generateId } from '@/utils/id';
import type {
  Asset,
  AssetAssignment,
  MaintenanceContract,
  RecurringService,
  SLAPlan,
  SoftwareSubscription,
  SupportTicket,
  SupportWorkOrder,
  Vendor,
} from '@/types/entities';

// ==================== SUPPORT ====================

export function SupportTicketsPage() {
  const tickets = useLiveQuery(() => db.supportTickets.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.companyName])), [clients]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ clientId: '', title: '', category: 'Software Issue', priority: 'Medium' as SupportTicket['priority'], description: '' });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return toast.error('Ticket subject is required.');
    const ref = await nextRef('LEO-SUP');
    const now = new Date();
    await db.supportTickets.add({
      id: generateId(),
      ref,
      clientId: form.clientId || clients[0]?.id || '',
      title: form.title.trim(),
      description: form.description || 'Client support request.',
      category: form.category,
      priority: form.priority,
      submittedAt: now.toISOString(),
      firstResponseDueAt: new Date(now.getTime() + 4 * 3600000).toISOString(),
      resolutionDueAt: new Date(now.getTime() + 24 * 3600000).toISOString(),
      status: 'Open',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    });
    toast.success(`Support ticket ${ref} created.`);
    setModalOpen(false);
    setForm((f) => ({ ...f, title: '', description: '' }));
  };

  const resolveTicket = async (t: SupportTicket) => {
    await db.supportTickets.update(t.id, { status: 'Resolved', resolvedAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    toast.success(`${t.ref} marked resolved.`);
  };

  const columns: ColumnDef<SupportTicket, unknown>[] = [
    { accessorKey: 'ref', header: 'Ticket #', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span> },
    { accessorKey: 'title', header: 'Subject', cell: ({ row }) => <div><div className="font-medium">{row.original.title}</div><div className="text-xs text-muted-foreground">{clientMap.get(row.original.clientId) ?? '—'} • {row.original.category}</div></div> },
    { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <PriorityBadge priority={row.original.priority} /> },
    { accessorKey: 'firstResponseDueAt', header: 'SLA Target', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.firstResponseDueAt)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Action',
      cell: ({ row }) => !['Resolved', 'Closed'].includes(row.original.status) ? (
        <Button size="sm" variant="outline" onClick={() => resolveTicket(row.original)}>Resolve</Button>
      ) : null,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Support Tickets" description="Client support queue with SLA targets, contract linkage, and resolution history." actions={<Button onClick={() => setModalOpen(true)}><Plus className="h-4 w-4" /> Create Ticket</Button>} />
      <DataTable data={tickets} columns={columns} searchPlaceholder="Search tickets..." />
      <FormModal open={modalOpen} onOpenChange={setModalOpen} title="Create Support Ticket">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <FormField label="Client"><NativeSelect value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}>{clients.map((c) => <option key={c.id} value={c.id}>{c.companyName}</option>)}</NativeSelect></FormField>
          <FormField label="Subject" required><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Category"><NativeSelect value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{['Software Issue', 'Website Issue', 'Application Issue', 'Account Assistance', 'Feature Request', 'Maintenance Request'].map((c) => <option key={c} value={c}>{c}</option>)}</NativeSelect></FormField>
            <FormField label="Priority"><NativeSelect value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as SupportTicket['priority'] })}>{['Low', 'Medium', 'High', 'Critical'].map((p) => <option key={p} value={p}>{p}</option>)}</NativeSelect></FormField>
          </div>
          <FormField label="Description"><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></FormField>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button><Button type="submit">Create Ticket</Button></div>
        </form>
      </FormModal>
    </div>
  );
}

export function SLAPage() {
  const plans = useLiveQuery(() => db.slaPlans.toArray(), []) ?? [];
  const columns: ColumnDef<SLAPlan, unknown>[] = [
    { accessorKey: 'name', header: 'SLA Plan', cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
    { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <PriorityBadge priority={row.original.priority} /> },
    { accessorKey: 'responseTargetMinutes', header: 'Response Target', cell: ({ row }) => <span className="text-xs tabular-nums">{formatMinutes(row.original.responseTargetMinutes)}</span> },
    { accessorKey: 'resolutionTargetMinutes', header: 'Resolution Target', cell: ({ row }) => <span className="text-xs tabular-nums">{formatMinutes(row.original.resolutionTargetMinutes)}</span> },
    { id: 'hours', header: 'Business Hours', cell: ({ row }) => <span className="text-xs font-mono">{row.original.businessHoursStart} – {row.original.businessHoursEnd}</span> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="SLA Management" description="Configurable fictional service-level target definitions aligned to business calendars." />
      <DataTable data={plans} columns={columns} searchPlaceholder="Search SLA plans..." />
    </div>
  );
}

export function SupportWorkOrdersPage() {
  const orders = useLiveQuery(() => db.supportWorkOrders.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.companyName])), [clients]);
  const columns: ColumnDef<SupportWorkOrder, unknown>[] = [
    { accessorKey: 'ref', header: 'WO #', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span> },
    { accessorKey: 'scope', header: 'Scope', cell: ({ row }) => <div><div className="font-medium">{row.original.scope}</div><div className="text-xs text-muted-foreground">{clientMap.get(row.original.clientId)}</div></div> },
    { accessorKey: 'scheduledDate', header: 'Scheduled', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.scheduledDate)}</span> },
    { accessorKey: 'recordedMinutes', header: 'Logged', cell: ({ row }) => <span className="text-xs tabular-nums">{formatMinutes(row.original.recordedMinutes)}</span> },
    { accessorKey: 'contractCovered', header: 'Covered', cell: ({ row }) => <span className="text-xs">{row.original.contractCovered ? 'AMC Covered' : 'Billable'}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Support Work Orders" description="Field and remote engineering work orders linked to client support tickets." />
      <DataTable data={orders} columns={columns} searchPlaceholder="Search work orders..." />
    </div>
  );
}

export function MaintenanceContractsPage() {
  const contracts = useLiveQuery(() => db.maintenanceContracts.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.companyName])), [clients]);
  const columns: ColumnDef<MaintenanceContract, unknown>[] = [
    { accessorKey: 'ref', header: 'AMC Ref', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span> },
    { id: 'client', header: 'Client / Type', cell: ({ row }) => <div><div className="font-medium">{clientMap.get(row.original.clientId)}</div><div className="text-xs text-muted-foreground">{row.original.contractType}</div></div> },
    { accessorKey: 'valuePaise', header: 'Value', cell: ({ row }) => <span className="font-semibold tabular-nums">{formatINR(row.original.valuePaise)}</span> },
    { id: 'usage', header: 'Allowance Used', cell: ({ row }) => <span className="text-xs tabular-nums">{formatMinutes(row.original.consumedMinutes, 'decimal')} / {formatMinutes(row.original.includedMinutes, 'decimal')}</span> },
    { accessorKey: 'expiryDate', header: 'Expiry', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.expiryDate)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Maintenance Contracts" description="AMC agreements with tracked included support hours and remaining entitlements." />
      <DataTable data={contracts} columns={columns} searchPlaceholder="Search maintenance contracts..." />
    </div>
  );
}

export function RecurringServicesPage() {
  const services = useLiveQuery(() => db.recurringServices.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.companyName])), [clients]);
  const columns: ColumnDef<RecurringService, unknown>[] = [
    { accessorKey: 'ref', header: 'Ref', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span> },
    { id: 'client', header: 'Client / Service', cell: ({ row }) => <div><div className="font-medium">{clientMap.get(row.original.clientId)}</div><div className="text-xs text-muted-foreground">{row.original.serviceType}</div></div> },
    { accessorKey: 'billingInterval', header: 'Interval', cell: ({ row }) => <span className="text-xs">{row.original.billingInterval}</span> },
    { accessorKey: 'amountPaise', header: 'Recurring Value', cell: ({ row }) => <span className="font-semibold tabular-nums">{formatINR(row.original.amountPaise)}</span> },
    { accessorKey: 'nextBillingDate', header: 'Next Billing', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.nextBillingDate)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Recurring Services" description="Retainers and recurring IT maintenance agreements with deterministic billing schedules." />
      <DataTable data={services} columns={columns} searchPlaceholder="Search recurring services..." />
    </div>
  );
}

export function RenewalsPage() {
  const amcs = useLiveQuery(() => db.maintenanceContracts.toArray(), []) ?? [];
  const subs = useLiveQuery(() => db.softwareSubscriptions.toArray(), []) ?? [];
  const rows = useMemo(() => [
    ...amcs.map((a) => ({ id: a.id, ref: a.ref, title: a.contractType, kind: 'Maintenance Contract', date: a.expiryDate, amountPaise: a.valuePaise, status: a.status })),
    ...subs.map((s) => ({ id: s.id, ref: s.ref, title: s.name, kind: 'Software Subscription', date: s.renewalDate, amountPaise: s.costPaise, status: s.status })),
  ].sort((a, b) => a.date.localeCompare(b.date)), [amcs, subs]);

  const columns: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'ref', header: 'Ref', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span> },
    { accessorKey: 'title', header: 'Item', cell: ({ row }) => <div><div className="font-medium">{row.original.title}</div><div className="text-xs text-muted-foreground">{row.original.kind}</div></div> },
    { accessorKey: 'date', header: 'Renewal Date', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.date)}</span> },
    { accessorKey: 'amountPaise', header: 'Est. Value', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.amountPaise)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Renewal Management" description="Unified renewal calendar for maintenance contracts and software subscriptions." />
      <DataTable data={rows} columns={columns} searchPlaceholder="Search renewals..." />
    </div>
  );
}

// ==================== ASSETS, LICENCES, SUBSCRIPTIONS, VENDORS ====================

export function AssetsPage() {
  const assets = useLiveQuery(() => db.assets.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e.fullName])), [employees]);
  const columns: ColumnDef<Asset, unknown>[] = [
    { accessorKey: 'ref', header: 'Asset ID', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span> },
    { accessorKey: 'name', header: 'Equipment', cell: ({ row }) => <div><div className="font-medium">{row.original.name}</div><div className="text-xs text-muted-foreground font-mono">{row.original.serialNumber}</div></div> },
    { accessorKey: 'category', header: 'Category', cell: ({ row }) => <span className="text-xs">{row.original.category}</span> },
    { id: 'assigned', header: 'Assigned To', cell: ({ row }) => <span className="text-xs">{row.original.assignedEmployeeId ? empMap.get(row.original.assignedEmployeeId) : 'In Stock'}</span> },
    { accessorKey: 'purchaseCostPaise', header: 'Cost', cell: ({ row }) => <span className="text-xs tabular-nums">{formatINR(row.original.purchaseCostPaise)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="IT Asset Register" description="Company laptops, monitors, test devices, and peripherals with lifecycle history." />
      <DataTable data={assets} columns={columns} searchPlaceholder="Search assets, serial numbers..." />
    </div>
  );
}

export function AssetAssignmentsPage() {
  const assigns = useLiveQuery(() => db.assetAssignments.toArray(), []) ?? [];
  const assets = useLiveQuery(() => db.assets.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const assetMap = useMemo(() => new Map(assets.map((a) => [a.id, `${a.ref} ${a.name}`])), [assets]);
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e.fullName])), [employees]);
  const columns: ColumnDef<AssetAssignment, unknown>[] = [
    { id: 'asset', header: 'Asset', cell: ({ row }) => <span className="font-medium text-xs">{assetMap.get(row.original.assetId) ?? '—'}</span> },
    { id: 'emp', header: 'Employee', cell: ({ row }) => <span className="text-xs">{empMap.get(row.original.employeeId) ?? '—'}</span> },
    { accessorKey: 'assignedDate', header: 'Issued Date', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.assignedDate)}</span> },
    { accessorKey: 'conditionAtIssue', header: 'Condition', cell: ({ row }) => <span className="text-xs">{row.original.conditionAtIssue}</span> },
    { id: 'ret', header: 'Returned', cell: ({ row }) => <span className="text-xs">{row.original.returnedDate ? formatDate(row.original.returnedDate) : 'Active'}</span> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Asset Assignments" description="Tracked asset custody history preventing overlapping incompatible assignments." />
      <DataTable data={assigns} columns={columns} searchPlaceholder="Search assignments..." />
    </div>
  );
}

export function SubscriptionsPage({ licencesOnly = false }: { licencesOnly?: boolean }) {
  const all = useLiveQuery(() => db.softwareSubscriptions.toArray(), []) ?? [];
  const rows = useMemo(() => (licencesOnly ? all.filter((s) => s.isLicence) : all), [all, licencesOnly]);
  const columns: ColumnDef<SoftwareSubscription, unknown>[] = [
    { accessorKey: 'ref', header: 'Ref', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span> },
    { accessorKey: 'name', header: 'Software / Service', cell: ({ row }) => <div><div className="font-medium">{row.original.name}</div><div className="text-xs text-muted-foreground">{row.original.category} • {row.original.planLabel}</div></div> },
    { accessorKey: 'seats', header: 'Seats', cell: ({ row }) => <span className="text-xs tabular-nums">{row.original.assignedEmployeeIds.length} / {row.original.seats}</span> },
    { accessorKey: 'costPaise', header: 'Cost (Demo)', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.costPaise)}</span> },
    { accessorKey: 'renewalDate', header: 'Renewal', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.renewalDate)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader
        title={licencesOnly ? 'Software Licences' : 'Software Subscriptions'}
        description="Administrative seat and renewal tracking — zero licence keys, passwords, or API credentials stored."
      />
      <DataTable data={rows} columns={columns} searchPlaceholder="Search software..." />
    </div>
  );
}

export function VendorsPage() {
  const vendors = useLiveQuery(() => db.vendors.toArray(), []) ?? [];
  const columns: ColumnDef<Vendor, unknown>[] = [
    { accessorKey: 'ref', header: 'Vendor ID', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span> },
    { accessorKey: 'name', header: 'Vendor', cell: ({ row }) => <div><div className="font-medium">{row.original.name}</div><div className="text-xs text-muted-foreground">{row.original.category}</div></div> },
    { accessorKey: 'contactPerson', header: 'Contact', cell: ({ row }) => <span className="text-xs">{row.original.contactPerson}</span> },
    { accessorKey: 'email', header: 'Email', cell: ({ row }) => <span className="text-xs font-mono">{row.original.email}</span> },
    { accessorKey: 'paymentTermsDays', header: 'Terms', cell: ({ row }) => <span className="text-xs tabular-nums">Net {row.original.paymentTermsDays}d</span> },
    { accessorKey: 'preferred', header: 'Preferred', cell: ({ row }) => <StatusBadge status={row.original.preferred ? 'Active' : 'Inactive'} showIcon={false} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Vendors" description="Fictional supplier registry for hardware, cloud services, software tools, and subcontracted specialists." />
      <DataTable data={vendors} columns={columns} searchPlaceholder="Search vendors..." />
    </div>
  );
}
