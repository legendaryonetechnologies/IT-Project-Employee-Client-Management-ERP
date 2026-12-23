export type RoleId =
  | 'administrator'
  | 'ceo'
  | 'bde'
  | 'project_manager'
  | 'team_lead'
  | 'developer'
  | 'designer'
  | 'qa_engineer'
  | 'hr_manager'
  | 'support_engineer'
  | 'finance_manager';

export type NavGroupId =
  | 'business_dev'
  | 'project_delivery'
  | 'software_dev'
  | 'workforce'
  | 'support'
  | 'assets'
  | 'finance'
  | 'bi'
  | 'system';

export interface RoleDefinition {
  id: RoleId;
  name: string;
  shortName: string;
  description: string;
  userName: string;
  userEmail: string;
  userTitle: string;
  allowedGroups: NavGroupId[];
  canApprove: boolean;
  canManageSettings: boolean;
  canManageFinance: boolean;
  canManageHR: boolean;
  canDeleteOrArchive: boolean;
}

export const ROLES: RoleDefinition[] = [
  {
    id: 'administrator',
    name: 'Administrator',
    shortName: 'Admin',
    description: 'Full simulated access across all modules, approvals, settings, and data management.',
    userName: 'Vikram Natarajan',
    userEmail: 'admin.demo@legendaryone.in',
    userTitle: 'System Administrator',
    allowedGroups: ['business_dev', 'project_delivery', 'software_dev', 'workforce', 'support', 'assets', 'finance', 'bi', 'system'],
    canApprove: true,
    canManageSettings: true,
    canManageFinance: true,
    canManageHR: true,
    canDeleteOrArchive: true,
  },
  {
    id: 'ceo',
    name: 'Chief Executive Officer',
    shortName: 'CEO',
    description: 'Executive visibility across portfolio health, revenue, workforce capacity, and profitability.',
    userName: 'Siddharth Menon',
    userEmail: 'ceo.demo@legendaryone.in',
    userTitle: 'Chief Executive Officer',
    allowedGroups: ['business_dev', 'project_delivery', 'software_dev', 'workforce', 'support', 'assets', 'finance', 'bi', 'system'],
    canApprove: true,
    canManageSettings: false,
    canManageFinance: true,
    canManageHR: false,
    canDeleteOrArchive: false,
  },
  {
    id: 'bde',
    name: 'Business Development Executive',
    shortName: 'BDE',
    description: 'Leads, clients, contacts, sales pipeline, proposals, and contracts.',
    userName: 'Harini Raj',
    userEmail: 'harini.demo@example.com',
    userTitle: 'Business Development Executive',
    allowedGroups: ['business_dev', 'project_delivery', 'bi', 'system'],
    canApprove: false,
    canManageSettings: false,
    canManageFinance: false,
    canManageHR: false,
    canDeleteOrArchive: false,
  },
  {
    id: 'project_manager',
    name: 'Project Manager',
    shortName: 'PM',
    description: 'Projects, milestones, tasks, resource allocation, client approvals, and risks.',
    userName: 'Arjun Kumar',
    userEmail: 'arjun.demo@example.com',
    userTitle: 'Senior Project Manager',
    allowedGroups: ['business_dev', 'project_delivery', 'software_dev', 'workforce', 'support', 'bi', 'system'],
    canApprove: true,
    canManageSettings: false,
    canManageFinance: false,
    canManageHR: false,
    canDeleteOrArchive: true,
  },
  {
    id: 'team_lead',
    name: 'Team Lead',
    shortName: 'TL',
    description: 'Backlog, sprint planning, task assignment, code review, and team workload.',
    userName: 'Karthik Raj',
    userEmail: 'karthik.demo@example.com',
    userTitle: 'Technical Team Lead',
    allowedGroups: ['project_delivery', 'software_dev', 'workforce', 'bi', 'system'],
    canApprove: true,
    canManageSettings: false,
    canManageFinance: false,
    canManageHR: false,
    canDeleteOrArchive: false,
  },
  {
    id: 'developer',
    name: 'Developer',
    shortName: 'Dev',
    description: 'Assigned tasks, sprint board, bug resolution, timesheets, and technical documentation.',
    userName: 'Priya Raman',
    userEmail: 'priya.demo@example.com',
    userTitle: 'Senior Frontend Developer',
    allowedGroups: ['project_delivery', 'software_dev', 'workforce', 'system'],
    canApprove: false,
    canManageSettings: false,
    canManageFinance: false,
    canManageHR: false,
    canDeleteOrArchive: false,
  },
  {
    id: 'designer',
    name: 'UI/UX Designer',
    shortName: 'Design',
    description: 'Design tasks, requirements, deliverables, reviews, and timesheets.',
    userName: 'Divya Suresh',
    userEmail: 'divya.demo@example.com',
    userTitle: 'Lead UI/UX Designer',
    allowedGroups: ['project_delivery', 'software_dev', 'workforce', 'system'],
    canApprove: false,
    canManageSettings: false,
    canManageFinance: false,
    canManageHR: false,
    canDeleteOrArchive: false,
  },
  {
    id: 'qa_engineer',
    name: 'Quality Assurance Engineer',
    shortName: 'QA',
    description: 'Test cases, test execution, bug tracking, and release readiness records.',
    userName: 'Meera Lakshmi',
    userEmail: 'meera.demo@example.com',
    userTitle: 'Senior QA Engineer',
    allowedGroups: ['project_delivery', 'software_dev', 'workforce', 'system'],
    canApprove: true,
    canManageSettings: false,
    canManageFinance: false,
    canManageHR: false,
    canDeleteOrArchive: false,
  },
  {
    id: 'hr_manager',
    name: 'Human Resource Manager',
    shortName: 'HR',
    description: 'Employees, attendance, leave, recruitment, onboarding, offboarding, and performance.',
    userName: 'Keerthana Ravi',
    userEmail: 'keerthana.demo@example.com',
    userTitle: 'HR Manager',
    allowedGroups: ['workforce', 'assets', 'bi', 'system'],
    canApprove: true,
    canManageSettings: false,
    canManageFinance: false,
    canManageHR: true,
    canDeleteOrArchive: true,
  },
  {
    id: 'support_engineer',
    name: 'Support Engineer',
    shortName: 'Support',
    description: 'Support tickets, work orders, SLA tracking, maintenance contracts, and renewals.',
    userName: 'Vishal Anand',
    userEmail: 'vishal.demo@example.com',
    userTitle: 'Senior Support Engineer',
    allowedGroups: ['support', 'assets', 'project_delivery', 'system'],
    canApprove: false,
    canManageSettings: false,
    canManageFinance: false,
    canManageHR: false,
    canDeleteOrArchive: false,
  },
  {
    id: 'finance_manager',
    name: 'Finance Manager',
    shortName: 'Finance',
    description: 'Invoices, payments, collections, payroll records, expenses, costing, and profitability.',
    userName: 'Anitha Murugan',
    userEmail: 'anitha.demo@example.com',
    userTitle: 'Finance Manager',
    allowedGroups: ['business_dev', 'finance', 'assets', 'bi', 'system'],
    canApprove: true,
    canManageSettings: false,
    canManageFinance: true,
    canManageHR: false,
    canDeleteOrArchive: true,
  },
];

export const getRoleById = (id: RoleId): RoleDefinition =>
  ROLES.find((r) => r.id === id) ?? ROLES[0];
