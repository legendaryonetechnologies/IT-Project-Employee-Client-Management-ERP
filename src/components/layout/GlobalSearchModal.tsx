import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { Search, ArrowRight, X } from 'lucide-react';
import { db } from '@/database/db';
import { useUIStore } from '@/stores/uiStore';
import { StatusBadge } from '@/components/common/StatusBadge';

interface SearchResult {
  id: string;
  category: string;
  title: string;
  subtitle: string;
  status?: string;
  route: string;
}

export function GlobalSearchModal() {
  const open = useUIStore((s) => s.globalSearchOpen);
  const setOpen = useUIStore((s) => s.setGlobalSearchOpen);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, setOpen]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults([]);
      return;
    }
    const q = query.trim().toLowerCase();
    if (!q) {
      setResults([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const [clients, leads, projects, tasks, bugs, employees, tickets, invoices, assets] =
          await Promise.all([
            db.clients.toArray(),
            db.leads.toArray(),
            db.projects.toArray(),
            db.tasks.toArray(),
            db.bugs.toArray(),
            db.employees.toArray(),
            db.supportTickets.toArray(),
            db.invoices.toArray(),
            db.assets.toArray(),
          ]);

        const out: SearchResult[] = [];
        const match = (s?: string) => !!s && s.toLowerCase().includes(q);

        clients.filter((c) => match(c.companyName) || match(c.ref) || match(c.city)).slice(0, 5).forEach((c) => {
          out.push({ id: c.id, category: 'Clients', title: c.companyName, subtitle: `${c.ref} • ${c.city}`, status: c.status, route: `/clients/${c.id}` });
        });
        leads.filter((l) => match(l.companyName) || match(l.ref) || match(l.contactPerson)).slice(0, 4).forEach((l) => {
          out.push({ id: l.id, category: 'Leads', title: l.companyName, subtitle: `${l.ref} • ${l.serviceCategory}`, status: l.status, route: '/leads' });
        });
        projects.filter((p) => match(p.name) || match(p.ref)).slice(0, 6).forEach((p) => {
          out.push({ id: p.id, category: 'Projects', title: p.name, subtitle: `${p.ref} • ${p.methodology}`, status: p.status, route: `/projects/${p.id}` });
        });
        tasks.filter((t) => match(t.title) || match(t.ref)).slice(0, 6).forEach((t) => {
          out.push({ id: t.id, category: 'Tasks', title: t.title, subtitle: t.ref, status: t.status, route: '/tasks' });
        });
        bugs.filter((b) => match(b.title) || match(b.ref)).slice(0, 4).forEach((b) => {
          out.push({ id: b.id, category: 'Bugs', title: b.title, subtitle: `${b.ref} • ${b.severity}`, status: b.status, route: '/bugs' });
        });
        employees.filter((e) => match(e.fullName) || match(e.ref) || match(e.designation)).slice(0, 5).forEach((e) => {
          out.push({ id: e.id, category: 'Employees', title: e.fullName, subtitle: `${e.ref} • ${e.designation}`, status: e.status, route: `/employees/${e.id}` });
        });
        tickets.filter((t) => match(t.title) || match(t.ref)).slice(0, 4).forEach((t) => {
          out.push({ id: t.id, category: 'Support Tickets', title: t.title, subtitle: `${t.ref} • ${t.priority}`, status: t.status, route: '/support-tickets' });
        });
        invoices.filter((i) => match(i.ref) || match(i.category)).slice(0, 5).forEach((i) => {
          out.push({ id: i.id, category: 'Invoices', title: i.ref, subtitle: `${i.category} • ${i.invoiceDate}`, status: i.status, route: '/invoices' });
        });
        assets.filter((a) => match(a.name) || match(a.ref) || match(a.serialNumber)).slice(0, 4).forEach((a) => {
          out.push({ id: a.id, category: 'Assets', title: a.name, subtitle: `${a.ref} • ${a.category}`, status: a.status, route: '/assets' });
        });

        if (!cancelled) setResults(out);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 150);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, open]);

  const grouped = useMemo(() => {
    const map = new Map<string, SearchResult[]>();
    results.forEach((r) => {
      const list = map.get(r.category) ?? [];
      list.push(r);
      map.set(r.category, list);
    });
    return Array.from(map.entries());
  }, [results]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px]" />
        <Dialog.Content className="fixed left-1/2 top-[12%] z-50 w-[92vw] max-w-2xl -translate-x-1/2 rounded-[12px] border border-border bg-surface shadow-elevated overflow-hidden focus:outline-none">
          <div className="flex items-center gap-2 border-b border-border px-4 py-3">
            <Search className="h-4 w-4 text-muted-foreground shrink-0" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search clients, projects, tasks, employees, tickets, invoices, assets..."
              className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            <Dialog.Close asChild>
              <button type="button" className="p-1 text-muted-foreground hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>
          <div className="max-h-[60vh] overflow-y-auto p-2">
            {!query.trim() && (
              <div className="py-10 text-center text-xs text-muted-foreground">
                Type to search across all indexed LEO TechFlow records (e.g. <span className="font-mono">LEO-PRJ</span>, <span className="font-mono">Greenfield</span>, <span className="font-mono">Arjun</span>).
              </div>
            )}
            {query.trim() && loading && (
              <div className="py-8 text-center text-xs text-muted-foreground">Searching...</div>
            )}
            {query.trim() && !loading && grouped.length === 0 && (
              <div className="py-8 text-center text-xs text-muted-foreground">No records matched "{query}".</div>
            )}
            {grouped.map(([category, items]) => (
              <div key={category} className="mb-3 last:mb-0">
                <div className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {category}
                </div>
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      navigate(item.route);
                      setOpen(false);
                    }}
                    className="w-full flex items-center justify-between gap-3 rounded-md px-2.5 py-2 text-left hover:bg-accent transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-foreground truncate">{item.title}</div>
                      <div className="text-[11.5px] text-muted-foreground font-mono truncate">{item.subtitle}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {item.status && <StatusBadge status={item.status} showIcon={false} />}
                      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                    </div>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
