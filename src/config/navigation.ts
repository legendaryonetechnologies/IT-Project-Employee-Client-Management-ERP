import {
  Activity,
  Award,
  BarChart3,
  Bell,
  Briefcase,
  Bug,
  Building2,
  Calendar,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Coins,
  CreditCard,
  FileCheck2,
  FileCode2,
  FileSignature,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  FolderOpen,
  GitPullRequestDraft,
  HardDrive,
  Headphones,
  Info,
  Kanban,
  KeyRound,
  Layers,
  LayoutDashboard,
  ListTodo,
  Package,
  PlayCircle,
  Receipt,
  RefreshCw,
  Repeat,
  Rocket,
  Scale,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Store,
  Target,
  Timer,
  TrendingUp,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  UsersRound,
  Wallet,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import type { NavGroupId } from './roles';

export interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: LucideIcon;
  badgeKey?: 'leads' | 'tickets' | 'approvals' | 'invoices' | 'notifications' | 'blocked';
}

export interface NavGroup {
  id: NavGroupId;
  label: string;
  items: NavItem[];
  defaultOpen?: boolean;
}

export const NAVIGATION_GROUPS: NavGroup[] = [
  {
    id: 'business_dev',
    label: 'Business Development',
    defaultOpen: true,
    items: [
      { id: 'dashboard', label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { id: 'leads', label: 'Leads & Enquiries', path: '/leads', icon: Target, badgeKey: 'leads' },
      { id: 'clients', label: 'Clients', path: '/clients', icon: Building2 },
      { id: 'client-contacts', label: 'Client Contacts', path: '/client-contacts', icon: UsersRound },
      { id: 'sales-pipeline', label: 'Sales Pipeline', path: '/sales-pipeline', icon: TrendingUp },
      { id: 'proposals', label: 'Proposals & Quotations', path: '/proposals', icon: FileText },
      { id: 'contracts', label: 'Contracts & SOW', path: '/contracts', icon: FileSignature },
    ],
  },
  {
    id: 'project_delivery',
    label: 'Project Delivery',
    defaultOpen: true,
    items: [
      { id: 'portfolio', label: 'Project Portfolio', path: '/project-portfolio', icon: Briefcase },
      { id: 'projects', label: 'Projects', path: '/projects', icon: FolderKanban },
      { id: 'roadmap', label: 'Project Roadmap', path: '/roadmap', icon: CalendarClock },
      { id: 'milestones', label: 'Project Milestones', path: '/milestones', icon: CheckCircle2 },
      { id: 'requirements', label: 'Project Requirements', path: '/requirements', icon: ClipboardList },
      { id: 'change-requests', label: 'Change Requests', path: '/change-requests', icon: GitPullRequestDraft },
      { id: 'risks', label: 'Project Risks & Issues', path: '/risks', icon: ShieldAlert },
      { id: 'approvals', label: 'Client Approvals', path: '/client-approvals', icon: FileCheck2, badgeKey: 'approvals' },
    ],
  },
  {
    id: 'software_dev',
    label: 'Software Development',
    defaultOpen: false,
    items: [
      { id: 'tasks', label: 'Task Management', path: '/tasks', icon: ListTodo },
      { id: 'kanban', label: 'Kanban Board', path: '/kanban', icon: Kanban },
      { id: 'backlog', label: 'Product Backlog', path: '/backlog', icon: Layers },
      { id: 'sprint-planning', label: 'Sprint Planning', path: '/sprints', icon: Calendar },
      { id: 'sprint-dashboard', label: 'Sprint Dashboard', path: '/sprint-dashboard', icon: Timer },
      { id: 'bugs', label: 'Bug Tracking', path: '/bugs', icon: Bug, badgeKey: 'blocked' },
      { id: 'test-cases', label: 'Test Cases', path: '/test-cases', icon: ClipboardCheck },
      { id: 'test-execution', label: 'Test Execution', path: '/test-execution', icon: PlayCircle },
      { id: 'releases', label: 'Release Management', path: '/releases', icon: Rocket },
      { id: 'tech-docs', label: 'Technical Documentation', path: '/technical-documents', icon: FileCode2 },
    ],
  },
  {
    id: 'workforce',
    label: 'Employee & Resources',
    defaultOpen: false,
    items: [
      { id: 'employees', label: 'Employee Directory', path: '/employees', icon: Users },
      { id: 'departments', label: 'Departments & Teams', path: '/departments', icon: Building2 },
      { id: 'resources', label: 'Resource Allocation', path: '/resources', icon: UserCheck },
      { id: 'workload', label: 'Workload Planner', path: '/workload', icon: CalendarCheck },
      { id: 'skills', label: 'Skills & Competencies', path: '/skills', icon: Award },
      { id: 'attendance', label: 'Attendance', path: '/attendance', icon: Clock },
      { id: 'leave', label: 'Leave Management', path: '/leave', icon: Calendar },
      { id: 'timesheets', label: 'Timesheets', path: '/timesheets', icon: Timer },
      { id: 'holidays', label: 'Holidays', path: '/holidays', icon: CalendarClock },
      { id: 'performance', label: 'Performance Reviews', path: '/performance', icon: TrendingUp },
      { id: 'payroll', label: 'Payroll (Demo)', path: '/payroll', icon: Wallet },
      { id: 'recruitment', label: 'Recruitment', path: '/recruitment', icon: UserPlus },
      { id: 'onboarding', label: 'Employee Onboarding', path: '/onboarding', icon: UserCheck },
      { id: 'offboarding', label: 'Employee Offboarding', path: '/offboarding', icon: UserMinus },
    ],
  },
  {
    id: 'support',
    label: 'Client Support',
    defaultOpen: false,
    items: [
      { id: 'tickets', label: 'Support Tickets', path: '/support-tickets', icon: Headphones, badgeKey: 'tickets' },
      { id: 'sla', label: 'SLA Management', path: '/sla', icon: ShieldCheck },
      { id: 'work-orders', label: 'Support Work Orders', path: '/support-work-orders', icon: Wrench },
      { id: 'maintenance', label: 'Maintenance Contracts', path: '/maintenance-contracts', icon: FileSignature },
      { id: 'recurring-services', label: 'Recurring Services', path: '/recurring-services', icon: Repeat },
      { id: 'renewals', label: 'Renewal Management', path: '/renewals', icon: RefreshCw },
    ],
  },
  {
    id: 'assets',
    label: 'Company Assets',
    defaultOpen: false,
    items: [
      { id: 'assets', label: 'IT Asset Register', path: '/assets', icon: HardDrive },
      { id: 'asset-assignments', label: 'Asset Assignments', path: '/asset-assignments', icon: Package },
      { id: 'licences', label: 'Software Licences', path: '/software-licences', icon: KeyRound },
      { id: 'subscriptions', label: 'Software Subscriptions', path: '/subscriptions', icon: Repeat },
      { id: 'vendors', label: 'Vendors', path: '/vendors', icon: Store },
    ],
  },
  {
    id: 'finance',
    label: 'Finance',
    defaultOpen: false,
    items: [
      { id: 'invoices', label: 'Invoices', path: '/invoices', icon: Receipt, badgeKey: 'invoices' },
      { id: 'payments', label: 'Customer Payments', path: '/payments', icon: CreditCard },
      { id: 'collections', label: 'Outstanding Collections', path: '/collections', icon: Coins },
      { id: 'reimbursements', label: 'Employee Reimbursements', path: '/reimbursements', icon: Wallet },
      { id: 'expenses', label: 'Vendor Expenses', path: '/expenses', icon: FileSpreadsheet },
      { id: 'vendor-payments', label: 'Vendor Payments', path: '/vendor-payments', icon: CreditCard },
      { id: 'costing', label: 'Project Costing', path: '/project-costing', icon: Scale },
      { id: 'profitability', label: 'Project Profitability', path: '/profitability', icon: TrendingUp },
      { id: 'recurring-billing', label: 'Recurring Billing', path: '/recurring-billing', icon: Repeat },
    ],
  },
  {
    id: 'bi',
    label: 'Business Intelligence',
    defaultOpen: false,
    items: [
      { id: 'reports', label: 'Reports & Analytics', path: '/reports', icon: BarChart3 },
      { id: 'notifications', label: 'Notifications', path: '/notifications', icon: Bell, badgeKey: 'notifications' },
      { id: 'documents', label: 'Documents', path: '/documents', icon: FolderOpen },
      { id: 'activity', label: 'Activity History', path: '/activity', icon: Activity },
    ],
  },
  {
    id: 'system',
    label: 'System',
    defaultOpen: false,
    items: [
      { id: 'settings', label: 'Settings', path: '/settings', icon: Settings },
      { id: 'about', label: 'About LEO TechFlow', path: '/about', icon: Info },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = NAVIGATION_GROUPS.flatMap((g) => g.items);

export function findNavItemByPath(pathname: string): { group?: NavGroup; item?: NavItem } {
  for (const group of NAVIGATION_GROUPS) {
    for (const item of group.items) {
      if (pathname === item.path || pathname.startsWith(item.path + '/')) {
        return { group, item };
      }
    }
  }
  return {};
}
