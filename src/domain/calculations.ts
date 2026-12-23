import { differenceInCalendarDays, isBefore, parseISO } from 'date-fns';
import type {
  AttendanceRecord,
  ChangeRequest,
  CustomerPayment,
  Employee,
  Invoice,
  LeaveRequest,
  PayrollRecord,
  Project,
  ProjectHealth,
  ProjectMilestone,
  ProjectRisk,
  ProposalLineItem,
  ResourceAllocation,
  Sprint,
  Task,
  TimesheetEntry,
  VendorExpense,
} from '@/types/entities';

// ---------- Finance Calculations (Integer Paise) ----------

export interface LineCalcResult {
  subtotalPaise: number;
  discountPaise: number;
  taxablePaise: number;
  taxPaise: number;
  totalPaise: number;
}

export function calculateProposalTotals(
  items: ProposalLineItem[],
  discountPaise: number,
  taxRatePercent: number
): LineCalcResult {
  const subtotalPaise = items
    .filter((i) => !i.optional)
    .reduce((sum, i) => sum + Math.round(i.quantity * i.unitRatePaise), 0);
  const clampedDiscount = Math.max(0, Math.min(discountPaise || 0, subtotalPaise));
  const taxablePaise = Math.max(0, subtotalPaise - clampedDiscount);
  const taxPaise = Math.round((taxablePaise * Math.max(0, taxRatePercent || 0)) / 100);
  const totalPaise = taxablePaise + taxPaise;
  return { subtotalPaise, discountPaise: clampedDiscount, taxablePaise, taxPaise, totalPaise };
}

export function calculateInvoiceTotals(
  items: { quantity: number; unitRatePaise: number }[],
  discountPaise: number,
  taxRatePercent: number
): LineCalcResult {
  const subtotalPaise = items.reduce((sum, i) => sum + Math.round(i.quantity * i.unitRatePaise), 0);
  const clampedDiscount = Math.max(0, Math.min(discountPaise || 0, subtotalPaise));
  const taxablePaise = Math.max(0, subtotalPaise - clampedDiscount);
  const taxPaise = Math.round((taxablePaise * Math.max(0, taxRatePercent || 0)) / 100);
  const totalPaise = taxablePaise + taxPaise;
  return { subtotalPaise, discountPaise: clampedDiscount, taxablePaise, taxPaise, totalPaise };
}

export function calculateInvoiceBalance(invoice: Pick<Invoice, 'totalPaise' | 'creditNotePaise' | 'paidPaise' | 'status'>): number {
  if (invoice.status === 'Voided' || invoice.status === 'Draft') return 0;
  return Math.max(0, invoice.totalPaise - (invoice.creditNotePaise || 0) - (invoice.paidPaise || 0));
}

export function deriveInvoiceStatus(
  invoice: Pick<Invoice, 'totalPaise' | 'creditNotePaise' | 'paidPaise' | 'dueDate' | 'status'>,
  todayISO = new Date().toISOString().slice(0, 10)
): Invoice['status'] {
  if (invoice.status === 'Voided' || invoice.status === 'Draft') return invoice.status;
  const net = Math.max(0, invoice.totalPaise - (invoice.creditNotePaise || 0));
  const paid = invoice.paidPaise || 0;
  if (paid >= net && net > 0) return 'Paid';
  if (paid > 0 && paid < net) return 'Partially Paid';
  if (invoice.dueDate && invoice.dueDate < todayISO) return 'Overdue';
  return 'Unpaid';
}

export function getAgingBucket(dueDate: string, todayISO = new Date().toISOString().slice(0, 10)): string {
  const diff = differenceInCalendarDays(parseISO(todayISO), parseISO(dueDate));
  if (diff <= 0) return 'Not Due';
  if (diff <= 30) return '1–30 Days';
  if (diff <= 60) return '31–60 Days';
  if (diff <= 90) return '61–90 Days';
  return 'More Than 90 Days';
}

export function validatePaymentAllocation(
  paymentAmountPaise: number,
  allocations: { invoiceId: string; amountPaise: number }[]
): { valid: boolean; error?: string; totalAllocated: number } {
  const totalAllocated = allocations.reduce((s, a) => s + a.amountPaise, 0);
  if (paymentAmountPaise <= 0) {
    return { valid: false, error: 'Payment amount must be greater than zero.', totalAllocated };
  }
  if (allocations.some((a) => a.amountPaise < 0)) {
    return { valid: false, error: 'Allocation amounts cannot be negative.', totalAllocated };
  }
  if (totalAllocated > paymentAmountPaise) {
    return { valid: false, error: 'Total allocated amount exceeds payment amount.', totalAllocated };
  }
  return { valid: true, totalAllocated };
}

// ---------- Project Progress & Health ----------

export function calculateMilestoneProgress(milestones: ProjectMilestone[]): number {
  const eligible = milestones.filter((m) => m.status !== 'Cancelled');
  if (eligible.length === 0) return 0;
  const totalWeight = eligible.reduce((s, m) => s + Math.max(0, m.weightPercent), 0);
  if (totalWeight === 0) {
    const completed = eligible.filter((m) => m.status === 'Completed').length;
    return Math.round((completed / eligible.length) * 100);
  }
  const completedWeight = eligible
    .filter((m) => m.status === 'Completed')
    .reduce((s, m) => s + Math.max(0, m.weightPercent), 0);
  return Math.round((completedWeight / totalWeight) * 100);
}

export function calculateTaskProgress(tasks: Task[]): number {
  const eligible = tasks.filter((t) => t.status !== 'Cancelled');
  if (eligible.length === 0) return 0;
  const done = eligible.filter((t) => t.status === 'Done').length;
  return Math.round((done / eligible.length) * 100);
}

export function deriveProjectHealth(
  project: Project,
  milestones: ProjectMilestone[],
  tasks: Task[],
  risks: ProjectRisk[],
  todayISO = new Date().toISOString().slice(0, 10)
): ProjectHealth {
  if (project.status === 'Completed') return 'Completed';
  if (project.status === 'On Hold' || project.status === 'Proposed') return 'On Hold';
  if (project.status === 'Blocked') return 'Blocked';

  const hasBlockedMilestone = milestones.some((m) => m.status === 'Blocked');
  const blockedTasks = tasks.filter((t) => t.status === 'Blocked').length;
  if (hasBlockedMilestone || blockedTasks >= 3) return 'Blocked';

  const overdueMilestones = milestones.filter(
    (m) => m.status !== 'Completed' && m.status !== 'Cancelled' && m.dueDate < todayISO
  ).length;
  const criticalRisks = risks.filter(
    (r) => r.status !== 'Closed' && r.status !== 'Resolved' && (r.impact === 'Critical' || r.impact === 'High')
  ).length;

  if (overdueMilestones > 0 || criticalRisks > 0 || blockedTasks > 0 || project.targetEndDate < todayISO) {
    return 'Attention Required';
  }
  return 'On Track';
}

// ---------- Dependency Cycle Detection ----------

/**
 * Returns true if adding edge (taskId depends on dependsOnId) introduces a cycle.
 */
export function hasTaskDependencyCycle(
  tasks: Pick<Task, 'id' | 'dependencyIds'>[],
  taskId: string,
  newDependsOnId: string
): boolean {
  if (taskId === newDependsOnId) return true;
  const adj = new Map<string, string[]>();
  for (const t of tasks) {
    adj.set(t.id, [...(t.dependencyIds || [])]);
  }
  const visited = new Set<string>();
  const stack = [newDependsOnId];
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (current === taskId) return true;
    if (visited.has(current)) continue;
    visited.add(current);
    const deps = adj.get(current) || [];
    for (const d of deps) stack.push(d);
  }
  return false;
}

// ---------- Agile & Sprint Metrics ----------

export function calculateSprintMetrics(sprint: Sprint, tasks: Task[]) {
  const sprintTasks = tasks.filter((t) => t.sprintId === sprint.id && t.status !== 'Cancelled');
  const completedTasks = sprintTasks.filter((t) => t.status === 'Done');
  const blockedTasks = sprintTasks.filter((t) => t.status === 'Blocked');
  const remainingTasks = sprintTasks.filter((t) => t.status !== 'Done');

  const totalPoints = sprintTasks.reduce((s, t) => s + (t.storyPoints || 0), 0);
  const completedPoints = completedTasks.reduce((s, t) => s + (t.storyPoints || 0), 0);
  const remainingPoints = Math.max(0, totalPoints - completedPoints);
  const remainingMinutes = remainingTasks.reduce((s, t) => s + (t.estimatedMinutes || 0), 0);

  return {
    totalTasks: sprintTasks.length,
    completedCount: completedTasks.length,
    remainingCount: remainingTasks.length,
    blockedCount: blockedTasks.length,
    totalPoints,
    completedPoints,
    remainingPoints,
    committedPoints: sprint.committedStoryPoints || totalPoints,
    addedAfterStart: (sprint.addedAfterStartTaskIds || []).length,
    removedAfterStart: (sprint.removedAfterStartTaskIds || []).length,
    remainingMinutes,
    completionPercent: sprintTasks.length ? Math.round((completedTasks.length / sprintTasks.length) * 100) : 0,
  };
}

// ---------- Workforce, Attendance & Capacity ----------

export function calculateAttendanceMinutes(
  checkIn?: string,
  checkOut?: string,
  breakMinutes = 0
): { workingMinutes: number; isOvernight: boolean } {
  if (!checkIn || !checkOut) return { workingMinutes: 0, isOvernight: false };
  const [inH, inM] = checkIn.split(':').map(Number);
  const [outH, outM] = checkOut.split(':').map(Number);
  if ([inH, inM, outH, outM].some((n) => !Number.isFinite(n))) {
    return { workingMinutes: 0, isOvernight: false };
  }
  const start = inH * 60 + inM;
  let end = outH * 60 + outM;
  let isOvernight = false;
  if (end < start) {
    end += 24 * 60;
    isOvernight = true;
  }
  const workingMinutes = Math.max(0, end - start - Math.max(0, breakMinutes || 0));
  return { workingMinutes, isOvernight };
}

export function calculateEmployeeCapacity(
  employee: Employee,
  allocations: ResourceAllocation[],
  approvedLeaves: LeaveRequest[],
  refDateISO = new Date().toISOString().slice(0, 10)
) {
  const activeAllocs = allocations.filter(
    (a) =>
      a.employeeId === employee.id &&
      (a.status === 'Active' || a.status === 'Planned') &&
      a.startDate <= refDateISO &&
      a.endDate >= refDateISO
  );
  const allocatedMinutes = activeAllocs.reduce((s, a) => s + a.plannedMinutesPerWeek, 0);
  const allocatedPercent = activeAllocs.reduce((s, a) => s + a.allocationPercent, 0);

  const onLeave = approvedLeaves.some(
    (l) => l.employeeId === employee.id && l.status === 'Approved' && l.startDate <= refDateISO && l.endDate >= refDateISO
  );
  const effectiveWeeklyCapacity = onLeave ? 0 : employee.standardWeeklyMinutes;
  const availableMinutes = Math.max(0, effectiveWeeklyCapacity - allocatedMinutes);
  const overAllocated = !onLeave && allocatedMinutes > employee.standardWeeklyMinutes;

  return {
    capacityMinutes: employee.standardWeeklyMinutes,
    effectiveWeeklyCapacity,
    allocatedMinutes,
    allocatedPercent,
    availableMinutes,
    overAllocated,
    onLeave,
  };
}

export function calculatePayrollRecord(params: {
  baseSalaryPaise: number;
  allowancesPaise: number;
  bonusPaise: number;
  deductionsPaise: number;
  workingDays: number;
  paidDays: number;
}) {
  const ratio = params.workingDays > 0 ? Math.min(1, Math.max(0, params.paidDays / params.workingDays)) : 1;
  const proratedBase = Math.round(params.baseSalaryPaise * ratio);
  const grossPaise = proratedBase + params.allowancesPaise + params.bonusPaise;
  const netPayablePaise = Math.max(0, grossPaise - params.deductionsPaise);
  return { proratedBase, grossPaise, netPayablePaise };
}

// ---------- Timesheets & Labour Cost ----------

export function calculateTimesheetLabourCostPaise(entry: Pick<TimesheetEntry, 'durationMinutes' | 'costRateSnapshotPaise'>): number {
  return Math.round(((entry.durationMinutes || 0) / 60) * (entry.costRateSnapshotPaise || 0));
}

export function calculateTimesheetBillablePaise(entry: Pick<TimesheetEntry, 'durationMinutes' | 'billingRateSnapshotPaise' | 'billable'>): number {
  if (!entry.billable) return 0;
  return Math.round(((entry.durationMinutes || 0) / 60) * (entry.billingRateSnapshotPaise || 0));
}

// ---------- Project Profitability ----------

export interface ProjectProfitability {
  originalContractPaise: number;
  approvedChangesPaise: number;
  revisedContractPaise: number;
  invoicedRevenuePaise: number;
  creditNotesPaise: number;
  netInvoicedPaise: number;
  collectedPaise: number;
  outstandingPaise: number;
  labourCostPaise: number;
  externalExpensePaise: number;
  overheadPaise: number;
  totalCostPaise: number;
  grossContributionPaise: number;
  contributionMarginPercent: number;
}

export function calculateProjectProfitability(
  project: Project,
  changeRequests: ChangeRequest[],
  invoices: Invoice[],
  timesheets: TimesheetEntry[],
  expenses: VendorExpense[],
  sharedOverheadPercent = 10
): ProjectProfitability {
  const originalContractPaise = project.originalBudgetPaise || 0;
  const approvedChangesPaise = changeRequests
    .filter((c) => c.projectId === project.id && (c.status === 'Approved' || c.status === 'Implementing' || c.status === 'Completed'))
    .reduce((s, c) => s + (c.costImpactPaise || 0), 0);
  const revisedContractPaise = originalContractPaise + approvedChangesPaise;

  const projectInvoices = invoices.filter(
    (i) => i.projectId === project.id && i.status !== 'Voided' && i.status !== 'Draft'
  );
  const invoicedRevenuePaise = projectInvoices.reduce((s, i) => s + i.totalPaise, 0);
  const creditNotesPaise = projectInvoices.reduce((s, i) => s + (i.creditNotePaise || 0), 0);
  const netInvoicedPaise = Math.max(0, invoicedRevenuePaise - creditNotesPaise);
  const collectedPaise = projectInvoices.reduce((s, i) => s + (i.paidPaise || 0), 0);
  const outstandingPaise = Math.max(0, netInvoicedPaise - collectedPaise);

  const approvedTimesheets = timesheets.filter(
    (t) => t.projectId === project.id && (t.status === 'Approved' || t.status === 'Billed')
  );
  const labourCostPaise = approvedTimesheets.reduce((s, t) => s + calculateTimesheetLabourCostPaise(t), 0);

  const externalExpensePaise = expenses
    .filter((e) => e.projectId === project.id && e.approvalStatus === 'Approved')
    .reduce((s, e) => s + e.amountPaise, 0);

  const overheadPaise = Math.round(((labourCostPaise + externalExpensePaise) * sharedOverheadPercent) / 100);
  const totalCostPaise = labourCostPaise + externalExpensePaise + overheadPaise;
  const grossContributionPaise = netInvoicedPaise - totalCostPaise;
  const contributionMarginPercent =
    netInvoicedPaise > 0 ? Math.round((grossContributionPaise / netInvoicedPaise) * 1000) / 10 : 0;

  return {
    originalContractPaise,
    approvedChangesPaise,
    revisedContractPaise,
    invoicedRevenuePaise,
    creditNotesPaise,
    netInvoicedPaise,
    collectedPaise,
    outstandingPaise,
    labourCostPaise,
    externalExpensePaise,
    overheadPaise,
    totalCostPaise,
    grossContributionPaise,
    contributionMarginPercent,
  };
}

// ---------- Asset Conflict Check ----------

export function hasAssetAssignmentConflict(
  existingAssignments: { assetId: string; assignedDate: string; returnedDate?: string }[],
  assetId: string,
  newStartDate: string,
  newEndDate?: string
): boolean {
  const effectiveNewEnd = newEndDate || '9999-12-31';
  return existingAssignments.some((a) => {
    if (a.assetId !== assetId) return false;
    const effectiveExistingEnd = a.returnedDate || '9999-12-31';
    return a.assignedDate <= effectiveNewEnd && newStartDate <= effectiveExistingEnd;
  });
}

// ---------- Helper for Leave Days ----------

export function calculateRequestedLeaveDays(startDate: string, endDate: string, durationType: LeaveRequest['durationType']): number {
  if (!startDate || !endDate) return 0;
  const start = parseISO(startDate);
  const end = parseISO(endDate);
  if (isBefore(end, start)) return 0;
  if (durationType !== 'Full Day') return 0.5;
  let days = 0;
  const cur = new Date(start);
  while (cur <= end) {
    const day = cur.getDay();
    if (day !== 0 && day !== 6) days++;
    cur.setDate(cur.getDate() + 1);
  }
  return days;
}
