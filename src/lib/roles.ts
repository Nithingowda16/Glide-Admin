import { AdminRole } from '../types';

export interface RoleDefinition {
  key: AdminRole;
  label: string;
  badgeColor: string;
  description: string;
  allowedRoutes: string[];
  canWrite: boolean;
  canApproveFinance: boolean;
  canManageRoles: boolean;
  canEditSettings: boolean;
}

export const ALL_ADMIN_ROLES: AdminRole[] = [
  'SUPER_ADMIN',
  'OPERATIONS',
  'FINANCE',
  'VENDOR',
  'SUPPORT',
  'DRIVER_VEHICLE',
];

export const ROLE_CONFIG: Record<AdminRole, RoleDefinition> = {
  SUPER_ADMIN: {
    key: 'SUPER_ADMIN',
    label: 'Super Admin',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
    description: 'Full platform control across all modules, finances, settings, and 6-role access.',
    allowedRoutes: [
      '/',
      '/vendors',
      '/companies',
      '/drivers',
      '/bookings',
      '/trips',
      '/livetrips',
      '/live-trips',
      '/wallets',
      '/reports',
      '/support',
      '/audit',
      '/settings',
      '/customers',
      '/vehicles',
      '/vehicles/register', '/drivers/register',
      '/payments',
      '/refunds',
      '/commission',
      '/payables',
      '/payouts',
      '/notifications',
    ],
    canWrite: true,
    canApproveFinance: true,
    canManageRoles: true,
    canEditSettings: true,
  },
  OPERATIONS: {
    key: 'OPERATIONS',
    label: 'Operations',
    badgeColor: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
    description: 'Live trip dispatch, companies, customers, fleet coordination, and ops reports.',
    allowedRoutes: [
      '/',
      '/vendors',
      '/companies',
      '/drivers',
      '/bookings',
      '/trips',
      '/livetrips',
      '/live-trips',
      '/reports',
      '/support',
      '/customers',
      '/vehicles',
      '/notifications',
    ],
    canWrite: true,
    canApproveFinance: false,
    canManageRoles: false,
    canEditSettings: false,
  },
  FINANCE: {
    key: 'FINANCE',
    label: 'Finance',
    badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    description: 'Payments, refunds, wallets, commission, payables, payouts, and financial reports.',
    allowedRoutes: [
      '/',
      '/wallets',
      '/reports',
      '/vendors',
      '/companies',
      '/payments',
      '/refunds',
      '/commission',
      '/payables',
      '/payouts',
    ],
    canWrite: true,
    canApproveFinance: true,
    canManageRoles: false,
    canEditSettings: false,
  },
  VENDOR: {
    key: 'VENDOR',
    label: 'Vendor Admin',
    badgeColor: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    description: 'Vendor company management, vendor trips, wallet balances, and reports.',
    allowedRoutes: [
      '/',
      '/vendors',
      '/companies',
      '/bookings',
      '/trips',
      '/livetrips',
      '/wallets',
      '/reports',
      '/support',
      '/notifications',
    ],
    canWrite: true,
    canApproveFinance: false,
    canManageRoles: false,
    canEditSettings: false,
  },
  SUPPORT: {
    key: 'SUPPORT',
    label: 'Support',
    badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
    description: 'Customer & trip helpdesk, driver lookup, refund requests, and notifications.',
    allowedRoutes: [
      '/',
      '/support',
      '/bookings',
      '/trips',
      '/livetrips',
      '/drivers',
      '/customers',
      '/refunds',
      '/notifications',
    ],
    canWrite: false,
    canApproveFinance: false,
    canManageRoles: false,
    canEditSettings: false,
  },
  DRIVER_VEHICLE: {
    key: 'DRIVER_VEHICLE',
    label: 'Driver & Vehicle Management',
    badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
    description: 'Driver onboarding, vehicle fleet assignments, induction, and reports.',
    allowedRoutes: [
      '/',
      '/vehicles',
      '/vehicles/register',
      '/drivers',
      '/drivers/register',
      '/driver-induction',
      '/vehicle-induction',
      '/reports',
      '/notifications',
    ],
    canWrite: true,
    canApproveFinance: false,
    canManageRoles: false,
    canEditSettings: false,
  },
};

export function normalizeRole(role?: string | null): AdminRole {
  const upper = (role || 'SUPER_ADMIN').toUpperCase();
  if (upper === 'OWNER' || upper === 'ADMIN' || upper === 'SUPER_ADMIN') return 'SUPER_ADMIN';
  if (upper === 'SUPERVISOR' || upper === 'OPERATIONS') return 'OPERATIONS';
  if (upper === 'TRANSPORT_TEAM' || upper === 'DRIVER_VEHICLE') return 'DRIVER_VEHICLE';
  if (upper === 'AUDITOR') return 'FINANCE';
  if (upper in ROLE_CONFIG) return upper as AdminRole;
  return 'SUPPORT';
}

export function canAccessRoute(role: string | undefined, path: string): boolean {
  const normalized = normalizeRole(role);
  return ROLE_CONFIG[normalized].allowedRoutes.includes(path);
}

export function getRoleConfig(role?: string): RoleDefinition {
  return ROLE_CONFIG[normalizeRole(role)];
}
