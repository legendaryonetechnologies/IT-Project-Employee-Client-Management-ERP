export type ID = string;
export type ISODate = string; // YYYY-MM-DD or ISO timestamp

export interface BaseEntity {
  id: ID;
  createdAt: ISODate;
  updatedAt: ISODate;
  archived?: boolean;
}

export interface Branch extends BaseEntity {
  code: string;
  name: string;
  city: string;
  state: string;
  managerName: string;
  workingDays: number[]; // 0=Sun..6=Sat
  dailyMinutes: number;
  status: 'Active' | 'Inactive';
}

export interface Department extends BaseEntity {
  code: string;
  name: string;
  headEmployeeId?: ID;
  description: string;
  status: 'Active' | 'Inactive';
}

export interface Team extends BaseEntity {
  ref: string;
  name: string;
  departmentId: ID;
  branchId: ID;
  leadEmployeeId?: ID;
  memberIds: ID[];
  weeklyMinutes: number;
  supportedCategories: string[];
  status: 'Active' | 'Inactive';
  notes?: string;
}

export interface Employee extends BaseEntity {
  ref: string; // LEO-EMP-0001
  fullName: string;
  workEmail: string;
  phonePlaceholder: string;
  departmentId: ID;
  designation: string;
  managerId?: ID;
  branchId: ID;
  teamIds: ID[];
  joiningDate: ISODate;
  employmentType: 'Full-Time' | 'Part-Time' | 'Contract' | 'Intern' | 'Consultant';
  experienceYears: number;
  skills: string[];
  standardDailyMinutes: number;
  standardWeeklyMinutes: number;
  internalCostRatePaisePerHour: number;
  billingRatePaisePerHour: number;
  demoMonthlySalaryPaise: number;
  status: 'Active' | 'On Leave' | 'Notice Period' | 'Offboarded';
  notes?: string;
}

export interface EmployeeSkill extends BaseEntity {
  employeeId: ID;
  skillName: string;
  category: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced' | 'Specialist';
  yearsExperience: number;
  reviewStatus: 'Self-Reported' | 'Manager Reviewed';
  notes?: string;
}

export interface Holiday extends BaseEntity {
  name: string;
  date: ISODate;
  branchId?: ID; // undefined = all branches
  category: 'National' | 'Regional' | 'Company' | 'Optional';
  description?: string;
  status: 'Active' | 'Inactive';
}

export interface AttendanceRecord extends BaseEntity {
  employeeId: ID;
  date: ISODate;
  shiftName: string;
  checkIn?: string; // HH:mm
  checkOut?: string; // HH:mm
  breakMinutes: number;
  workingMinutes: number;
  isOvernight?: boolean;
  status: 'Present' | 'Absent' | 'Half Day' | 'Leave' | 'Holiday' | 'Weekly Off' | 'Work From Home';
  approvalStatus: 'Pending' | 'Approved' | 'Correction Requested';
  notes?: string;
}

export interface LeaveType extends BaseEntity {
  name: string;
  code: string;
  annualAllowanceDays: number;
  isPaid: boolean;
  carryForwardAllowed: boolean;
  status: 'Active' | 'Inactive';
}

export interface LeaveRequest extends BaseEntity {
  ref: string; // LEO-LV-0001
  employeeId: ID;
  leaveTypeId: ID;
  startDate: ISODate;
  endDate: ISODate;
  durationType: 'Full Day' | 'First Half' | 'Second Half';
  requestedDays: number;
  reason: string;
  approverId?: ID;
  handoverEmployeeId?: ID;
  status: 'Draft' | 'Submitted' | 'Approved' | 'Rejected' | 'Cancelled';
  reviewNotes?: string;
}

export interface PerformanceReview extends BaseEntity {
  employeeId: ID;
  reviewPeriod: string;
  reviewerId?: ID;
  objectives: string;
  achievements: string;
  selfAssessment: string;
  managerAssessment: string;
  developmentGoals: string;
  feedback: string;
  followUpDate?: ISODate;
  status: 'Draft' | 'Self-Assessment Submitted' | 'Manager Review' | 'Acknowledged' | 'Closed';
}

export interface PayrollRecord extends BaseEntity {
  ref: string; // LEO-PAYR-0001
  employeeId: ID;
  payPeriod: string; // YYYY-MM
  workingDays: number;
  paidDays: number;
  baseSalaryPaise: number;
  allowancesPaise: number;
  bonusPaise: number;
  deductionsPaise: number;
  grossPaise: number;
  netPayablePaise: number;
  status: 'Draft' | 'Review Pending' | 'Approved' | 'Recorded Paid — Demo' | 'Voided';
  notes?: string;
}

export interface JobOpening extends BaseEntity {
  ref: string;
  departmentId: ID;
  designation: string;
  employmentType: Employee['employmentType'];
  openings: number;
  requiredSkills: string[];
  salaryRangeMinPaise: number;
  salaryRangeMaxPaise: number;
  hiringManagerId?: ID;
  targetClosingDate: ISODate;
  status: 'Open' | 'On Hold' | 'Closed';
}

export interface Candidate extends BaseEntity {
  ref: string;
  fullName: string;
  contactPlaceholder: string;
  email: string;
  jobOpeningId: ID;
  skills: string[];
  experienceYears: number;
  source: string;
  interviewDate?: ISODate;
  recruiterId?: ID;
  reviewNotes?: string;
  status:
    | 'Applied'
    | 'Screening'
    | 'Interview Scheduled'
    | 'Interview Completed'
    | 'Decision Pending'
    | 'Recorded Offer'
    | 'Recorded Accepted'
    | 'Rejected'
    | 'Withdrawn';
}

export interface ChecklistItem {
  id: string;
  label: string;
  ownerRole: string;
  dueDate?: ISODate;
  completed: boolean;
  completedAt?: ISODate;
}

export interface OnboardingRecord extends BaseEntity {
  employeeId: ID;
  joiningDate: ISODate;
  coordinatorId?: ID;
  items: ChecklistItem[];
  status: 'Pending' | 'In Progress' | 'Completed';
  notes?: string;
}

export interface OffboardingRecord extends BaseEntity {
  employeeId: ID;
  exitDate: ISODate;
  coordinatorId?: ID;
  handoverEmployeeId?: ID;
  items: ChecklistItem[];
  status: 'Initiated' | 'In Progress' | 'Completed';
  notes?: string;
}

// ---------- Business Development ----------

export interface Client extends BaseEntity {
  ref: string; // LEO-CLI-0001
  companyName: string;
  displayName: string;
  category: string;
  industry: string;
  website?: string;
  primaryContactName: string;
  phonePlaceholder: string;
  email: string;
  billingAddress: string;
  city: string;
  country: string;
  paymentTermsDays: number;
  accountManagerId?: ID;
  sampleTaxRef?: string;
  preferredComm: 'Email' | 'Phone' | 'Portal' | 'In-Person';
  status: 'Active' | 'Prospect' | 'Inactive' | 'Archived';
  notes?: string;
}

export interface ClientContact extends BaseEntity {
  clientId: ID;
  name: string;
  designation: string;
  department: string;
  phonePlaceholder: string;
  email: string;
  role:
    | 'Business Owner'
    | 'Project Sponsor'
    | 'Project Coordinator'
    | 'Technical Contact'
    | 'Finance Contact'
    | 'Authorized Reviewer'
    | 'Support Contact';
  isPrimary: boolean;
  canApprove: boolean;
  notes?: string;
}

export interface Lead extends BaseEntity {
  ref: string; // LEO-LD-0001
  companyName: string;
  contactPerson: string;
  phonePlaceholder: string;
  email: string;
  industry: string;
  city: string;
  serviceCategory: string;
  description: string;
  estimatedBudgetPaise: number;
  expectedTimeline: string;
  source: string;
  assignedExecutiveId?: ID;
  followUpDate?: ISODate;
  probabilityPercent: number;
  status:
    | 'New'
    | 'Contacted'
    | 'Qualified'
    | 'Requirements Recorded'
    | 'Proposal Prepared'
    | 'Negotiation'
    | 'Won'
    | 'Lost'
    | 'On Hold';
  pipelineStage:
    | 'New Opportunity'
    | 'Discovery'
    | 'Requirements Recorded'
    | 'Proposal Under Preparation'
    | 'Proposal Issued'
    | 'Negotiation'
    | 'Won'
    | 'Lost';
  convertedClientId?: ID;
  notes?: string;
}

export interface ProposalLineItem {
  id: string;
  description: string;
  quantity: number;
  unitRatePaise: number;
  optional?: boolean;
}

export interface Proposal extends BaseEntity {
  ref: string; // LEO-PRP-0001
  title: string;
  clientId?: ID;
  leadId?: ID;
  serviceCategory: string;
  objectives: string;
  scopeSummary: string;
  deliverables: string[];
  assumptions: string;
  exclusions: string;
  estimatedTimeline: string;
  commercialModel: string;
  items: ProposalLineItem[];
  discountPaise: number;
  taxRatePercent: number;
  subtotalPaise: number;
  taxPaise: number;
  totalPaise: number;
  paymentTerms: string;
  validUntil: ISODate;
  revision: number;
  status: 'Draft' | 'Internal Review' | 'Issued' | 'Negotiation' | 'Approved' | 'Rejected' | 'Expired' | 'Converted';
  notes?: string;
}

export interface Contract extends BaseEntity {
  ref: string; // LEO-CTR-0001
  title: string;
  clientId: ID;
  proposalId?: ID;
  agreementType: string;
  commercialModel: string;
  startDate: ISODate;
  endDate: ISODate;
  valuePaise: number;
  scopeReference: string;
  paymentSchedule: string;
  authorizedContactId?: ID;
  accountManagerId?: ID;
  renewalReminderDays: number;
  acceptanceDate?: ISODate;
  status:
    | 'Draft'
    | 'Internal Review'
    | 'Issued'
    | 'Recorded Accepted'
    | 'Active'
    | 'Suspended'
    | 'Completed'
    | 'Expired'
    | 'Cancelled';
  notes?: string;
}

// ---------- Project Delivery ----------

export type ProjectHealth = 'On Track' | 'Attention Required' | 'Blocked' | 'On Hold' | 'Completed';

export interface Project extends BaseEntity {
  ref: string; // LEO-PRJ-0001
  name: string;
  clientId: ID;
  proposalId?: ID;
  contractId?: ID;
  branchId: ID;
  departmentId: ID;
  category: string;
  description: string;
  approvedScope: string;
  managerId?: ID;
  teamLeadId?: ID;
  teamIds: ID[];
  startDate: ISODate;
  targetEndDate: ISODate;
  actualEndDate?: ISODate;
  originalBudgetPaise: number;
  approvedChangeBudgetPaise: number;
  estimatedMinutes: number;
  commercialModel: string;
  methodology: 'Agile' | 'Scrum' | 'Kanban' | 'Waterfall' | 'Hybrid' | 'Custom';
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  status:
    | 'Proposed'
    | 'Planning'
    | 'In Progress'
    | 'Client Review'
    | 'On Hold'
    | 'Blocked'
    | 'Completed'
    | 'Cancelled'
    | 'Archived';
  notes?: string;
}

export interface ProjectMilestone extends BaseEntity {
  projectId: ID;
  name: string;
  description?: string;
  phase: string;
  plannedStart: ISODate;
  dueDate: ISODate;
  completedDate?: ISODate;
  ownerId?: ID;
  weightPercent: number;
  clientApprovalRequired: boolean;
  isBillingMilestone: boolean;
  billingAmountPaise: number;
  billingPercent?: number;
  invoiced?: boolean;
  invoiceId?: ID;
  status: 'Not Started' | 'In Progress' | 'Blocked' | 'Review Pending' | 'Completed' | 'Cancelled';
  dependsOnIds?: ID[];
}

export interface ProjectRequirement extends BaseEntity {
  ref: string; // LEO-REQ-0001
  projectId: ID;
  title: string;
  description: string;
  category:
    | 'Functional Requirement'
    | 'Non-Functional Requirement'
    | 'UI/UX Requirement'
    | 'Business Requirement'
    | 'Integration Requirement'
    | 'Reporting Requirement'
    | 'Security Requirement'
    | 'Performance Requirement';
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  acceptanceCriteria: string;
  ownerId?: ID;
  targetMilestoneId?: ID;
  revision: number;
  baselineLocked?: boolean;
  status: 'Draft' | 'Under Review' | 'Approved' | 'In Development' | 'Testing' | 'Accepted' | 'Deferred' | 'Rejected';
  notes?: string;
}

export interface ChangeRequest extends BaseEntity {
  ref: string; // LEO-CR-0001
  projectId: ID;
  clientId: ID;
  requestedBy: string;
  requestDate: ISODate;
  title: string;
  description: string;
  relatedRequirementId?: ID;
  reason: string;
  estimatedAdditionalMinutes: number;
  costImpactPaise: number;
  scheduleImpactDays: number;
  reviewerId?: ID;
  commercialApprovalRequired: boolean;
  appliedToBaseline?: boolean;
  status:
    | 'Submitted'
    | 'Under Assessment'
    | 'Approval Pending'
    | 'Approved'
    | 'Rejected'
    | 'Implementing'
    | 'Completed'
    | 'Cancelled';
  notes?: string;
}

export interface ProjectRisk extends BaseEntity {
  projectId: ID;
  type: 'Risk' | 'Issue';
  title: string;
  description: string;
  category: string;
  probability: 'Low' | 'Medium' | 'High';
  impact: 'Low' | 'Medium' | 'High' | 'Critical';
  ownerId?: ID;
  mitigationPlan: string;
  reviewDate: ISODate;
  status: 'Open' | 'Under Review' | 'Action Planned' | 'In Progress' | 'Resolved' | 'Closed';
}

export interface ClientApproval extends BaseEntity {
  projectId: ID;
  clientId: ID;
  contactId?: ID;
  approvalType:
    | 'Requirement Approval'
    | 'UI/UX Design Approval'
    | 'Milestone Approval'
    | 'Change Request Approval'
    | 'Test Acceptance'
    | 'Release Acceptance'
    | 'Final Handover';
  deliverableTitle: string;
  submittedDate: ISODate;
  dueDate: ISODate;
  approvedDate?: ISODate;
  feedback?: string;
  coordinatorId?: ID;
  status: 'Draft' | 'Awaiting Review' | 'Changes Requested' | 'Recorded Approved' | 'Rejected' | 'Withdrawn';
}

// ---------- Software Development & Agile ----------

export interface Epic extends BaseEntity {
  ref: string; // LEO-EP-0001
  projectId: ID;
  title: string;
  description: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  status: 'Backlog' | 'In Progress' | 'Completed' | 'Cancelled';
}

export type TaskStatus =
  | 'Backlog'
  | 'To Do'
  | 'In Progress'
  | 'Blocked'
  | 'Code Review'
  | 'Testing'
  | 'Client Review'
  | 'Done'
  | 'Cancelled';

export interface Task extends BaseEntity {
  ref: string; // LEO-TSK-0001
  projectId: ID;
  parentTaskId?: ID;
  epicId?: ID;
  sprintId?: ID;
  requirementId?: ID;
  title: string;
  description: string;
  acceptanceCriteria?: string;
  type:
    | 'Epic'
    | 'User Story'
    | 'Feature'
    | 'Task'
    | 'Subtask'
    | 'Technical Task'
    | 'Design Task'
    | 'Testing Task'
    | 'Documentation Task'
    | 'Bug';
  assigneeId?: ID;
  reporterId?: ID;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  estimatedMinutes: number;
  storyPoints?: number;
  plannedStart?: ISODate;
  dueDate?: ISODate;
  completedAt?: ISODate;
  labels: string[];
  dependencyIds: ID[];
  order: number;
  status: TaskStatus;
  notes?: string;
}

export interface TaskComment extends BaseEntity {
  taskId: ID;
  authorName: string;
  body: string;
}

export interface Sprint extends BaseEntity {
  ref: string; // LEO-SPR-0001
  projectId: ID;
  name: string;
  goal: string;
  teamId?: ID;
  ownerId?: ID;
  startDate: ISODate;
  endDate: ISODate;
  capacityMinutes: number;
  committedStoryPoints: number;
  committedTaskIds: ID[];
  addedAfterStartTaskIds: ID[];
  removedAfterStartTaskIds: ID[];
  status: 'Planned' | 'Active' | 'Completed' | 'Cancelled';
  notes?: string;
}

export interface Bug extends BaseEntity {
  ref: string; // LEO-BUG-0001
  projectId: ID;
  requirementId?: ID;
  taskId?: ID;
  title: string;
  description: string;
  environmentLabel: string;
  buildReference: string;
  reproductionSteps: string;
  expectedBehaviour: string;
  observedBehaviour: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  assigneeId?: ID;
  reporterId?: ID;
  targetReleaseId?: ID;
  status:
    | 'Reported'
    | 'Confirmed'
    | 'Assigned'
    | 'In Progress'
    | 'Fix Recorded'
    | 'Retest Pending'
    | 'Verified'
    | 'Closed'
    | 'Reopened'
    | 'Deferred'
    | 'Rejected';
}

export interface TestCase extends BaseEntity {
  ref: string; // LEO-TC-0001
  projectId: ID;
  module: string;
  requirementId?: ID;
  title: string;
  category:
    | 'Functional'
    | 'UI'
    | 'Integration'
    | 'Regression'
    | 'Accessibility'
    | 'Performance Observation'
    | 'Security Requirement Verification'
    | 'User Acceptance';
  preconditions: string;
  steps: string;
  expectedResult: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  assigneeId?: ID;
  revision: number;
  status: 'Draft' | 'Ready' | 'Deprecated';
}

export interface TestRun extends BaseEntity {
  ref: string; // LEO-TR-0001
  projectId: ID;
  releaseId?: ID;
  name: string;
  startDate: ISODate;
  environmentLabel: string;
  assigneeIds: ID[];
  results: {
    testCaseId: ID;
    outcome: 'Not Run' | 'Passed — Demo Record' | 'Failed — Demo Record' | 'Blocked' | 'Skipped';
    actualResult?: string;
    bugId?: ID;
    executedAt?: ISODate;
  }[];
  status: 'Planned' | 'In Progress' | 'Completed';
  notes?: string;
}

export interface Release extends BaseEntity {
  ref: string; // LEO-REL-0001
  projectId: ID;
  version: string;
  title: string;
  plannedDate: ISODate;
  releasedDate?: ISODate;
  environmentLabel: string;
  coordinatorId?: ID;
  includedTaskIds: ID[];
  includedBugIds: ID[];
  releaseNotes: string;
  readinessChecks: { label: string; done: boolean }[];
  status:
    | 'Planned'
    | 'In Preparation'
    | 'Testing'
    | 'Approval Pending'
    | 'Ready — Demo Record'
    | 'Released — Demo Record'
    | 'Postponed'
    | 'Cancelled';
}

export interface TechnicalDocument extends BaseEntity {
  projectId: ID;
  category: string;
  title: string;
  revision: number;
  authorId?: ID;
  reviewerId?: ID;
  content: string;
  status: 'Draft' | 'In Review' | 'Approved' | 'Archived';
}

// ---------- Resources & Timesheets ----------

export interface ResourceAllocation extends BaseEntity {
  employeeId: ID;
  projectId: ID;
  projectRole: string;
  startDate: ISODate;
  endDate: ISODate;
  plannedMinutesPerWeek: number;
  allocationPercent: number;
  billable: boolean;
  costRateSnapshotPaise: number;
  managerId?: ID;
  status: 'Planned' | 'Active' | 'Completed' | 'Released' | 'Cancelled';
}

export interface TimesheetEntry extends BaseEntity {
  ref: string; // LEO-TM-0001
  employeeId: ID;
  workDate: ISODate;
  projectId: ID;
  taskId?: ID;
  ticketId?: ID;
  durationMinutes: number;
  billable: boolean;
  description: string;
  billingRateSnapshotPaise: number;
  costRateSnapshotPaise: number;
  billed?: boolean;
  invoiceId?: ID;
  status: 'Draft' | 'Submitted' | 'Approved' | 'Rejected' | 'Returned for Correction' | 'Billed';
  reviewerId?: ID;
  reviewNotes?: string;
}

// ---------- Client Support ----------

export interface SLAPlan extends BaseEntity {
  name: string;
  clientId?: ID;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  responseTargetMinutes: number;
  resolutionTargetMinutes: number;
  businessHoursStart: string;
  businessHoursEnd: string;
  workingDays: number[];
  notes?: string;
}

export interface SupportTicket extends BaseEntity {
  ref: string; // LEO-SUP-0001
  clientId: ID;
  projectId?: ID;
  title: string;
  description: string;
  category: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  assigneeId?: ID;
  slaPlanId?: ID;
  maintenanceContractId?: ID;
  submittedAt: ISODate;
  firstResponseDueAt?: ISODate;
  firstRespondedAt?: ISODate;
  resolutionDueAt?: ISODate;
  resolvedAt?: ISODate;
  relatedBugId?: ID;
  status:
    | 'Open'
    | 'Awaiting Assignment'
    | 'Assigned'
    | 'In Progress'
    | 'Awaiting Client'
    | 'Escalated'
    | 'Resolved'
    | 'Closed'
    | 'Reopened';
  resolutionNotes?: string;
}

export interface SupportWorkOrder extends BaseEntity {
  ref: string;
  clientId: ID;
  projectId?: ID;
  ticketId?: ID;
  engineerId?: ID;
  scope: string;
  scheduledDate: ISODate;
  estimatedMinutes: number;
  recordedMinutes: number;
  contractCovered: boolean;
  billable: boolean;
  status: 'Scheduled' | 'In Progress' | 'Completed' | 'Invoiced' | 'Cancelled';
  notes?: string;
}

export interface MaintenanceContract extends BaseEntity {
  ref: string;
  clientId: ID;
  projectIds: ID[];
  contractType: string;
  startDate: ISODate;
  expiryDate: ISODate;
  valuePaise: number;
  includedMinutes: number;
  consumedMinutes: number;
  coveredCategories: string[];
  slaPlanId?: ID;
  billingFrequency: 'Monthly' | 'Quarterly' | 'Half-Yearly' | 'Annually';
  renewalReminderDays: number;
  accountManagerId?: ID;
  status: 'Active' | 'Expiring Soon' | 'Expired' | 'Renewed' | 'Cancelled';
}

export interface RecurringService extends BaseEntity {
  ref: string;
  clientId: ID;
  projectId?: ID;
  serviceType: string;
  startDate: ISODate;
  endDate: ISODate;
  billingInterval: 'Monthly' | 'Quarterly' | 'Half-Yearly' | 'Annually';
  amountPaise: number;
  nextBillingDate: ISODate;
  nextRenewalDate: ISODate;
  coordinatorId?: ID;
  status: 'Active' | 'Paused' | 'Expired' | 'Cancelled';
}

// ---------- Assets, Licences & Vendors ----------

export interface Asset extends BaseEntity {
  ref: string; // LEO-AST-0001
  name: string;
  category: string;
  brand: string;
  model: string;
  serialNumber: string;
  purchaseDate: ISODate;
  purchaseCostPaise: number;
  vendorId?: ID;
  branchId: ID;
  condition: 'New' | 'Good' | 'Fair' | 'Needs Repair';
  warrantyExpiry?: ISODate;
  assignedEmployeeId?: ID;
  status: 'Available' | 'Assigned' | 'Under Repair' | 'Replacement Pending' | 'Returned' | 'Retired';
}

export interface AssetAssignment extends BaseEntity {
  assetId: ID;
  employeeId: ID;
  branchId: ID;
  assignedDate: ISODate;
  expectedReturnDate?: ISODate;
  returnedDate?: ISODate;
  conditionAtIssue: string;
  conditionAtReturn?: string;
  notes?: string;
}

export interface SoftwareSubscription extends BaseEntity {
  ref: string;
  name: string;
  vendorId?: ID;
  category: string;
  planLabel: string;
  seats: number;
  assignedEmployeeIds: ID[];
  startDate: ISODate;
  renewalDate: ISODate;
  billingFrequency: 'Monthly' | 'Quarterly' | 'Annually';
  costPaise: number;
  isLicence?: boolean;
  status: 'Active' | 'Expiring Soon' | 'Expired' | 'Cancelled';
  notes?: string;
}

export interface Vendor extends BaseEntity {
  ref: string;
  name: string;
  category: string;
  contactPerson: string;
  phonePlaceholder: string;
  email: string;
  address: string;
  paymentTermsDays: number;
  sampleTaxRef?: string;
  preferred: boolean;
  notes?: string;
}

// ---------- Finance ----------

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitRatePaise: number;
  amountPaise: number;
  sourceTimesheetIds?: ID[];
  sourceMilestoneId?: ID;
}

export interface Invoice extends BaseEntity {
  ref: string; // LEO-INV-0001
  clientId: ID;
  projectId?: ID;
  contractId?: ID;
  category:
    | 'Fixed-Price Project'
    | 'Project Milestone'
    | 'Time-and-Material Work'
    | 'Approved Change Request'
    | 'Dedicated Resource Billing'
    | 'Maintenance Contract'
    | 'Monthly Retainer'
    | 'Support Work Order'
    | 'Other Approved Services';
  invoiceDate: ISODate;
  dueDate: ISODate;
  items: InvoiceItem[];
  subtotalPaise: number;
  discountPaise: number;
  taxRatePercent: number;
  taxPaise: number;
  totalPaise: number;
  creditNotePaise: number;
  paidPaise: number;
  status: 'Draft' | 'Issued' | 'Unpaid' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Voided';
  notes?: string;
  billingOccurrenceKey?: string; // Prevents duplicate recurring billing
}

export interface CustomerPayment extends BaseEntity {
  ref: string; // LEO-PAY-0001
  clientId: ID;
  paymentDate: ISODate;
  amountPaise: number;
  method: 'Bank Transfer' | 'UPI' | 'Cheque' | 'Card' | 'Cash' | 'Other';
  referencePlaceholder: string;
  allocations: { invoiceId: ID; amountPaise: number }[];
  reversed?: boolean;
  notes?: string;
}

export interface Reimbursement extends BaseEntity {
  ref: string;
  employeeId: ID;
  projectId?: ID;
  category: string;
  expenseDate: ISODate;
  amountPaise: number;
  description: string;
  approverId?: ID;
  linkedExpenseId?: ID;
  status: 'Draft' | 'Submitted' | 'Review Pending' | 'Approved' | 'Rejected' | 'Recorded Reimbursed' | 'Cancelled';
}

export interface VendorExpense extends BaseEntity {
  ref: string; // LEO-EXP-0001
  vendorId?: ID;
  reimbursementId?: ID;
  date: ISODate;
  category: string;
  amountPaise: number;
  paidPaise: number;
  projectId?: ID;
  departmentId?: ID;
  branchId?: ID;
  description: string;
  approvalStatus: 'Pending' | 'Approved' | 'Rejected';
  paymentStatus: 'Unpaid' | 'Partially Paid' | 'Paid';
}

export interface VendorPayment extends BaseEntity {
  ref: string;
  vendorId: ID;
  paymentDate: ISODate;
  amountPaise: number;
  method: CustomerPayment['method'];
  allocations: { expenseId: ID; amountPaise: number }[];
  referencePlaceholder: string;
  notes?: string;
}

// ---------- BI, Documents, System ----------

export interface DocumentRecord extends BaseEntity {
  title: string;
  category: string;
  relatedType?: string;
  relatedId?: ID;
  fileName?: string;
  mimeType?: string;
  sizeBytes?: number;
  notes?: string;
  content?: string;
}

export interface NotificationItem extends BaseEntity {
  dedupeKey: string;
  title: string;
  message: string;
  category: 'Sales' | 'Project' | 'Agile' | 'Workforce' | 'Support' | 'Assets' | 'Finance' | 'System';
  severity: 'info' | 'warning' | 'critical';
  targetRoute?: string;
  read: boolean;
  dismissed?: boolean;
}

export interface ActivityLog extends BaseEntity {
  timestamp: ISODate;
  userName: string;
  module: string;
  action: string;
  recordRef?: string;
  targetRoute?: string;
  description: string;
}

export interface NumberSequence {
  key: string; // e.g. 'LEO-PRJ'
  nextValue: number;
}

export interface ApplicationSettings {
  id: 'default';
  companyName: string;
  companyEmail: string;
  companyPhone: string;
  companyAddress: string;
  website: string;
  sampleTaxRef: string;
  defaultCurrency: 'INR';
  defaultTaxRatePercent: number;
  defaultPaymentTermsDays: number;
  defaultSprintWeeks: number;
  defaultWipLimit: number;
  sharedOverheadPercent: number;
  dateFormat: string;
  tableDensity: 'comfortable' | 'compact';
  updatedAt: ISODate;
}
