import { describe, expect, it } from 'vitest';
import {
  calculateAttendanceMinutes,
  calculateEmployeeCapacity,
  calculateInvoiceBalance,
  calculateInvoiceTotals,
  calculateMilestoneProgress,
  calculatePayrollRecord,
  calculateProjectProfitability,
  calculateProposalTotals,
  calculateRequestedLeaveDays,
  calculateSprintMetrics,
  calculateTaskProgress,
  calculateTimesheetLabourCostPaise,
  deriveInvoiceStatus,
  deriveProjectHealth,
  getAgingBucket,
  hasAssetAssignmentConflict,
  hasTaskDependencyCycle,
  validatePaymentAllocation,
} from '@/domain/calculations';
import { escapeCsvFormula } from '@/utils/export';
import { validateBackupPayload } from '@/database/backup';
import { formatRefNumber } from '@/utils/id';
import type {
  Employee,
  Invoice,
  LeaveRequest,
  Project,
  ProjectMilestone,
  ProjectRisk,
  ResourceAllocation,
  Sprint,
  Task,
  TimesheetEntry,
} from '@/types/entities';

describe('Reference numbering & CSV formula escaping', () => {
  it('formats sequential reference numbers with padding', () => {
    expect(formatRefNumber('LEO-PRJ', 1)).toBe('LEO-PRJ-0001');
    expect(formatRefNumber('LEO-INV', 42)).toBe('LEO-INV-0042');
    expect(formatRefNumber('LEO-TSK', 1234)).toBe('LEO-TSK-1234');
  });

  it('escapes spreadsheet formula injection prefixes', () => {
    expect(escapeCsvFormula('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(escapeCsvFormula('+1+2')).toBe("'+1+2");
    expect(escapeCsvFormula('-100')).toBe("'-100");
    expect(escapeCsvFormula('@cmd')).toBe("'@cmd");
    expect(escapeCsvFormula('Normal text')).toBe('Normal text');
  });
});

describe('Finance & Proposal Calculations (Integer Paise)', () => {
  it('calculates proposal totals ignoring optional items', () => {
    const res = calculateProposalTotals(
      [
        { id: '1', description: 'Core', quantity: 1, unitRatePaise: 10000000 },
        { id: '2', description: 'Optional Add-on', quantity: 1, unitRatePaise: 5000000, optional: true },
      ],
      1000000,
      18
    );
    expect(res.subtotalPaise).toBe(10000000);
    expect(res.taxablePaise).toBe(9000000);
    expect(res.taxPaise).toBe(1620000);
    expect(res.totalPaise).toBe(10620000);
  });

  it('calculates invoice totals, balance, and derived statuses', () => {
    const tot = calculateInvoiceTotals([{ quantity: 2, unitRatePaise: 5000000 }], 0, 18);
    expect(tot.totalPaise).toBe(11800000);

    expect(
      calculateInvoiceBalance({ totalPaise: 11800000, creditNotePaise: 1000000, paidPaise: 5000000, status: 'Partially Paid' })
    ).toBe(5800000);
    expect(
      calculateInvoiceBalance({ totalPaise: 11800000, creditNotePaise: 0, paidPaise: 0, status: 'Voided' })
    ).toBe(0);

    expect(deriveInvoiceStatus({ totalPaise: 100000, creditNotePaise: 0, paidPaise: 100000, dueDate: '2026-01-01', status: 'Unpaid' }, '2026-02-01')).toBe('Paid');
    expect(deriveInvoiceStatus({ totalPaise: 100000, creditNotePaise: 0, paidPaise: 40000, dueDate: '2026-01-01', status: 'Unpaid' }, '2026-02-01')).toBe('Partially Paid');
    expect(deriveInvoiceStatus({ totalPaise: 100000, creditNotePaise: 0, paidPaise: 0, dueDate: '2026-01-01', status: 'Unpaid' }, '2026-02-01')).toBe('Overdue');
  });

  it('validates payment allocations accurately', () => {
    expect(validatePaymentAllocation(100000, [{ invoiceId: 'a', amountPaise: 100000 }]).valid).toBe(true);
    expect(validatePaymentAllocation(100000, [{ invoiceId: 'a', amountPaise: 120000 }]).valid).toBe(false);
    expect(validatePaymentAllocation(0, []).valid).toBe(false);
  });

  it('classifies aging buckets correctly', () => {
    expect(getAgingBucket('2026-05-10', '2026-05-01')).toBe('Not Due');
    expect(getAgingBucket('2026-04-20', '2026-05-01')).toBe('1–30 Days');
    expect(getAgingBucket('2026-03-15', '2026-05-01')).toBe('31–60 Days');
    expect(getAgingBucket('2026-02-10', '2026-05-01')).toBe('61–90 Days');
    expect(getAgingBucket('2025-12-01', '2026-05-01')).toBe('More Than 90 Days');
  });
});

describe('Project Progress, Health & Dependency Cycles', () => {
  it('computes weighted milestone progress distinct from task completion', () => {
    const ms = [
      { id: '1', weightPercent: 40, status: 'Completed' },
      { id: '2', weightPercent: 60, status: 'In Progress' },
    ] as ProjectMilestone[];
    expect(calculateMilestoneProgress(ms)).toBe(40);
    expect(calculateTaskProgress([{ status: 'Done' }, { status: 'Done' }, { status: 'To Do' }, { status: 'Cancelled' }] as Task[])).toBe(67);
  });

  it('detects circular task dependencies', () => {
    const tasks = [
      { id: 'A', dependencyIds: ['B'] },
      { id: 'B', dependencyIds: ['C'] },
      { id: 'C', dependencyIds: [] },
    ];
    expect(hasTaskDependencyCycle(tasks, 'C', 'A')).toBe(true);
    expect(hasTaskDependencyCycle(tasks, 'A', 'A')).toBe(true);
    expect(hasTaskDependencyCycle(tasks, 'D', 'A')).toBe(false);
  });

  it('derives project health from blockers and overdue milestones', () => {
    const baseProj = { status: 'In Progress', targetEndDate: '2027-01-01' } as Project;
    expect(deriveProjectHealth(baseProj, [], [], [], '2026-06-01')).toBe('On Track');
    expect(deriveProjectHealth(baseProj, [{ status: 'Blocked', dueDate: '2026-12-01' } as ProjectMilestone], [], [], '2026-06-01')).toBe('Blocked');
    expect(deriveProjectHealth(baseProj, [{ status: 'In Progress', dueDate: '2026-05-01' } as ProjectMilestone], [], [], '2026-06-01')).toBe('Attention Required');
    expect(deriveProjectHealth(baseProj, [], [], [{ status: 'Open', impact: 'Critical' } as ProjectRisk], '2026-06-01')).toBe('Attention Required');
  });
});

describe('Agile, Workforce, Payroll, Assets & Profitability', () => {
  it('computes sprint metrics cleanly', () => {
    const sprint = { id: 's1', committedStoryPoints: 10, addedAfterStartTaskIds: ['t3'], removedAfterStartTaskIds: [] } as unknown as Sprint;
    const tasks = [
      { sprintId: 's1', status: 'Done', storyPoints: 5, estimatedMinutes: 240 },
      { sprintId: 's1', status: 'Blocked', storyPoints: 3, estimatedMinutes: 180 },
      { sprintId: 's1', status: 'In Progress', storyPoints: 5, estimatedMinutes: 300 },
    ] as Task[];
    const m = calculateSprintMetrics(sprint, tasks);
    expect(m.totalTasks).toBe(3);
    expect(m.completedPoints).toBe(5);
    expect(m.blockedCount).toBe(1);
    expect(m.addedAfterStart).toBe(1);
  });

  it('handles normal and overnight attendance shifts', () => {
    expect(calculateAttendanceMinutes('09:30', '18:30', 60)).toEqual({ workingMinutes: 480, isOvernight: false });
    expect(calculateAttendanceMinutes('22:00', '06:00', 30)).toEqual({ workingMinutes: 450, isOvernight: true });
  });

  it('calculates employee capacity and detects over-allocation & leave', () => {
    const emp = { id: 'e1', standardWeeklyMinutes: 2400 } as Employee;
    const allocs = [
      { employeeId: 'e1', status: 'Active', startDate: '2026-01-01', endDate: '2026-12-31', plannedMinutesPerWeek: 1800, allocationPercent: 75 },
      { employeeId: 'e1', status: 'Active', startDate: '2026-01-01', endDate: '2026-12-31', plannedMinutesPerWeek: 1200, allocationPercent: 50 },
    ] as ResourceAllocation[];
    const res = calculateEmployeeCapacity(emp, allocs, [], '2026-06-01');
    expect(res.overAllocated).toBe(true);
    expect(res.allocatedPercent).toBe(125);

    const leaveRes = calculateEmployeeCapacity(
      emp,
      allocs,
      [{ employeeId: 'e1', status: 'Approved', startDate: '2026-05-30', endDate: '2026-06-02' } as LeaveRequest],
      '2026-06-01'
    );
    expect(leaveRes.onLeave).toBe(true);
    expect(leaveRes.effectiveWeeklyCapacity).toBe(0);
  });

  it('computes demo payroll & leave days accurately', () => {
    const p = calculatePayrollRecord({
      baseSalaryPaise: 5000000,
      allowancesPaise: 500000,
      bonusPaise: 0,
      deductionsPaise: 400000,
      workingDays: 20,
      paidDays: 20,
    });
    expect(p.grossPaise).toBe(5500000);
    expect(p.netPayablePaise).toBe(5100000);
    expect(calculateRequestedLeaveDays('2026-06-01', '2026-06-05', 'Full Day')).toBe(5);
    expect(calculateRequestedLeaveDays('2026-06-01', '2026-06-01', 'First Half')).toBe(0.5);
  });

  it('detects overlapping asset assignments', () => {
    const existing = [{ assetId: 'ast-1', assignedDate: '2026-01-01', returnedDate: '2026-03-01' }];
    expect(hasAssetAssignmentConflict(existing, 'ast-1', '2026-02-01', '2026-04-01')).toBe(true);
    expect(hasAssetAssignmentConflict(existing, 'ast-1', '2026-03-02', '2026-05-01')).toBe(false);
  });

  it('computes project profitability separating invoiced revenue, collections, and cost', () => {
    const proj = { id: 'p1', originalBudgetPaise: 50000000 } as Project;
    const invoices = [{ projectId: 'p1', status: 'Partially Paid', totalPaise: 20000000, creditNotePaise: 0, paidPaise: 12000000 }] as Invoice[];
    const ts = [{ projectId: 'p1', status: 'Approved', durationMinutes: 600, costRateSnapshotPaise: 50000 }] as TimesheetEntry[];
    expect(calculateTimesheetLabourCostPaise(ts[0])).toBe(500000);
    const prof = calculateProjectProfitability(proj, [], invoices, ts, [], 10);
    expect(prof.netInvoicedPaise).toBe(20000000);
    expect(prof.collectedPaise).toBe(12000000);
    expect(prof.outstandingPaise).toBe(8000000);
    expect(prof.labourCostPaise).toBe(500000);
    expect(prof.overheadPaise).toBe(50000);
    expect(prof.grossContributionPaise).toBe(19450000);
  });
});

describe('Backup Validation', () => {
  it('accepts valid LEO TechFlow backup and rejects invalid payloads', () => {
    expect(validateBackupPayload(null).valid).toBe(false);
    expect(validateBackupPayload({ app: 'Other', schemaVersion: 1, tables: {} }).valid).toBe(false);
    expect(validateBackupPayload({ app: 'LEO TechFlow ERP', schemaVersion: 99, tables: {} }).valid).toBe(false);
    const ok = validateBackupPayload({ app: 'LEO TechFlow ERP', schemaVersion: 1, exportedAt: '2026-01-01', tables: { clients: [{ id: '1' }] } });
    expect(ok.valid).toBe(true);
    expect(ok.recordCount).toBe(1);
  });
});
