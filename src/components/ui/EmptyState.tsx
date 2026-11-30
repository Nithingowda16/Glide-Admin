import React from 'react';
import { InboxIcon } from 'lucide-react';

interface EmptyStateProps {
  title?: string;
  message?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title = 'No data found',
  message = 'There are no records to display.',
  action,
  icon,
}) => (
  <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
    <div className="mb-4 text-slate-300">
      {icon || (
        <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
          <circle cx="40" cy="40" r="40" fill="#f1f5f9" />
          <rect x="22" y="28" width="36" height="28" rx="4" fill="#e2e8f0" />
          <rect x="28" y="35" width="24" height="3" rx="1.5" fill="#cbd5e1" />
          <rect x="28" y="41" width="16" height="3" rx="1.5" fill="#cbd5e1" />
          <circle cx="55" cy="52" r="10" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="2" />
          <path d="M51 52h8M55 48v8" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}
    </div>
    <h3 className="text-base font-semibold text-slate-600 mb-1">{title}</h3>
    <p className="text-sm text-slate-400 max-w-xs">{message}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  message = 'Something went wrong. Please try again.',
  onRetry,
}) => (
  <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
    <div className="mb-4">
      <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
        <circle cx="40" cy="40" r="40" fill="#fef2f2" />
        <circle cx="40" cy="40" r="20" fill="#fee2e2" />
        <path d="M40 30v12M40 46v2" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    </div>
    <h3 className="text-base font-semibold text-red-600 mb-1">Error</h3>
    <p className="text-sm text-slate-500 max-w-xs">{message}</p>
    {onRetry && (
      <button onClick={onRetry} className="btn-primary mt-4">
        Try Again
      </button>
    )}
  </div>
);
