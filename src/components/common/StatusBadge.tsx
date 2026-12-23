import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  MinusCircle,
  PlayCircle,
  ShieldAlert,
} from 'lucide-react';
import { cn } from '@/utils/cn';

type Tone = 'completed' | 'progress' | 'pending' | 'blocked' | 'review' | 'inactive';

const STATUS_TONE_MAP: Record<string, Tone> = {
  // Completed / Positive
  Active: 'completed',
  Approved: 'completed',
  'Recorded Approved': 'completed',
  'Recorded Accepted': 'completed',
  'Recorded Paid — Demo': 'completed',
  'Recorded Reimbursed': 'completed',
  Accepted: 'completed',
  Completed: 'completed',
  Closed: 'completed',
  Done: 'completed',
  Paid: 'completed',
  Verified: 'completed',
  Resolved: 'completed',
  Won: 'completed',
  Converted: 'completed',
  Available: 'completed',
  Present: 'completed',
  Ready: 'completed',
  'Ready — Demo Record': 'completed',
  'Released — Demo Record': 'completed',
  'Passed — Demo Record': 'completed',
  'On Track': 'completed',
  Billed: 'completed',
  Renewed: 'completed',
  'Work From Home': 'completed',

  // In Progress
  'In Progress': 'progress',
  'In Development': 'progress',
  'In Preparation': 'progress',
  Assigned: 'progress',
  Contacted: 'progress',
  Qualified: 'progress',
  Discovery: 'progress',
  Implementing: 'progress',
  Issued: 'progress',
  'Proposal Issued': 'progress',
  'Proposal Prepared': 'progress',
  'Proposal Under Preparation': 'progress',
  Submitted: 'progress',
  Testing: 'progress',
  'Half Day': 'progress',
  Open: 'progress',
  Scheduled: 'progress',
  'Interview Scheduled': 'progress',
  'Interview Completed': 'progress',
  'Partially Paid': 'progress',
  Planned: 'progress',
  Screening: 'progress',

  // Pending / Warning
  Pending: 'pending',
  'Approval Pending': 'pending',
  'Decision Pending': 'pending',
  'Retest Pending': 'pending',
  'Replacement Pending': 'pending',
  'Awaiting Assignment': 'pending',
  'Awaiting Client': 'pending',
  'Awaiting Review': 'pending',
  'Attention Required': 'pending',
  'Expiring Soon': 'pending',
  'Notice Period': 'pending',
  'On Leave': 'pending',
  'Returned for Correction': 'pending',
  'Changes Requested': 'pending',
  'Under Repair': 'pending',
  Unpaid: 'pending',
  Negotiation: 'pending',
  'Self-Reported': 'pending',
  'Action Planned': 'pending',
  Medium: 'pending',

  // Blocked / Critical / Error
  Blocked: 'blocked',
  Overdue: 'blocked',
  Rejected: 'blocked',
  Lost: 'blocked',
  Escalated: 'blocked',
  Expired: 'blocked',
  Absent: 'blocked',
  'Failed — Demo Record': 'blocked',
  Critical: 'blocked',
  High: 'blocked',
  Reopened: 'blocked',
  Voided: 'blocked',
  Cancelled: 'blocked',

  // Review Required
  'Review Pending': 'review',
  'Internal Review': 'review',
  'Under Review': 'review',
  'Under Assessment': 'review',
  'Client Review': 'review',
  'Code Review': 'review',
  'Manager Review': 'review',
  'Manager Reviewed': 'review',
  'Self-Assessment Submitted': 'review',
  'Acknowledged': 'review',
  'Recorded Offer': 'review',
  'Requirements Recorded': 'review',
  Confirmed: 'review',

  // Inactive / Neutral
  Draft: 'inactive',
  Backlog: 'inactive',
  'To Do': 'inactive',
  'Not Started': 'inactive',
  'Not Run': 'inactive',
  'On Hold': 'inactive',
  Inactive: 'inactive',
  Archived: 'inactive',
  Deferred: 'inactive',
  Suspended: 'inactive',
  Offboarded: 'inactive',
  Retired: 'inactive',
  Returned: 'inactive',
  Skipped: 'inactive',
  Withdrawn: 'inactive',
  Low: 'inactive',
  New: 'inactive',
  'New Opportunity': 'inactive',
  Prospect: 'inactive',
  Proposed: 'inactive',
  Paused: 'inactive',
  Initiated: 'inactive',
};

const TONE_STYLES: Record<Tone, string> = {
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
  progress: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/60',
  pending: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
  blocked: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800/60',
  review: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800/60',
  inactive: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700',
};

const TONE_ICON: Record<Tone, React.ComponentType<{ className?: string }>> = {
  completed: CheckCircle2,
  progress: PlayCircle,
  pending: Clock,
  blocked: AlertCircle,
  review: Eye,
  inactive: MinusCircle,
};

export function StatusBadge({
  status,
  className,
  showIcon = true,
}: {
  status: string;
  className?: string;
  showIcon?: boolean;
}) {
  const tone = STATUS_TONE_MAP[status] ?? 'inactive';
  const Icon = TONE_ICON[tone];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11.5px] font-medium whitespace-nowrap leading-4',
        TONE_STYLES[tone],
        className
      )}
    >
      {showIcon && <Icon className="h-3 w-3 shrink-0" />}
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const icon =
    priority === 'Critical' ? (
      <ShieldAlert className="h-3 w-3 shrink-0" />
    ) : undefined;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap',
        priority === 'Critical' && 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800/60',
        priority === 'High' && 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
        priority === 'Medium' && 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/60',
        priority === 'Low' && 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700'
      )}
    >
      {icon}
      {priority}
    </span>
  );
}
