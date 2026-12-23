import Dexie, { type Table } from 'dexie';
import type {
  ActivityLog,
  ApplicationSettings,
  Asset,
  AssetAssignment,
  AttendanceRecord,
  Branch,
  Bug,
  Candidate,
  ChangeRequest,
  Client,
  ClientApproval,
  ClientContact,
  Contract,
  CustomerPayment,
  Department,
  DocumentRecord,
  Employee,
  EmployeeSkill,
  Epic,
  Holiday,
  Invoice,
  JobOpening,
  Lead,
  LeaveRequest,
  LeaveType,
  MaintenanceContract,
  NotificationItem,
  NumberSequence,
  OffboardingRecord,
  OnboardingRecord,
  PayrollRecord,
  PerformanceReview,
  Project,
  ProjectMilestone,
  ProjectRequirement,
  ProjectRisk,
  Proposal,
  RecurringService,
  Reimbursement,
  Release,
  ResourceAllocation,
  SLAPlan,
  SoftwareSubscription,
  Sprint,
  SupportTicket,
  SupportWorkOrder,
  Task,
  TaskComment,
  Team,
  TechnicalDocument,
  TestCase,
  TestRun,
  TimesheetEntry,
  Vendor,
  VendorExpense,
  VendorPayment,
} from '@/types/entities';
import { formatRefNumber, generateId } from '@/utils/id';

export class LeoTechFlowDB extends Dexie {
  branches!: Table<Branch, string>;
  departments!: Table<Department, string>;
  teams!: Table<Team, string>;
  employees!: Table<Employee, string>;
  employeeSkills!: Table<EmployeeSkill, string>;
  holidays!: Table<Holiday, string>;
  attendance!: Table<AttendanceRecord, string>;
  leaveTypes!: Table<LeaveType, string>;
  leaveRequests!: Table<LeaveRequest, string>;
  performanceReviews!: Table<PerformanceReview, string>;
  payrollRecords!: Table<PayrollRecord, string>;
  jobOpenings!: Table<JobOpening, string>;
  candidates!: Table<Candidate, string>;
  onboardingRecords!: Table<OnboardingRecord, string>;
  offboardingRecords!: Table<OffboardingRecord, string>;

  clients!: Table<Client, string>;
  clientContacts!: Table<ClientContact, string>;
  leads!: Table<Lead, string>;
  proposals!: Table<Proposal, string>;
  contracts!: Table<Contract, string>;

  projects!: Table<Project, string>;
  milestones!: Table<ProjectMilestone, string>;
  requirements!: Table<ProjectRequirement, string>;
  changeRequests!: Table<ChangeRequest, string>;
  risks!: Table<ProjectRisk, string>;
  clientApprovals!: Table<ClientApproval, string>;

  epics!: Table<Epic, string>;
  tasks!: Table<Task, string>;
  taskComments!: Table<TaskComment, string>;
  sprints!: Table<Sprint, string>;
  bugs!: Table<Bug, string>;
  testCases!: Table<TestCase, string>;
  testRuns!: Table<TestRun, string>;
  releases!: Table<Release, string>;
  technicalDocuments!: Table<TechnicalDocument, string>;

  resourceAllocations!: Table<ResourceAllocation, string>;
  timesheets!: Table<TimesheetEntry, string>;

  slaPlans!: Table<SLAPlan, string>;
  supportTickets!: Table<SupportTicket, string>;
  supportWorkOrders!: Table<SupportWorkOrder, string>;
  maintenanceContracts!: Table<MaintenanceContract, string>;
  recurringServices!: Table<RecurringService, string>;

  assets!: Table<Asset, string>;
  assetAssignments!: Table<AssetAssignment, string>;
  softwareSubscriptions!: Table<SoftwareSubscription, string>;
  vendors!: Table<Vendor, string>;

  invoices!: Table<Invoice, string>;
  customerPayments!: Table<CustomerPayment, string>;
  reimbursements!: Table<Reimbursement, string>;
  vendorExpenses!: Table<VendorExpense, string>;
  vendorPayments!: Table<VendorPayment, string>;

  documents!: Table<DocumentRecord, string>;
  notifications!: Table<NotificationItem, string>;
  activityLogs!: Table<ActivityLog, string>;
  sequences!: Table<NumberSequence, string>;
  settings!: Table<ApplicationSettings, string>;

  constructor() {
    super('leo-techflow-erp-db');
    this.version(1).stores({
      branches: 'id, code, status',
      departments: 'id, code, status',
      teams: 'id, ref, departmentId, branchId, status',
      employees: 'id, &ref, departmentId, branchId, status, fullName',
      employeeSkills: 'id, employeeId, category, level',
      holidays: 'id, date, branchId, status',
      attendance: 'id, employeeId, date, status, approvalStatus',
      leaveTypes: 'id, code, status',
      leaveRequests: 'id, &ref, employeeId, leaveTypeId, startDate, status',
      performanceReviews: 'id, employeeId, reviewPeriod, status',
      payrollRecords: 'id, &ref, employeeId, payPeriod, status',
      jobOpenings: 'id, ref, departmentId, status',
      candidates: 'id, ref, jobOpeningId, status',
      onboardingRecords: 'id, employeeId, status',
      offboardingRecords: 'id, employeeId, status',

      clients: 'id, &ref, companyName, status, accountManagerId',
      clientContacts: 'id, clientId, role, isPrimary',
      leads: 'id, &ref, status, pipelineStage, assignedExecutiveId, convertedClientId',
      proposals: 'id, &ref, clientId, leadId, status',
      contracts: 'id, &ref, clientId, proposalId, status, endDate',

      projects: 'id, &ref, clientId, branchId, departmentId, managerId, status',
      milestones: 'id, projectId, dueDate, status, isBillingMilestone',
      requirements: 'id, &ref, projectId, status, priority',
      changeRequests: 'id, &ref, projectId, clientId, status',
      risks: 'id, projectId, type, impact, status',
      clientApprovals: 'id, projectId, clientId, status, dueDate',

      epics: 'id, &ref, projectId, status',
      tasks: 'id, &ref, projectId, sprintId, epicId, assigneeId, status, priority, dueDate',
      taskComments: 'id, taskId, createdAt',
      sprints: 'id, &ref, projectId, status, startDate, endDate',
      bugs: 'id, &ref, projectId, severity, status, assigneeId',
      testCases: 'id, &ref, projectId, requirementId, status',
      testRuns: 'id, &ref, projectId, releaseId, status',
      releases: 'id, &ref, projectId, status, plannedDate',
      technicalDocuments: 'id, projectId, category, status',

      resourceAllocations: 'id, employeeId, projectId, status, startDate, endDate',
      timesheets: 'id, &ref, employeeId, projectId, taskId, workDate, status, billable',

      slaPlans: 'id, priority, clientId',
      supportTickets: 'id, &ref, clientId, projectId, priority, status, assigneeId',
      supportWorkOrders: 'id, ref, clientId, ticketId, status',
      maintenanceContracts: 'id, ref, clientId, status, expiryDate',
      recurringServices: 'id, ref, clientId, status, nextBillingDate',

      assets: 'id, &ref, category, branchId, assignedEmployeeId, status',
      assetAssignments: 'id, assetId, employeeId, assignedDate, returnedDate',
      softwareSubscriptions: 'id, ref, category, status, renewalDate',
      vendors: 'id, ref, category, name',

      invoices: 'id, &ref, clientId, projectId, status, invoiceDate, dueDate, billingOccurrenceKey',
      customerPayments: 'id, &ref, clientId, paymentDate',
      reimbursements: 'id, ref, employeeId, projectId, status',
      vendorExpenses: 'id, &ref, vendorId, projectId, date, paymentStatus',
      vendorPayments: 'id, ref, vendorId, paymentDate',

      documents: 'id, category, relatedType, relatedId',
      notifications: 'id, &dedupeKey, category, read, severity, createdAt',
      activityLogs: 'id, timestamp, module, recordRef',
      sequences: '&key',
      settings: '&id',
    });
  }
}

export const db = new LeoTechFlowDB();

/**
 * Generates and persists the next unique sequential document reference (e.g. LEO-PRJ-0001).
 */
export async function nextRef(prefix: string): Promise<string> {
  return db.transaction('rw', db.sequences, async () => {
    const existing = await db.sequences.get(prefix);
    const nextValue = existing ? existing.nextValue : 1;
    await db.sequences.put({ key: prefix, nextValue: nextValue + 1 });
    return formatRefNumber(prefix, nextValue);
  });
}

/**
 * Records a local activity log entry.
 */
export async function logActivity(params: {
  userName: string;
  module: string;
  action: string;
  description: string;
  recordRef?: string;
  targetRoute?: string;
}): Promise<void> {
  const now = new Date().toISOString();
  await db.activityLogs.add({
    id: generateId(),
    timestamp: now,
    createdAt: now,
    updatedAt: now,
    ...params,
  });
}
