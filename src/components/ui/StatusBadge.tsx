import React from 'react';
import { cn } from '../../lib/utils';

interface StatusBadgeProps {
  status: string;
  className?: string;
}

const statusConfig: Record<string, { label: string; className: string }> = {
  // Active states
  ACTIVE: { label: 'Active', className: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  active: { label: 'Active', className: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  // Inactive states
  INACTIVE: { label: 'Inactive', className: 'bg-slate-100 text-slate-600 border-slate-200' },
  inactive: { label: 'Inactive', className: 'bg-slate-100 text-slate-600 border-slate-200' },
  // Trip statuses
  PENDING: { label: 'Pending', className: 'bg-amber-100 text-amber-700 border-amber-200' },
  SEARCHING_DRIVER: { label: 'Searching Driver', className: 'bg-amber-100 text-amber-800 border-amber-300 animate-pulse' },
  DRIVER_ASSIGNED: { label: 'Driver Assigned', className: 'bg-blue-100 text-blue-700 border-blue-200' },
  ACCEPTED: { label: 'Accepted', className: 'bg-blue-100 text-blue-700 border-blue-200' },
  EN_ROUTE: { label: 'En Route', className: 'bg-indigo-100 text-indigo-700 border-indigo-200' },
  ARRIVED: { label: 'Arrived', className: 'bg-purple-100 text-purple-700 border-purple-200' },
  STARTED: { label: 'Started', className: 'bg-cyan-100 text-cyan-700 border-cyan-200' },
  COMPLETED: { label: 'Completed', className: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  CANCELLED: { label: 'Cancelled', className: 'bg-red-100 text-red-700 border-red-200' },
  // Payment statuses
  PAID: { label: 'Paid', className: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  FAILED: { label: 'Failed', className: 'bg-red-100 text-red-700 border-red-200' },
  REFUNDED: { label: 'Refunded', className: 'bg-orange-100 text-orange-700 border-orange-200' },
  // Payout statuses
  SCHEDULED: { label: 'Scheduled', className: 'bg-blue-100 text-blue-700 border-blue-200' },
  PROCESSING: { label: 'Processing', className: 'bg-indigo-100 text-indigo-700 border-indigo-200' },
  REVERSED: { label: 'Reversed', className: 'bg-orange-100 text-orange-700 border-orange-200' },
  // Wallet
  CREDIT: { label: 'Credit', className: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  DEBIT: { label: 'Debit', className: 'bg-red-100 text-red-700 border-red-200' },
  // Verified
  verified: { label: 'Verified', className: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  unverified: { label: 'Unverified', className: 'bg-red-100 text-red-700 border-red-200' },
  // Generic
  true: { label: 'Yes', className: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  false: { label: 'No', className: 'bg-red-100 text-red-700 border-red-200' },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className }) => {
  const config = statusConfig[status] || {
    label: status,
    className: 'bg-slate-100 text-slate-600 border-slate-200',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border',
        config.className,
        className
      )}
    >
      {config.label}
    </span>
  );
};
