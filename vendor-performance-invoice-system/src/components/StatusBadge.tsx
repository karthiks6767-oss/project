import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileCheck2,
  Truck,
  XCircle,
} from 'lucide-react';

interface StatusBadgeProps {
  status: string;
}

type StyleRule = {
  classes: string;
  Icon: React.ComponentType<{ className?: string }>;
};

const STATUS_MAP: Record<string, StyleRule> = {
  Active: { classes: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 },
  Passed: { classes: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 },
  Approved: { classes: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 },
  Paid: { classes: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 },
  Matched: { classes: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: FileCheck2 },
  Delivered: { classes: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 },
  Accepted: { classes: 'bg-blue-50 text-blue-700 border-blue-200', Icon: CheckCircle2 },
  Closed: { classes: 'bg-slate-100 text-slate-700 border-slate-200', Icon: CheckCircle2 },
  'In Transit': { classes: 'bg-blue-50 text-blue-700 border-blue-200', Icon: Truck },
  'Picked Up': { classes: 'bg-blue-50 text-blue-700 border-blue-200', Icon: Truck },
  'Out for Delivery': { classes: 'bg-purple-50 text-purple-700 border-purple-200', Icon: Truck },
  Scheduled: { classes: 'bg-purple-50 text-purple-700 border-purple-200', Icon: Clock },
  Processing: { classes: 'bg-blue-50 text-blue-700 border-blue-200', Icon: Clock },
  Submitted: { classes: 'bg-blue-50 text-blue-700 border-blue-200', Icon: Clock },
  'Pending Response': { classes: 'bg-amber-50 text-amber-800 border-amber-200', Icon: Clock },
  'Under Review': { classes: 'bg-amber-50 text-amber-800 border-amber-200', Icon: Clock },
  'Pending GRN': { classes: 'bg-amber-50 text-amber-800 border-amber-200', Icon: Clock },
  Partial: { classes: 'bg-amber-50 text-amber-800 border-amber-200', Icon: AlertTriangle },
  'Variance Detected': { classes: 'bg-amber-50 text-amber-800 border-amber-200', Icon: AlertTriangle },
  Delayed: { classes: 'bg-red-50 text-red-700 border-red-200', Icon: AlertTriangle },
  Overdue: { classes: 'bg-red-50 text-red-700 border-red-200', Icon: AlertTriangle },
  Rejected: { classes: 'bg-red-50 text-red-700 border-red-200', Icon: XCircle },
  Failed: { classes: 'bg-red-50 text-red-700 border-red-200', Icon: XCircle },
  Suspended: { classes: 'bg-red-50 text-red-700 border-red-200', Icon: XCircle },
  'Low Risk': { classes: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 },
  'Moderate Risk': { classes: 'bg-amber-50 text-amber-800 border-amber-200', Icon: AlertTriangle },
  'Elevated Risk': { classes: 'bg-red-50 text-red-700 border-red-200', Icon: AlertTriangle },
  'Verified On-Time': { classes: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 },
  'Minor Delay': { classes: 'bg-amber-50 text-amber-800 border-amber-200', Icon: Clock },
  'Quality Escalation': { classes: 'bg-red-50 text-red-700 border-red-200', Icon: AlertTriangle },
  'Approved Partner': { classes: 'bg-blue-50 text-blue-700 border-blue-200', Icon: CheckCircle2 },
  'Pre-Evaluation Candidate': { classes: 'bg-purple-50 text-purple-700 border-purple-200', Icon: FileCheck2 },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const rule = STATUS_MAP[status] || {
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    Icon: Clock,
  };
  const { Icon } = rule;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${rule.classes}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
};
