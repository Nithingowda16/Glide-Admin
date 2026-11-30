import React from 'react';
import { ChevronRight, Home } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

const routeLabels: Record<string, string> = {
  '': 'Dashboard',
  companies: 'Companies',
  drivers: 'Drivers',
  vehicles: 'Vehicles',
  trips: 'Trips',
  payments: 'Payments',
  wallets: 'Wallets',
  commission: 'Commission',
  payables: 'Driver Payables',
  payouts: 'Payouts',
  reports: 'Reports',
  notifications: 'Notifications',
  audit: 'Audit Logs',
  settings: 'Settings',
};

export const Breadcrumbs: React.FC = () => {
  const location = useLocation();
  const segments = location.pathname.split('/').filter(Boolean);

  return (
    <nav className="flex items-center gap-1 text-sm text-muted">
      <Link to="/" className="hover:text-primary transition-colors">
        <Home size={14} />
      </Link>
      {segments.map((seg, i) => {
        const path = '/' + segments.slice(0, i + 1).join('/');
        const label = routeLabels[seg] || seg;
        const isLast = i === segments.length - 1;

        return (
          <React.Fragment key={path}>
            <ChevronRight size={12} className="text-slate-300" />
            {isLast ? (
              <span className="text-primary font-medium">{label}</span>
            ) : (
              <Link to={path} className="hover:text-primary transition-colors">
                {label}
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
};
