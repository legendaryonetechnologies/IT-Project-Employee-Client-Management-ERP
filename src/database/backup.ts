import { db } from './db';

export const BACKUP_SCHEMA_VERSION = 1;

export interface BackupPayload {
  app: 'LEO TechFlow ERP';
  schemaVersion: number;
  exportedAt: string;
  tables: Record<string, unknown[]>;
}

const BACKUP_TABLE_NAMES = [
  'branches', 'departments', 'teams', 'employees', 'employeeSkills',
  'holidays', 'attendance', 'leaveTypes', 'leaveRequests', 'performanceReviews',
  'payrollRecords', 'jobOpenings', 'candidates', 'onboardingRecords', 'offboardingRecords',
  'clients', 'clientContacts', 'leads', 'proposals', 'contracts',
  'projects', 'milestones', 'requirements', 'changeRequests', 'risks', 'clientApprovals',
  'epics', 'tasks', 'taskComments', 'sprints', 'bugs', 'testCases', 'testRuns',
  'releases', 'technicalDocuments', 'resourceAllocations', 'timesheets',
  'slaPlans', 'supportTickets', 'supportWorkOrders', 'maintenanceContracts', 'recurringServices',
  'assets', 'assetAssignments', 'softwareSubscriptions', 'vendors',
  'invoices', 'customerPayments', 'reimbursements', 'vendorExpenses', 'vendorPayments',
  'documents', 'notifications', 'activityLogs', 'sequences', 'settings',
] as const;

export async function createBackupPayload(): Promise<BackupPayload> {
  const tables: Record<string, unknown[]> = {};
  for (const name of BACKUP_TABLE_NAMES) {
    const table = (db as unknown as Record<string, { toArray: () => Promise<unknown[]> }>)[name];
    tables[name] = await table.toArray();
  }
  return {
    app: 'LEO TechFlow ERP',
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    tables,
  };
}

export function validateBackupPayload(raw: unknown): {
  valid: boolean;
  error?: string;
  payload?: BackupPayload;
  recordCount?: number;
} {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Backup file is not a valid JSON object.' };
  }
  const obj = raw as Partial<BackupPayload>;
  if (obj.app !== 'LEO TechFlow ERP') {
    return { valid: false, error: 'File is not a recognized LEO TechFlow ERP backup.' };
  }
  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion > BACKUP_SCHEMA_VERSION) {
    return { valid: false, error: `Unsupported backup schema version: ${String(obj.schemaVersion)}.` };
  }
  if (!obj.tables || typeof obj.tables !== 'object') {
    return { valid: false, error: 'Backup is missing table data.' };
  }
  let recordCount = 0;
  for (const name of Object.keys(obj.tables)) {
    const arr = obj.tables[name];
    if (!Array.isArray(arr)) {
      return { valid: false, error: `Table "${name}" in backup is not an array.` };
    }
    recordCount += arr.length;
  }
  return { valid: true, payload: obj as BackupPayload, recordCount };
}

export async function restoreBackupPayload(payload: BackupPayload): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const name of BACKUP_TABLE_NAMES) {
      const table = (db as unknown as Record<string, { clear: () => Promise<void>; bulkPut: (rows: unknown[]) => Promise<void> }>)[name];
      if (!table) continue;
      await table.clear();
      const rows = payload.tables[name];
      if (Array.isArray(rows) && rows.length > 0) {
        await table.bulkPut(rows);
      }
    }
  });
}

export async function clearAllTables(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear();
    }
  });
}
