import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  FileSignature,
  FileText,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { db, logActivity, nextRef } from '@/database/db';
import { useUIStore } from '@/stores/uiStore';
import { getRoleById } from '@/config/roles';
import { COMMERCIAL_MODELS, LEAD_SOURCES, SERVICE_CATEGORIES } from '@/config/defaults';
import { PageHeader, StatCard } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { FormModal } from '@/components/common/FormModal';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, FormField, Input, NativeSelect, Textarea } from '@/components/ui/primitives';
import { formatCompactINR, formatDate, formatINR, rupeesToPaise } from '@/utils/format';
import { generateId } from '@/utils/id';
import { calculateProposalTotals } from '@/domain/calculations';
import { BrandLogo, DeveloperCredit } from '@/components/branding/BrandLogo';
import { BRAND } from '@/config/brand';
import type { Client, ClientContact, Contract, Lead, Proposal } from '@/types/entities';

// ==================== LEADS & ENQUIRIES ====================

export function LeadsPage() {
  const leads = useLiveQuery(() => db.leads.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const role = getRoleById(useUIStore((s) => s.activeRoleId));

  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    companyName: '',
    contactPerson: '',
    phonePlaceholder: '+91 98XXX XXXXX',
    email: '',
    industry: 'Technology',
    city: 'Coimbatore',
    serviceCategory: SERVICE_CATEGORIES[0] as string,
    description: '',
    estimatedBudgetRupees: '250000',
    expectedTimeline: '10 weeks',
    source: LEAD_SOURCES[0] as string,
    probabilityPercent: '40',
    followUpDate: new Date().toISOString().slice(0, 10),
  });

  const filtered = useMemo(
    () => (statusFilter === 'all' ? leads : leads.filter((l) => l.status === statusFilter)),
    [leads, statusFilter]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.companyName.trim() || !form.contactPerson.trim()) {
      toast.error('Company name and contact person are required.');
      return;
    }
    const now = new Date().toISOString();
    const ref = await nextRef('LEO-LD');
    await db.leads.add({
      id: generateId(),
      ref,
      companyName: form.companyName.trim(),
      contactPerson: form.contactPerson.trim(),
      phonePlaceholder: form.phonePlaceholder,
      email: form.email || 'lead.demo@example.com',
      industry: form.industry,
      city: form.city,
      serviceCategory: form.serviceCategory,
      description: form.description || 'New business enquiry.',
      estimatedBudgetPaise: rupeesToPaise(Number(form.estimatedBudgetRupees) || 0),
      expectedTimeline: form.expectedTimeline,
      source: form.source,
      assignedExecutiveId: employees[7]?.id,
      followUpDate: form.followUpDate,
      probabilityPercent: Math.min(100, Math.max(0, Number(form.probabilityPercent) || 0)),
      status: 'New',
      pipelineStage: 'New Opportunity',
      createdAt: now,
      updatedAt: now,
    });
    await logActivity({
      userName: role.userName,
      module: 'Leads',
      action: 'Create',
      recordRef: ref,
      targetRoute: '/leads',
      description: `Created sales lead ${ref} for ${form.companyName}.`,
    });
    toast.success(`Lead ${ref} created.`);
    setModalOpen(false);
    setForm((f) => ({ ...f, companyName: '', contactPerson: '', description: '' }));
  };

  const handleConvertToClient = async (lead: Lead) => {
    if (lead.convertedClientId) {
      toast.info('This lead is already converted to a client.');
      return;
    }
    const existing = await db.clients
      .filter((c) => c.companyName.toLowerCase() === lead.companyName.toLowerCase())
      .first();
    if (existing) {
      await db.leads.update(lead.id, { convertedClientId: existing.id, status: 'Won', pipelineStage: 'Won', updatedAt: new Date().toISOString() });
      toast.info(`Linked to existing client ${existing.ref} (duplicate prevented).`);
      return;
    }
    const now = new Date().toISOString();
    const clientRef = await nextRef('LEO-CLI');
    const clientId = generateId();
    await db.transaction('rw', db.clients, db.clientContacts, db.leads, async () => {
      await db.clients.add({
        id: clientId,
        ref: clientRef,
        companyName: lead.companyName,
        displayName: lead.companyName,
        category: 'SME',
        industry: lead.industry,
        primaryContactName: lead.contactPerson,
        phonePlaceholder: lead.phonePlaceholder,
        email: lead.email,
        billingAddress: `${lead.city}, India (Fictional Demo Address)`,
        city: lead.city,
        country: 'India',
        paymentTermsDays: 15,
        accountManagerId: lead.assignedExecutiveId,
        preferredComm: 'Email',
        status: 'Active',
        notes: `Converted from ${lead.ref}`,
        createdAt: now,
        updatedAt: now,
      });
      await db.clientContacts.add({
        id: generateId(),
        clientId,
        name: lead.contactPerson,
        designation: 'Primary Contact',
        department: 'Management',
        phonePlaceholder: lead.phonePlaceholder,
        email: lead.email,
        role: 'Business Owner',
        isPrimary: true,
        canApprove: true,
        createdAt: now,
        updatedAt: now,
      });
      await db.leads.update(lead.id, {
        convertedClientId: clientId,
        status: 'Won',
        pipelineStage: 'Won',
        probabilityPercent: 100,
        updatedAt: now,
      });
    });
    await logActivity({
      userName: role.userName,
      module: 'Leads',
      action: 'Convert',
      recordRef: lead.ref,
      targetRoute: `/clients/${clientId}`,
      description: `Converted lead ${lead.ref} into client ${clientRef}.`,
    });
    toast.success(`Converted ${lead.ref} → Client ${clientRef}`);
  };

  const columns: ColumnDef<Lead, unknown>[] = [
    { accessorKey: 'ref', header: 'Lead ID', cell: ({ row }) => <span className="font-mono text-xs font-medium">{row.original.ref}</span> },
    {
      accessorKey: 'companyName',
      header: 'Company / Contact',
      cell: ({ row }) => (
        <div>
          <div className="font-medium text-foreground">{row.original.companyName}</div>
          <div className="text-xs text-muted-foreground">{row.original.contactPerson} • {row.original.city}</div>
        </div>
      ),
    },
    { accessorKey: 'serviceCategory', header: 'Service', cell: ({ row }) => <span className="text-xs">{row.original.serviceCategory}</span> },
    {
      accessorKey: 'estimatedBudgetPaise',
      header: 'Est. Budget',
      cell: ({ row }) => <span className="font-medium tabular-nums">{formatINR(row.original.estimatedBudgetPaise)}</span>,
    },
    { accessorKey: 'source', header: 'Source', cell: ({ row }) => <span className="text-xs text-muted-foreground">{row.original.source}</span> },
    { accessorKey: 'followUpDate', header: 'Follow-up', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.followUpDate)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) =>
        row.original.convertedClientId ? (
          <Link to={`/clients/${row.original.convertedClientId}`} className="text-xs text-primary hover:underline inline-flex items-center gap-1">
            View Client <ArrowRight className="h-3 w-3" />
          </Link>
        ) : (
          <Button size="sm" variant="outline" onClick={() => handleConvertToClient(row.original)}>
            Convert
          </Button>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Leads & Enquiries"
        description="Track inbound IT service enquiries, qualify opportunities, and convert won leads into client records without duplicates."
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Lead
          </Button>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search leads, contacts, services..."
        exportTitle="LEO TechFlow — Leads & Enquiries"
        exportFilename="leo-leads"
        exportColumns={[
          { header: 'Lead ID', accessor: (r) => r.ref },
          { header: 'Company', accessor: (r) => r.companyName },
          { header: 'Contact', accessor: (r) => r.contactPerson },
          { header: 'Service', accessor: (r) => r.serviceCategory },
          { header: 'Budget (INR)', accessor: (r) => r.estimatedBudgetPaise / 100 },
          { header: 'Source', accessor: (r) => r.source },
          { header: 'Status', accessor: (r) => r.status },
        ]}
        filterComponent={
          <NativeSelect value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-8 w-44 text-xs">
            <option value="all">All Statuses ({leads.length})</option>
            {['New', 'Contacted', 'Qualified', 'Requirements Recorded', 'Proposal Prepared', 'Negotiation', 'Won', 'Lost', 'On Hold'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </NativeSelect>
        }
      />

      <FormModal open={modalOpen} onOpenChange={setModalOpen} title="Add New Sales Lead" size="lg">
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Company Name" required>
            <Input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} placeholder="e.g. Acme Tech Solutions" />
          </FormField>
          <FormField label="Contact Person" required>
            <Input value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} placeholder="e.g. Suresh Babu" />
          </FormField>
          <FormField label="Email">
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="contact@example.com" />
          </FormField>
          <FormField label="Phone Placeholder">
            <Input value={form.phonePlaceholder} onChange={(e) => setForm({ ...form, phonePlaceholder: e.target.value })} />
          </FormField>
          <FormField label="Service Requirement">
            <NativeSelect value={form.serviceCategory} onChange={(e) => setForm({ ...form, serviceCategory: e.target.value })}>
              {SERVICE_CATEGORIES.map((s) => <option key={s} value={s}>{s}</option>)}
            </NativeSelect>
          </FormField>
          <FormField label="Lead Source">
            <NativeSelect value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
              {LEAD_SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
            </NativeSelect>
          </FormField>
          <FormField label="Estimated Budget (INR)">
            <Input type="number" min="0" value={form.estimatedBudgetRupees} onChange={(e) => setForm({ ...form, estimatedBudgetRupees: e.target.value })} />
          </FormField>
          <FormField label="Probability (%)">
            <Input type="number" min="0" max="100" value={form.probabilityPercent} onChange={(e) => setForm({ ...form, probabilityPercent: e.target.value })} />
          </FormField>
          <FormField label="City">
            <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </FormField>
          <FormField label="Follow-up Date">
            <Input type="date" value={form.followUpDate} onChange={(e) => setForm({ ...form, followUpDate: e.target.value })} />
          </FormField>
          <FormField label="Project Description" className="sm:col-span-2">
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Brief summary of client requirements..." />
          </FormField>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Lead</Button>
          </div>
        </form>
      </FormModal>
    </div>
  );
}

// ==================== CLIENTS ====================

export function ClientsPage() {
  const navigate = useNavigate();
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const role = getRoleById(useUIStore((s) => s.activeRoleId));
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    companyName: '',
    category: 'SME',
    industry: 'Technology',
    primaryContactName: '',
    email: '',
    phonePlaceholder: '+91 94XXX XXXXX',
    city: 'Coimbatore',
    paymentTermsDays: '15',
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.companyName.trim()) return toast.error('Company name is required.');
    const now = new Date().toISOString();
    const ref = await nextRef('LEO-CLI');
    const id = generateId();
    await db.clients.add({
      id,
      ref,
      companyName: form.companyName.trim(),
      displayName: form.companyName.trim(),
      category: form.category,
      industry: form.industry,
      primaryContactName: form.primaryContactName || 'Primary Contact',
      phonePlaceholder: form.phonePlaceholder,
      email: form.email || 'client.demo@example.com',
      billingAddress: `${form.city}, India (Fictional Demo Address)`,
      city: form.city,
      country: 'India',
      paymentTermsDays: Number(form.paymentTermsDays) || 15,
      preferredComm: 'Email',
      status: 'Active',
      createdAt: now,
      updatedAt: now,
    });
    await logActivity({
      userName: role.userName,
      module: 'Clients',
      action: 'Create',
      recordRef: ref,
      targetRoute: `/clients/${id}`,
      description: `Registered client ${ref} — ${form.companyName}.`,
    });
    toast.success(`Client ${ref} registered.`);
    setModalOpen(false);
    setForm((f) => ({ ...f, companyName: '', primaryContactName: '', email: '' }));
  };

  const columns: ColumnDef<Client, unknown>[] = [
    { accessorKey: 'ref', header: 'Client ID', cell: ({ row }) => <span className="font-mono text-xs font-medium">{row.original.ref}</span> },
    {
      accessorKey: 'companyName',
      header: 'Company Name',
      cell: ({ row }) => (
        <div>
          <div className="font-medium text-foreground">{row.original.companyName}</div>
          <div className="text-xs text-muted-foreground">{row.original.industry} • {row.original.city}</div>
        </div>
      ),
    },
    { accessorKey: 'category', header: 'Category', cell: ({ row }) => <span className="text-xs">{row.original.category}</span> },
    { accessorKey: 'primaryContactName', header: 'Primary Contact', cell: ({ row }) => <span className="text-xs">{row.original.primaryContactName}</span> },
    {
      id: 'projects',
      header: 'Projects',
      cell: ({ row }) => <span className="tabular-nums text-xs font-medium">{projects.filter((p) => p.clientId === row.original.id).length}</span>,
    },
    {
      id: 'invoiced',
      header: 'Invoiced',
      cell: ({ row }) => {
        const total = invoices
          .filter((i) => i.clientId === row.original.id && i.status !== 'Voided' && i.status !== 'Draft')
          .reduce((s, i) => s + i.totalPaise, 0);
        return <span className="tabular-nums font-medium">{formatINR(total)}</span>;
      },
    },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Clients"
        description="Central directory of client accounts with linked contacts, projects, contracts, support tickets, and financial summaries."
        actions={<Button onClick={() => setModalOpen(true)}><Plus className="h-4 w-4" /> Register Client</Button>}
      />
      <DataTable
        data={clients}
        columns={columns}
        searchPlaceholder="Search client name, ID, city..."
        onRowClick={(row) => navigate(`/clients/${row.id}`)}
        exportTitle="LEO TechFlow — Clients Directory"
        exportFilename="leo-clients"
        exportColumns={[
          { header: 'Client ID', accessor: (r) => r.ref },
          { header: 'Company', accessor: (r) => r.companyName },
          { header: 'Category', accessor: (r) => r.category },
          { header: 'Industry', accessor: (r) => r.industry },
          { header: 'City', accessor: (r) => r.city },
          { header: 'Status', accessor: (r) => r.status },
        ]}
      />
      <FormModal open={modalOpen} onOpenChange={setModalOpen} title="Register Client Account">
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <FormField label="Company Name" required className="sm:col-span-2">
            <Input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
          </FormField>
          <FormField label="Category">
            <NativeSelect value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {['Small Business', 'SME', 'Startup', 'Enterprise', 'Educational Institution', 'Healthcare Business', 'E-Commerce Company', 'Professional Services Firm', 'International Client'].map((c) => <option key={c} value={c}>{c}</option>)}
            </NativeSelect>
          </FormField>
          <FormField label="Industry">
            <Input value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
          </FormField>
          <FormField label="Primary Contact">
            <Input value={form.primaryContactName} onChange={(e) => setForm({ ...form, primaryContactName: e.target.value })} />
          </FormField>
          <FormField label="Email">
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </FormField>
          <FormField label="City">
            <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </FormField>
          <FormField label="Payment Terms (Days)">
            <Input type="number" value={form.paymentTermsDays} onChange={(e) => setForm({ ...form, paymentTermsDays: e.target.value })} />
          </FormField>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Register Client</Button>
          </div>
        </form>
      </FormModal>
    </div>
  );
}

// ==================== CLIENT DETAIL ====================

export function ClientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');

  const data = useLiveQuery(async () => {
    if (!id) return null;
    const client = await db.clients.get(id);
    if (!client) return null;
    const [contacts, projects, proposals, contracts, tickets, invoices, payments] = await Promise.all([
      db.clientContacts.where('clientId').equals(id).toArray(),
      db.projects.where('clientId').equals(id).toArray(),
      db.proposals.where('clientId').equals(id).toArray(),
      db.contracts.where('clientId').equals(id).toArray(),
      db.supportTickets.where('clientId').equals(id).toArray(),
      db.invoices.where('clientId').equals(id).toArray(),
      db.customerPayments.where('clientId').equals(id).toArray(),
    ]);
    return { client, contacts, projects, proposals, contracts, tickets, invoices, payments };
  }, [id]);

  if (data === null) {
    return (
      <div className="py-16 text-center">
        <p className="text-sm text-muted-foreground">Client record not found.</p>
        <Button variant="outline" className="mt-3" onClick={() => navigate('/clients')}>Back to Clients</Button>
      </div>
    );
  }
  if (!data) return <div className="py-16 text-center text-sm text-muted-foreground">Loading client workspace...</div>;

  const { client, contacts, projects, proposals, contracts, tickets, invoices, payments } = data;
  const totalInvoiced = invoices.filter((i) => i.status !== 'Voided' && i.status !== 'Draft').reduce((s, i) => s + i.totalPaise, 0);
  const totalPaid = invoices.filter((i) => i.status !== 'Voided' && i.status !== 'Draft').reduce((s, i) => s + i.paidPaise, 0);

  const tabs = [
    ['overview', 'Overview'],
    ['contacts', `Contacts (${contacts.length})`],
    ['projects', `Projects (${projects.length})`],
    ['commercial', `Proposals & Contracts (${proposals.length + contracts.length})`],
    ['support', `Support Tickets (${tickets.length})`],
    ['finance', `Invoices & Payments (${invoices.length})`],
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Link to="/clients" className="inline-flex items-center gap-1 hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5" /> Clients
        </Link>
        <span>/</span>
        <span className="font-mono">{client.ref}</span>
      </div>

      <PageHeader
        title={client.companyName}
        badge={<StatusBadge status={client.status} />}
        description={`${client.category} • ${client.industry} • ${client.city}, ${client.country}`}
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
        <StatCard label="Active Projects" value={projects.length} icon={Building2} accent="indigo" />
        <StatCard label="Total Invoiced" value={formatINR(totalInvoiced)} icon={FileText} accent="blue" />
        <StatCard label="Total Collected" value={formatINR(totalPaid)} icon={CheckCircle2} accent="emerald" />
        <StatCard label="Outstanding Balance" value={formatINR(Math.max(0, totalInvoiced - totalPaid))} icon={FileSignature} accent="rose" />
      </div>

      <div className="flex flex-wrap gap-1 border-b border-border pb-2">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              tab === key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <Card>
          <CardHeader><CardTitle>Account Summary</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            <div><span className="text-xs text-muted-foreground block">Client ID</span><span className="font-mono">{client.ref}</span></div>
            <div><span className="text-xs text-muted-foreground block">Primary Contact</span>{client.primaryContactName}</div>
            <div><span className="text-xs text-muted-foreground block">Email</span>{client.email}</div>
            <div><span className="text-xs text-muted-foreground block">Phone Placeholder</span>{client.phonePlaceholder}</div>
            <div><span className="text-xs text-muted-foreground block">Payment Terms</span>Net {client.paymentTermsDays} days</div>
            <div><span className="text-xs text-muted-foreground block">Sample Tax Ref</span><span className="font-mono text-xs">{client.sampleTaxRef ?? '—'}</span></div>
            <div className="sm:col-span-2 lg:col-span-3"><span className="text-xs text-muted-foreground block">Billing Address</span>{client.billingAddress}</div>
          </CardContent>
        </Card>
      )}

      {tab === 'contacts' && (
        <Card>
          <CardHeader><CardTitle>Authorized Business Contacts</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {contacts.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3">
                <div>
                  <div className="font-medium text-sm">{c.name} {c.isPrimary && <span className="ml-1 text-[10px] rounded bg-accent px-1.5 py-0.5 text-accent-foreground">Primary</span>}</div>
                  <div className="text-xs text-muted-foreground">{c.designation} • {c.role} • {c.email}</div>
                </div>
                <div className="text-xs text-muted-foreground">{c.canApprove ? 'Authorized Approver' : 'Coordinator'}</div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {tab === 'projects' && (
        <Card>
          <CardHeader><CardTitle>Linked Software Projects</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {projects.length === 0 && <p className="text-xs text-muted-foreground">No projects linked yet.</p>}
            {projects.map((p) => (
              <Link key={p.id} to={`/projects/${p.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3 hover:bg-accent/40 transition-colors">
                <div>
                  <div className="font-medium text-sm">{p.name}</div>
                  <div className="text-xs text-muted-foreground font-mono">{p.ref} • {p.commercialModel} • Due {formatDate(p.targetEndDate)}</div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-medium tabular-nums text-sm">{formatINR(p.originalBudgetPaise)}</span>
                  <StatusBadge status={p.status} />
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}

      {tab === 'commercial' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader><CardTitle>Proposals</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {proposals.map((p) => (
                <div key={p.id} className="flex items-center justify-between border border-border rounded-md p-2.5 text-xs">
                  <div><div className="font-medium">{p.title}</div><div className="text-muted-foreground font-mono">{p.ref}</div></div>
                  <div className="flex items-center gap-2"><span className="font-medium tabular-nums">{formatINR(p.totalPaise)}</span><StatusBadge status={p.status} showIcon={false} /></div>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Contracts & SOW</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {contracts.map((c) => (
                <div key={c.id} className="flex items-center justify-between border border-border rounded-md p-2.5 text-xs">
                  <div><div className="font-medium">{c.title}</div><div className="text-muted-foreground font-mono">{c.ref} • Ends {formatDate(c.endDate)}</div></div>
                  <div className="flex items-center gap-2"><span className="font-medium tabular-nums">{formatINR(c.valuePaise)}</span><StatusBadge status={c.status} showIcon={false} /></div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'support' && (
        <Card>
          <CardHeader><CardTitle>Support Tickets</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {tickets.map((t) => (
              <div key={t.id} className="flex items-center justify-between border border-border rounded-md p-2.5 text-xs">
                <div><div className="font-medium">{t.title}</div><div className="text-muted-foreground font-mono">{t.ref} • {t.priority}</div></div>
                <StatusBadge status={t.status} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {tab === 'finance' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader><CardTitle>Invoices</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {invoices.map((i) => (
                <div key={i.id} className="flex items-center justify-between border border-border rounded-md p-2.5 text-xs">
                  <div><div className="font-mono font-medium">{i.ref}</div><div className="text-muted-foreground">{i.category} • Due {formatDate(i.dueDate)}</div></div>
                  <div className="flex items-center gap-2"><span className="font-medium tabular-nums">{formatINR(i.totalPaise)}</span><StatusBadge status={i.status} showIcon={false} /></div>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Recorded Payments</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between border border-border rounded-md p-2.5 text-xs">
                  <div><div className="font-mono font-medium">{p.ref}</div><div className="text-muted-foreground">{p.method} • {formatDate(p.paymentDate)}</div></div>
                  <span className="font-medium tabular-nums text-emerald-700 dark:text-emerald-300">{formatINR(p.amountPaise)}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

// ==================== CLIENT CONTACTS ====================

export function ClientContactsPage() {
  const contacts = useLiveQuery(() => db.clientContacts.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.companyName])), [clients]);

  const columns: ColumnDef<ClientContact, unknown>[] = [
    { accessorKey: 'name', header: 'Contact Name', cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
    { id: 'client', header: 'Client', cell: ({ row }) => <span className="text-xs">{clientMap.get(row.original.clientId) ?? '—'}</span> },
    { accessorKey: 'role', header: 'Role', cell: ({ row }) => <span className="text-xs">{row.original.role}</span> },
    { accessorKey: 'designation', header: 'Designation', cell: ({ row }) => <span className="text-xs text-muted-foreground">{row.original.designation}</span> },
    { accessorKey: 'email', header: 'Email', cell: ({ row }) => <span className="text-xs font-mono">{row.original.email}</span> },
    { accessorKey: 'canApprove', header: 'Approver', cell: ({ row }) => <StatusBadge status={row.original.canApprove ? 'Approved' : 'Inactive'} showIcon={false} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Client Contacts" description="Authorized client stakeholders, project sponsors, and deliverable approvers." />
      <DataTable data={contacts} columns={columns} searchPlaceholder="Search contacts, roles, emails..." />
    </div>
  );
}

// ==================== SALES PIPELINE ====================

const PIPELINE_STAGES: Lead['pipelineStage'][] = [
  'New Opportunity',
  'Discovery',
  'Requirements Recorded',
  'Proposal Under Preparation',
  'Proposal Issued',
  'Negotiation',
  'Won',
  'Lost',
];

export function SalesPipelinePage() {
  const leads = useLiveQuery(() => db.leads.toArray(), []) ?? [];
  const openLeads = leads.filter((l) => l.pipelineStage !== 'Won' && l.pipelineStage !== 'Lost');
  const totalOpenValue = openLeads.reduce((s, l) => s + l.estimatedBudgetPaise, 0);
  const weightedValue = openLeads.reduce((s, l) => s + Math.round((l.estimatedBudgetPaise * l.probabilityPercent) / 100), 0);

  const moveStage = async (leadId: string, stage: Lead['pipelineStage']) => {
    await db.leads.update(leadId, {
      pipelineStage: stage,
      status: stage === 'Won' ? 'Won' : stage === 'Lost' ? 'Lost' : stage === 'Negotiation' ? 'Negotiation' : 'Qualified',
      updatedAt: new Date().toISOString(),
    });
    toast.success(`Moved opportunity to ${stage}`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sales Pipeline"
        description="Illustrative opportunity stages with form-based stage transitions. Probability-weighted pipeline values are estimates, distinct from invoiced revenue."
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <StatCard label="Open Pipeline Value" value={formatCompactINR(totalOpenValue)} sublabel={`${openLeads.length} active opportunities`} icon={FileText} accent="indigo" />
        <StatCard label="Weighted Estimate" value={formatCompactINR(weightedValue)} sublabel="Illustrative probability-weighted" icon={CheckCircle2} accent="violet" />
        <StatCard label="Won Opportunities" value={leads.filter((l) => l.pipelineStage === 'Won').length} sublabel={`of ${leads.length} total leads`} icon={Building2} accent="emerald" />
      </div>

      <div className="flex gap-3 overflow-x-auto pb-3">
        {PIPELINE_STAGES.map((stage) => {
          const items = leads.filter((l) => l.pipelineStage === stage);
          const stageSum = items.reduce((s, l) => s + l.estimatedBudgetPaise, 0);
          return (
            <div key={stage} className="w-[270px] shrink-0 rounded-[10px] border border-border bg-surface-secondary/50 p-2.5">
              <div className="flex items-center justify-between mb-2 px-1">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-foreground truncate">{stage}</div>
                  <div className="text-[11px] text-muted-foreground tabular-nums">{formatCompactINR(stageSum)}</div>
                </div>
                <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold tabular-nums">{items.length}</span>
              </div>
              <div className="space-y-2 max-h-[520px] overflow-y-auto pr-0.5">
                {items.map((lead) => (
                  <div key={lead.id} className="rounded-md border border-border bg-card p-2.5 shadow-sm space-y-1.5">
                    <div className="text-[10.5px] font-mono text-muted-foreground">{lead.ref}</div>
                    <div className="text-[12.5px] font-medium text-foreground leading-snug">{lead.companyName}</div>
                    <div className="text-[11px] text-muted-foreground">{lead.serviceCategory}</div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-semibold tabular-nums text-primary">{formatINR(lead.estimatedBudgetPaise)}</span>
                      <span className="text-[10.5px] text-muted-foreground tabular-nums">{lead.probabilityPercent}% prob.</span>
                    </div>
                    <NativeSelect
                      value={lead.pipelineStage}
                      onChange={(e) => moveStage(lead.id, e.target.value as Lead['pipelineStage'])}
                      className="h-7 text-[11px]"
                      aria-label={`Change stage for ${lead.companyName}`}
                    >
                      {PIPELINE_STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </NativeSelect>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ==================== PROPOSALS & QUOTATIONS ====================

export function ProposalsPage() {
  const proposals = useLiveQuery(() => db.proposals.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.companyName])), [clients]);
  const [previewProposal, setPreviewProposal] = useState<Proposal | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    clientId: '',
    serviceCategory: SERVICE_CATEGORIES[2] as string,
    commercialModel: COMMERCIAL_MODELS[0] as string,
    amountRupees: '320000',
    taxRatePercent: '18',
    objectives: '',
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return toast.error('Proposal title is required.');
    const ref = await nextRef('LEO-PRP');
    const now = new Date().toISOString();
    const ratePaise = rupeesToPaise(Number(form.amountRupees) || 0);
    const items = [{ id: generateId(), description: `${form.serviceCategory} Delivery Scope`, quantity: 1, unitRatePaise: ratePaise }];
    const totals = calculateProposalTotals(items, 0, Number(form.taxRatePercent) || 18);
    await db.proposals.add({
      id: generateId(),
      ref,
      title: form.title.trim(),
      clientId: form.clientId || clients[0]?.id,
      serviceCategory: form.serviceCategory,
      objectives: form.objectives || 'Deliver agreed software project scope.',
      scopeSummary: 'Discovery, UI/UX, development, QA verification, and handover.',
      deliverables: ['Requirement Spec', 'UI Screens', 'Working Demo', 'QA Summary', 'Handover Docs'],
      assumptions: 'Timely client review within 3 business days.',
      exclusions: 'Third-party hosting & external licences.',
      estimatedTimeline: '10–12 Weeks',
      commercialModel: form.commercialModel,
      items,
      discountPaise: 0,
      taxRatePercent: Number(form.taxRatePercent) || 18,
      subtotalPaise: totals.subtotalPaise,
      taxPaise: totals.taxPaise,
      totalPaise: totals.totalPaise,
      paymentTerms: '20% Confirmation, 30% Design, 30% Dev, 20% Handover',
      validUntil: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      revision: 1,
      status: 'Draft',
      createdAt: now,
      updatedAt: now,
    });
    toast.success(`Proposal ${ref} created.`);
    setCreateOpen(false);
    setForm((f) => ({ ...f, title: '', objectives: '' }));
  };

  const columns: ColumnDef<Proposal, unknown>[] = [
    { accessorKey: 'ref', header: 'Proposal #', cell: ({ row }) => <span className="font-mono text-xs font-medium">{row.original.ref}</span> },
    {
      accessorKey: 'title',
      header: 'Proposal',
      cell: ({ row }) => (
        <div>
          <div className="font-medium">{row.original.title}</div>
          <div className="text-xs text-muted-foreground">{row.original.clientId ? clientMap.get(row.original.clientId) : 'Unassigned'}</div>
        </div>
      ),
    },
    { accessorKey: 'commercialModel', header: 'Model', cell: ({ row }) => <span className="text-xs">{row.original.commercialModel}</span> },
    { accessorKey: 'totalPaise', header: 'Total (incl. Demo Tax)', cell: ({ row }) => <span className="font-semibold tabular-nums">{formatINR(row.original.totalPaise)}</span> },
    { accessorKey: 'validUntil', header: 'Valid Until', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.validUntil)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Document',
      cell: ({ row }) => (
        <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); setPreviewProposal(row.original); }}>
          <Printer className="h-3.5 w-3.5" /> A4 Preview
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Proposals & Quotations"
        description="Build commercial IT proposals with branded A4 document preview, demo GST calculation, and contract conversion."
        actions={<Button onClick={() => setCreateOpen(true)}><Plus className="h-4 w-4" /> Create Proposal</Button>}
      />
      <DataTable data={proposals} columns={columns} searchPlaceholder="Search proposals..." />

      <FormModal open={createOpen} onOpenChange={setCreateOpen} title="Create IT Service Proposal">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <FormField label="Proposal Title" required>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Inventory Portal Redesign" />
          </FormField>
          <FormField label="Client">
            <NativeSelect value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.companyName}</option>)}
            </NativeSelect>
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Service Category">
              <NativeSelect value={form.serviceCategory} onChange={(e) => setForm({ ...form, serviceCategory: e.target.value })}>
                {SERVICE_CATEGORIES.map((s) => <option key={s} value={s}>{s}</option>)}
              </NativeSelect>
            </FormField>
            <FormField label="Commercial Model">
              <NativeSelect value={form.commercialModel} onChange={(e) => setForm({ ...form, commercialModel: e.target.value })}>
                {COMMERCIAL_MODELS.map((s) => <option key={s} value={s}>{s}</option>)}
              </NativeSelect>
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Base Amount (INR)">
              <Input type="number" value={form.amountRupees} onChange={(e) => setForm({ ...form, amountRupees: e.target.value })} />
            </FormField>
            <FormField label="Demo Tax Rate (%)">
              <Input type="number" value={form.taxRatePercent} onChange={(e) => setForm({ ...form, taxRatePercent: e.target.value })} />
            </FormField>
          </div>
          <FormField label="Objectives">
            <Textarea value={form.objectives} onChange={(e) => setForm({ ...form, objectives: e.target.value })} />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Save Proposal</Button>
          </div>
        </form>
      </FormModal>

      <FormModal open={!!previewProposal} onOpenChange={(o) => !o && setPreviewProposal(null)} title="Branded A4 Proposal Preview" size="xl">
        {previewProposal && (
          <div className="space-y-5">
            <div className="flex justify-end no-print">
              <Button size="sm" onClick={() => window.print()}><Printer className="h-3.5 w-3.5" /> Print / Save PDF</Button>
            </div>
            <div className="print-area rounded-lg border border-border bg-white text-slate-900 p-8 space-y-6">
              <div className="flex items-start justify-between border-b border-slate-200 pb-5">
                <BrandLogo size="lg" showText subtitle={BRAND.fullName} />
                <div className="text-right text-xs text-slate-600">
                  <div className="font-mono font-semibold text-sm text-slate-900">{previewProposal.ref}</div>
                  <div>Valid Until: {formatDate(previewProposal.validUntil)}</div>
                  <div className="mt-1 inline-block rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                    DEMONSTRATION PROPOSAL
                  </div>
                </div>
              </div>
              <div>
                <h2 className="text-xl font-heading font-semibold text-slate-900">{previewProposal.title}</h2>
                <p className="text-xs text-slate-600 mt-1">
                  Prepared for: <strong>{previewProposal.clientId ? clientMap.get(previewProposal.clientId) : 'Client'}</strong> • Model: {previewProposal.commercialModel}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <h4 className="font-semibold text-slate-900 mb-1">Business Objectives</h4>
                  <p className="text-slate-600 leading-relaxed">{previewProposal.objectives}</p>
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900 mb-1">Deliverables</h4>
                  <ul className="list-disc pl-4 text-slate-600 space-y-0.5">
                    {previewProposal.deliverables.map((d) => <li key={d}>{d}</li>)}
                  </ul>
                </div>
              </div>
              <table className="w-full text-xs border border-slate-200">
                <thead className="bg-slate-100 text-slate-700">
                  <tr>
                    <th className="text-left p-2 border-b">Description</th>
                    <th className="text-right p-2 border-b">Qty</th>
                    <th className="text-right p-2 border-b">Rate</th>
                    <th className="text-right p-2 border-b">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {previewProposal.items.map((item) => (
                    <tr key={item.id} className="border-b border-slate-100">
                      <td className="p-2">{item.description}</td>
                      <td className="p-2 text-right tabular-nums">{item.quantity}</td>
                      <td className="p-2 text-right tabular-nums">{formatINR(item.unitRatePaise)}</td>
                      <td className="p-2 text-right tabular-nums">{formatINR(item.quantity * item.unitRatePaise)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex justify-end">
                <div className="w-64 text-xs space-y-1">
                  <div className="flex justify-between"><span>Subtotal</span><span className="tabular-nums">{formatINR(previewProposal.subtotalPaise)}</span></div>
                  <div className="flex justify-between"><span>Demo Tax ({previewProposal.taxRatePercent}%)</span><span className="tabular-nums">{formatINR(previewProposal.taxPaise)}</span></div>
                  <div className="flex justify-between font-bold text-sm border-t pt-1"><span>Total</span><span className="tabular-nums">{formatINR(previewProposal.totalPaise)}</span></div>
                </div>
              </div>
              <div className="text-[11px] text-slate-500 border-t border-slate-200 pt-3 flex items-center justify-between">
                <span>Fictional demonstration proposal — not a legally binding quotation.</span>
                <DeveloperCredit />
              </div>
            </div>
          </div>
        )}
      </FormModal>
    </div>
  );
}

// ==================== CONTRACTS & SOW ====================

export function ContractsPage() {
  const contracts = useLiveQuery(() => db.contracts.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.companyName])), [clients]);

  const columns: ColumnDef<Contract, unknown>[] = [
    { accessorKey: 'ref', header: 'Contract Ref', cell: ({ row }) => <span className="font-mono text-xs font-medium">{row.original.ref}</span> },
    {
      accessorKey: 'title',
      header: 'Agreement',
      cell: ({ row }) => (
        <div>
          <div className="font-medium">{row.original.title}</div>
          <div className="text-xs text-muted-foreground">{clientMap.get(row.original.clientId) ?? '—'} • {row.original.agreementType}</div>
        </div>
      ),
    },
    { accessorKey: 'commercialModel', header: 'Model', cell: ({ row }) => <span className="text-xs">{row.original.commercialModel}</span> },
    { accessorKey: 'valuePaise', header: 'Value', cell: ({ row }) => <span className="font-semibold tabular-nums">{formatINR(row.original.valuePaise)}</span> },
    { accessorKey: 'endDate', header: 'End Date', cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.endDate)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Contracts & Statements of Work"
        description="Administrative agreement registry with recorded acceptance states and preserved scope references. No e-signature service connected."
      />
      <DataTable
        data={contracts}
        columns={columns}
        searchPlaceholder="Search contracts..."
        exportTitle="Contracts & SOW"
        exportFilename="leo-contracts"
        exportColumns={[
          { header: 'Ref', accessor: (r) => r.ref },
          { header: 'Title', accessor: (r) => r.title },
          { header: 'Client', accessor: (r) => clientMap.get(r.clientId) ?? '' },
          { header: 'Value (INR)', accessor: (r) => r.valuePaise / 100 },
          { header: 'Status', accessor: (r) => r.status },
        ]}
      />
    </div>
  );
}
