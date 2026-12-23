import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { Plus, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { db, logActivity, nextRef } from '@/database/db';
import { useUIStore } from '@/stores/uiStore';
import { getRoleById } from '@/config/roles';
import { PAYMENT_METHODS } from '@/config/defaults';
import { PageHeader, StatCard } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { FormModal } from '@/components/common/FormModal';
import { Button, FormField, Input, NativeSelect } from '@/components/ui/primitives';
import {
  calculateInvoiceBalance,
  calculateInvoiceTotals,
  calculateProjectProfitability,
  deriveInvoiceStatus,
  getAgingBucket,
} from '@/domain/calculations';
import { formatCompactINR, formatDate, formatINR, rupeesToPaise } from '@/utils/format';
import { generateId } from '@/utils/id';
import { BrandLogo, DeveloperCredit } from '@/components/branding/BrandLogo';
import { BRAND } from '@/config/brand';
import type { CustomerPayment, Invoice, RecurringService, Reimbursement, VendorExpense, VendorPayment } from '@/types/entities';
import { CheckCircle2, Coins, Receipt, TrendingUp } from 'lucide-react';

// ==================== INVOICES ====================

export function InvoicesPage() {
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const role = getRoleById(useUIStore((s) => s.activeRoleId));
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.companyName])), [clients]);
  const [previewInv, setPreviewInv] = useState<Invoice | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ clientId: '', projectId: '', category: 'Project Milestone' as Invoice['category'], amountRupees: '100000', description: 'Milestone software delivery' });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const ref = await nextRef('LEO-INV');
    const today = new Date().toISOString().slice(0, 10);
    const due = new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10);
    const ratePaise = rupeesToPaise(Number(form.amountRupees) || 0);
    const items = [{ id: generateId(), description: form.description, quantity: 1, unitRatePaise: ratePaise, amountPaise: ratePaise }];
    const totals = calculateInvoiceTotals(items, 0, 18);
    await db.invoices.add({
      id: generateId(),
      ref,
      clientId: form.clientId || clients[0]?.id || '',
      projectId: form.projectId || projects[0]?.id,
      category: form.category,
      invoiceDate: today,
      dueDate: due,
      items,
      subtotalPaise: totals.subtotalPaise,
      discountPaise: 0,
      taxRatePercent: 18,
      taxPaise: totals.taxPaise,
      totalPaise: totals.totalPaise,
      creditNotePaise: 0,
      paidPaise: 0,
      status: 'Unpaid',
      notes: 'Fictional demonstration invoice — no real payment processed.',
      createdAt: today,
      updatedAt: new Date().toISOString(),
    });
    await logActivity({ userName: role.userName, module: 'Finance', action: 'Invoice', recordRef: ref, description: `Generated invoice ${ref} (${formatINR(totals.totalPaise)}).` });
    toast.success(`Invoice ${ref} created.`);
    setCreateOpen(false);
  };

  const columns: ColumnDef<Invoice, unknown>[] = [
    { accessorKey: 'ref', header: 'Invoice #', cell: ({ row }) => <span className="font-mono text-xs font-medium">{row.original.ref}</span> },
    { id: 'client', header: 'Client', cell: ({ row }) => <div><div className="font-medium">{clientMap.get(row.original.clientId) ?? '—'}</div><div className="text-xs text-muted-foreground">{row.original.category}</div></div> },
    { accessorKey: 'invoiceDate', header: 'Date', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.invoiceDate)}</span> },
    { accessorKey: 'totalPaise', header: 'Total', cell: ({ row }) => <span className="font-semibold tabular-nums">{formatINR(row.original.totalPaise)}</span> },
    { id: 'balance', header: 'Balance', cell: ({ row }) => <span className="tabular-nums text-xs font-medium">{formatINR(calculateInvoiceBalance(row.original))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { id: 'doc', header: 'Print', cell: ({ row }) => <Button size="sm" variant="outline" onClick={() => setPreviewInv(row.original)}><Printer className="h-3.5 w-3.5" /> View</Button> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Invoices" description="Fixed-price, milestone, time-and-material, and recurring demonstration invoices." actions={<Button onClick={() => setCreateOpen(true)}><Plus className="h-4 w-4" /> Create Invoice</Button>} />
      <DataTable
        data={invoices}
        columns={columns}
        searchPlaceholder="Search invoices..."
        exportTitle="Invoices Register"
        exportFilename="leo-invoices"
        exportColumns={[
          { header: 'Invoice #', accessor: (r) => r.ref },
          { header: 'Client', accessor: (r) => clientMap.get(r.clientId) ?? '' },
          { header: 'Date', accessor: (r) => r.invoiceDate },
          { header: 'Total (INR)', accessor: (r) => r.totalPaise / 100 },
          { header: 'Paid (INR)', accessor: (r) => r.paidPaise / 100 },
          { header: 'Status', accessor: (r) => r.status },
        ]}
      />
      <FormModal open={createOpen} onOpenChange={setCreateOpen} title="Create Demonstration Invoice">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <FormField label="Client"><NativeSelect value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}>{clients.map((c) => <option key={c.id} value={c.id}>{c.companyName}</option>)}</NativeSelect></FormField>
          <FormField label="Project"><NativeSelect value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}>{projects.map((p) => <option key={p.id} value={p.id}>{p.ref} {p.name}</option>)}</NativeSelect></FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Category"><NativeSelect value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Invoice['category'] })}>{['Project Milestone', 'Fixed-Price Project', 'Time-and-Material Work', 'Monthly Retainer', 'Maintenance Contract'].map((c) => <option key={c} value={c}>{c}</option>)}</NativeSelect></FormField>
            <FormField label="Base Amount (INR)"><Input type="number" min="1" value={form.amountRupees} onChange={(e) => setForm({ ...form, amountRupees: e.target.value })} /></FormField>
          </div>
          <FormField label="Line Description"><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></FormField>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button><Button type="submit">Issue Invoice</Button></div>
        </form>
      </FormModal>

      <FormModal open={!!previewInv} onOpenChange={(o) => !o && setPreviewInv(null)} title="Branded A4 Invoice Preview" size="lg">
        {previewInv && (
          <div className="space-y-4">
            <div className="flex justify-end no-print"><Button size="sm" onClick={() => window.print()}><Printer className="h-3.5 w-3.5" /> Print / PDF</Button></div>
            <div className="print-area rounded-lg border border-border bg-white text-slate-900 p-7 space-y-5">
              <div className="flex justify-between items-start border-b border-slate-200 pb-4">
                <BrandLogo size="md" showText subtitle={BRAND.companyName} />
                <div className="text-right text-xs">
                  <div className="font-mono font-bold text-sm">{previewInv.ref}</div>
                  <div>Date: {formatDate(previewInv.invoiceDate)}</div>
                  <div>Due: {formatDate(previewInv.dueDate)}</div>
                  <div className="mt-1 inline-block rounded bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">DEMO INVOICE</div>
                </div>
              </div>
              <div className="text-xs">
                <span className="text-slate-500">Bill To:</span>
                <div className="font-semibold text-sm">{clientMap.get(previewInv.clientId) ?? 'Client'}</div>
              </div>
              <table className="w-full text-xs border border-slate-200">
                <thead className="bg-slate-100"><tr><th className="p-2 text-left">Description</th><th className="p-2 text-right">Qty</th><th className="p-2 text-right">Amount</th></tr></thead>
                <tbody>
                  {previewInv.items.map((it) => (
                    <tr key={it.id} className="border-t"><td className="p-2">{it.description}</td><td className="p-2 text-right tabular-nums">{it.quantity}</td><td className="p-2 text-right tabular-nums">{formatINR(it.amountPaise)}</td></tr>
                  ))}
                </tbody>
              </table>
              <div className="flex justify-end">
                <div className="w-56 text-xs space-y-1">
                  <div className="flex justify-between"><span>Subtotal</span><span className="tabular-nums">{formatINR(previewInv.subtotalPaise)}</span></div>
                  <div className="flex justify-between"><span>Demo Tax ({previewInv.taxRatePercent}%)</span><span className="tabular-nums">{formatINR(previewInv.taxPaise)}</span></div>
                  <div className="flex justify-between font-bold text-sm border-t pt-1"><span>Total</span><span className="tabular-nums">{formatINR(previewInv.totalPaise)}</span></div>
                  <div className="flex justify-between text-emerald-700"><span>Paid</span><span className="tabular-nums">{formatINR(previewInv.paidPaise)}</span></div>
                  <div className="flex justify-between font-semibold text-rose-700"><span>Balance</span><span className="tabular-nums">{formatINR(calculateInvoiceBalance(previewInv))}</span></div>
                </div>
              </div>
              <div className="text-[11px] text-slate-500 border-t pt-3 flex justify-between">
                <span>Fictional demonstration invoice.</span>
                <DeveloperCredit />
              </div>
            </div>
          </div>
        )}
      </FormModal>
    </div>
  );
}

// ==================== CUSTOMER PAYMENTS ====================

export function CustomerPaymentsPage() {
  const payments = useLiveQuery(() => db.customerPayments.toArray(), []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.companyName])), [clients]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ invoiceId: '', amountRupees: '', method: 'Bank Transfer' as CustomerPayment['method'] });

  const openInvoices = invoices.filter((i) => calculateInvoiceBalance(i) > 0);

  const handleRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    const inv = invoices.find((i) => i.id === form.invoiceId) ?? openInvoices[0];
    if (!inv) return toast.error('Select an unpaid invoice.');
    const bal = calculateInvoiceBalance(inv);
    const amt = Math.min(bal, rupeesToPaise(Number(form.amountRupees) || 0));
    if (amt <= 0) return toast.error('Enter a positive payment amount.');

    const ref = await nextRef('LEO-PAY');
    const today = new Date().toISOString().slice(0, 10);
    await db.transaction('rw', db.customerPayments, db.invoices, async () => {
      await db.customerPayments.add({
        id: generateId(),
        ref,
        clientId: inv.clientId,
        paymentDate: today,
        amountPaise: amt,
        method: form.method,
        referencePlaceholder: `DEMO-PAY-${Date.now().toString().slice(-6)}`,
        allocations: [{ invoiceId: inv.id, amountPaise: amt }],
        createdAt: today,
        updatedAt: new Date().toISOString(),
      });
      const newPaid = inv.paidPaise + amt;
      const newStatus = deriveInvoiceStatus({ ...inv, paidPaise: newPaid }, today);
      await db.invoices.update(inv.id, { paidPaise: newPaid, status: newStatus, updatedAt: new Date().toISOString() });
    });
    toast.success(`Payment ${ref} recorded & invoice balance updated.`);
    setOpen(false);
    setForm({ invoiceId: '', amountRupees: '', method: 'Bank Transfer' });
  };

  const columns: ColumnDef<CustomerPayment, unknown>[] = [
    { accessorKey: 'ref', header: 'Payment #', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span> },
    { id: 'client', header: 'Client', cell: ({ row }) => <span className="font-medium">{clientMap.get(row.original.clientId) ?? '—'}</span> },
    { accessorKey: 'paymentDate', header: 'Date', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.paymentDate)}</span> },
    { accessorKey: 'method', header: 'Method', cell: ({ row }) => <span className="text-xs">{row.original.method}</span> },
    { accessorKey: 'amountPaise', header: 'Amount', cell: ({ row }) => <span className="font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">{formatINR(row.original.amountPaise)}</span> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Customer Payments" description="Record partial or full fictional payments and allocate them to issued invoices." actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Record Payment</Button>} />
      <DataTable data={payments} columns={columns} searchPlaceholder="Search payments..." />
      <FormModal open={open} onOpenChange={setOpen} title="Record Fictional Customer Payment">
        <form onSubmit={handleRecord} className="space-y-3.5">
          <FormField label="Invoice to Settle">
            <NativeSelect value={form.invoiceId} onChange={(e) => setForm({ ...form, invoiceId: e.target.value })}>
              {openInvoices.map((i) => <option key={i.id} value={i.id}>{i.ref} — {clientMap.get(i.clientId)} (Bal: {formatINR(calculateInvoiceBalance(i))})</option>)}
            </NativeSelect>
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Amount (INR)" required><Input type="number" min="1" value={form.amountRupees} onChange={(e) => setForm({ ...form, amountRupees: e.target.value })} placeholder="e.g. 50000" /></FormField>
            <FormField label="Method"><NativeSelect value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value as CustomerPayment['method'] })}>{PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}</NativeSelect></FormField>
          </div>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Save Payment</Button></div>
        </form>
      </FormModal>
    </div>
  );
}

// ==================== OUTSTANDING COLLECTIONS ====================

export function CollectionsPage() {
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.companyName])), [clients]);
  const rows = useMemo(() => invoices.filter((i) => calculateInvoiceBalance(i) > 0).map((i) => ({
    ...i,
    balancePaise: calculateInvoiceBalance(i),
    aging: getAgingBucket(i.dueDate),
  })), [invoices]);

  const columns: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'ref', header: 'Invoice #', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span> },
    { id: 'client', header: 'Client', cell: ({ row }) => <span className="font-medium">{clientMap.get(row.original.clientId) ?? '—'}</span> },
    { accessorKey: 'dueDate', header: 'Due Date', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.dueDate)}</span> },
    { accessorKey: 'aging', header: 'Aging', cell: ({ row }) => <StatusBadge status={row.original.aging === 'Not Due' ? 'Active' : 'Overdue'} showIcon={false} /> },
    { accessorKey: 'balancePaise', header: 'Outstanding', cell: ({ row }) => <span className="font-semibold tabular-nums text-rose-700 dark:text-rose-300">{formatINR(row.original.balancePaise)}</span> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Outstanding Collections" description="Receivables aging summary across unpaid and partially paid demonstration invoices." />
      <DataTable data={rows} columns={columns} searchPlaceholder="Search receivables..." />
    </div>
  );
}

// ==================== REIMBURSEMENTS, EXPENSES, VENDOR PAYMENTS ====================

export function ReimbursementsPage() {
  const list = useLiveQuery(() => db.reimbursements.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e.fullName])), [employees]);
  const columns: ColumnDef<Reimbursement, unknown>[] = [
    { accessorKey: 'ref', header: 'Ref', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span> },
    { id: 'emp', header: 'Employee', cell: ({ row }) => <span className="font-medium">{empMap.get(row.original.employeeId) ?? '—'}</span> },
    { accessorKey: 'category', header: 'Category', cell: ({ row }) => <span className="text-xs">{row.original.category}</span> },
    { accessorKey: 'expenseDate', header: 'Date', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.expenseDate)}</span> },
    { accessorKey: 'amountPaise', header: 'Amount', cell: ({ row }) => <span className="font-semibold tabular-nums">{formatINR(row.original.amountPaise)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Employee Reimbursements" description="Expense claim approvals linked to project costing without double-counting payroll." />
      <DataTable data={list} columns={columns} searchPlaceholder="Search reimbursements..." />
    </div>
  );
}

export function VendorExpensesPage() {
  const list = useLiveQuery(() => db.vendorExpenses.toArray(), []) ?? [];
  const vendors = useLiveQuery(() => db.vendors.toArray(), []) ?? [];
  const vendorMap = useMemo(() => new Map(vendors.map((v) => [v.id, v.name])), [vendors]);
  const columns: ColumnDef<VendorExpense, unknown>[] = [
    { accessorKey: 'ref', header: 'Ref', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span> },
    { id: 'vendor', header: 'Vendor', cell: ({ row }) => <div><div className="font-medium">{row.original.vendorId ? vendorMap.get(row.original.vendorId) : 'Direct'}</div><div className="text-xs text-muted-foreground">{row.original.category}</div></div> },
    { accessorKey: 'date', header: 'Date', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.date)}</span> },
    { accessorKey: 'amountPaise', header: 'Amount', cell: ({ row }) => <span className="font-semibold tabular-nums">{formatINR(row.original.amountPaise)}</span> },
    { accessorKey: 'paymentStatus', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.paymentStatus} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Vendor Expenses" description="External cloud, software, freelance, and operational expenses attributed to projects and departments." />
      <DataTable data={list} columns={columns} searchPlaceholder="Search expenses..." />
    </div>
  );
}

export function VendorPaymentsPage() {
  const list = useLiveQuery(() => db.vendorPayments.toArray(), []) ?? [];
  const vendors = useLiveQuery(() => db.vendors.toArray(), []) ?? [];
  const vendorMap = useMemo(() => new Map(vendors.map((v) => [v.id, v.name])), [vendors]);
  const columns: ColumnDef<VendorPayment, unknown>[] = [
    { accessorKey: 'ref', header: 'Ref', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span> },
    { id: 'vendor', header: 'Vendor', cell: ({ row }) => <span className="font-medium">{vendorMap.get(row.original.vendorId) ?? '—'}</span> },
    { accessorKey: 'paymentDate', header: 'Date', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.paymentDate)}</span> },
    { accessorKey: 'method', header: 'Method', cell: ({ row }) => <span className="text-xs">{row.original.method}</span> },
    { accessorKey: 'amountPaise', header: 'Amount', cell: ({ row }) => <span className="font-semibold tabular-nums">{formatINR(row.original.amountPaise)}</span> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Vendor Payments" description="Recorded fictional vendor settlements and payable allocations." />
      <DataTable data={list} columns={columns} searchPlaceholder="Search vendor payments..." />
    </div>
  );
}

// ==================== PROJECT COSTING & PROFITABILITY ====================

export function CostingProfitabilityPage({ mode }: { mode: 'costing' | 'profitability' }) {
  const data = useLiveQuery(async () => {
    const [projects, changeRequests, invoices, timesheets, expenses] = await Promise.all([
      db.projects.toArray(),
      db.changeRequests.toArray(),
      db.invoices.toArray(),
      db.timesheets.toArray(),
      db.vendorExpenses.toArray(),
    ]);
    return { projects, changeRequests, invoices, timesheets, expenses };
  }, []);

  const rows = useMemo(() => {
    if (!data) return [];
    return data.projects.map((p) => ({
      project: p,
      ...calculateProjectProfitability(p, data.changeRequests, data.invoices, data.timesheets, data.expenses, 12),
    }));
  }, [data]);

  const totals = useMemo(() => rows.reduce((acc, r) => ({
    invoiced: acc.invoiced + r.netInvoicedPaise,
    collected: acc.collected + r.collectedPaise,
    cost: acc.cost + r.totalCostPaise,
    margin: acc.margin + r.grossContributionPaise,
  }), { invoiced: 0, collected: 0, cost: 0, margin: 0 }), [rows]);

  const columns: ColumnDef<(typeof rows)[number], unknown>[] = [
    { id: 'proj', header: 'Project', cell: ({ row }) => <div><div className="font-medium">{row.original.project.name}</div><div className="text-xs font-mono text-muted-foreground">{row.original.project.ref}</div></div> },
    ...(mode === 'costing'
      ? [
          { id: 'labour', header: 'Labour Cost', cell: ({ row }: { row: { original: (typeof rows)[number] } }) => <span className="tabular-nums text-xs">{formatINR(row.original.labourCostPaise)}</span> },
          { id: 'ext', header: 'External Cost', cell: ({ row }: { row: { original: (typeof rows)[number] } }) => <span className="tabular-nums text-xs">{formatINR(row.original.externalExpensePaise)}</span> },
          { id: 'ovh', header: 'Overhead (12%)', cell: ({ row }: { row: { original: (typeof rows)[number] } }) => <span className="tabular-nums text-xs">{formatINR(row.original.overheadPaise)}</span> },
          { id: 'tot', header: 'Total Cost', cell: ({ row }: { row: { original: (typeof rows)[number] } }) => <span className="font-semibold tabular-nums">{formatINR(row.original.totalCostPaise)}</span> },
        ]
      : [
          { id: 'rev', header: 'Net Invoiced', cell: ({ row }: { row: { original: (typeof rows)[number] } }) => <span className="tabular-nums text-xs font-medium">{formatINR(row.original.netInvoicedPaise)}</span> },
          { id: 'col', header: 'Collected', cell: ({ row }: { row: { original: (typeof rows)[number] } }) => <span className="tabular-nums text-xs">{formatINR(row.original.collectedPaise)}</span> },
          { id: 'cost', header: 'Recorded Cost', cell: ({ row }: { row: { original: (typeof rows)[number] } }) => <span className="tabular-nums text-xs">{formatINR(row.original.totalCostPaise)}</span> },
          { id: 'gross', header: 'Contribution', cell: ({ row }: { row: { original: (typeof rows)[number] } }) => <span className={`font-semibold tabular-nums ${row.original.grossContributionPaise >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}`}>{formatINR(row.original.grossContributionPaise)}</span> },
          { id: 'pct', header: 'Margin %', cell: ({ row }: { row: { original: (typeof rows)[number] } }) => <span className="tabular-nums text-xs font-mono">{row.original.contributionMarginPercent}%</span> },
        ]),
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={mode === 'costing' ? 'Project Costing' : 'Project Profitability'}
        description="Calculated from approved timesheet labour snapshots, approved external expenses, and shared overhead — avoids double-counting payroll."
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard label="Net Invoiced" value={formatCompactINR(totals.invoiced)} icon={Receipt} accent="indigo" />
        <StatCard label="Collected" value={formatCompactINR(totals.collected)} icon={CheckCircle2} accent="teal" />
        <StatCard label="Recorded Total Cost" value={formatCompactINR(totals.cost)} icon={Coins} accent="amber" />
        <StatCard label="Gross Contribution" value={formatCompactINR(totals.margin)} icon={TrendingUp} accent={totals.margin >= 0 ? 'emerald' : 'rose'} />
      </div>
      <DataTable data={rows} columns={columns} searchPlaceholder="Search projects..." />
    </div>
  );
}

// ==================== RECURRING BILLING ====================

export function RecurringBillingPage() {
  const services = useLiveQuery(() => db.recurringServices.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.companyName])), [clients]);

  const generateInvoice = async (srv: RecurringService) => {
    const key = `${srv.id}:${srv.nextBillingDate}`;
    const exists = await db.invoices.where('billingOccurrenceKey').equals(key).first();
    if (exists) {
      toast.info(`Invoice ${exists.ref} already generated for period ${srv.nextBillingDate} (duplicate prevented).`);
      return;
    }
    const ref = await nextRef('LEO-INV');
    const subtotal = srv.amountPaise;
    const tax = Math.round(subtotal * 0.18);
    await db.invoices.add({
      id: generateId(),
      ref,
      clientId: srv.clientId,
      projectId: srv.projectId,
      category: 'Monthly Retainer',
      invoiceDate: srv.nextBillingDate,
      dueDate: srv.nextBillingDate,
      items: [{ id: generateId(), description: `${srv.serviceType} (${srv.billingInterval})`, quantity: 1, unitRatePaise: subtotal, amountPaise: subtotal }],
      subtotalPaise: subtotal,
      discountPaise: 0,
      taxRatePercent: 18,
      taxPaise: tax,
      totalPaise: subtotal + tax,
      creditNotePaise: 0,
      paidPaise: 0,
      status: 'Unpaid',
      billingOccurrenceKey: key,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    toast.success(`Generated unique recurring invoice ${ref}.`);
  };

  const columns: ColumnDef<RecurringService, unknown>[] = [
    { accessorKey: 'ref', header: 'Service #', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span> },
    { id: 'client', header: 'Client / Service', cell: ({ row }) => <div><div className="font-medium">{clientMap.get(row.original.clientId)}</div><div className="text-xs text-muted-foreground">{row.original.serviceType}</div></div> },
    { accessorKey: 'billingInterval', header: 'Frequency', cell: ({ row }) => <span className="text-xs">{row.original.billingInterval}</span> },
    { accessorKey: 'amountPaise', header: 'Amount', cell: ({ row }) => <span className="font-semibold tabular-nums">{formatINR(row.original.amountPaise)}</span> },
    { accessorKey: 'nextBillingDate', header: 'Due Occurrence', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.nextBillingDate)}</span> },
    { id: 'act', header: 'Generate', cell: ({ row }) => <Button size="sm" variant="outline" onClick={() => generateInvoice(row.original)}>Generate Invoice</Button> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Recurring Billing" description="Deterministic billing occurrence ledger preventing duplicate invoices for the same period." />
      <DataTable data={services} columns={columns} searchPlaceholder="Search recurring schedules..." />
    </div>
  );
}
