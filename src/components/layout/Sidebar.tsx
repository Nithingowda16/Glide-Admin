import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Car,
  CalendarCheck,
  Radio,
  Wallet,
  BarChart3,
  Headphones,
  FileText,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  User as UserIcon,
  Globe,
  Check,
  ShieldCheck,
  UserCheck,
  CarFront,
  Bell,
} from 'lucide-react';
import { cn, getInitials } from '../../lib/utils';
import { useAuth } from '../../contexts/AuthContext';
import { canAccessRoute, getRoleConfig } from '../../lib/roles';
import { updateAdminProfileNameInNeon } from '../../lib/neonAdminClient';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Modal } from '../ui/Modal';
import toast from 'react-hot-toast';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

const navItems = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/' },
  { label: 'Vendors', icon: Building2, to: '/vendors' },
  { label: 'Vehicles', icon: Car, to: '/vehicles' },
  { label: 'Drivers', icon: UserIcon, to: '/drivers' },
  { label: 'Driver Induction', icon: UserCheck, to: '/driver-induction' },
  { label: 'Vehicle Induction', icon: CarFront, to: '/vehicle-induction' },
  { label: 'Booking', icon: CalendarCheck, to: '/bookings' },
  { label: 'Live Trips', icon: Radio, to: '/livetrips' },
  { label: 'Wallets', icon: Wallet, to: '/wallets' },
  { label: 'Reports', icon: BarChart3, to: '/reports' },
  { label: 'Notifications', icon: Bell, to: '/notifications' },
  { label: 'Support', icon: Headphones, to: '/support' },
  { label: 'Audit Logs', icon: FileText, to: '/audit' },
  { label: 'Settings', icon: Settings, to: '/settings' },
];

export const Sidebar: React.FC<SidebarProps> = ({ collapsed, onToggle }) => {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  // Profile & Preferences state
  const [name, setName] = useState(user?.name || 'Atharva Admin');
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const roleInfo = getRoleConfig(user?.role);
  const visibleNavItems = navItems.filter((item) => canAccessRoute(user?.role, item.to));

  const handleOpenProfile = () => {
    setName(user?.name || 'Atharva Admin');
    setIsEditingProfile(false);
    setShowProfileModal(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      toast.error('Please enter your full name');
      return;
    }
    setIsSavingProfile(true);
    try {
      await updateAdminProfileNameInNeon(user?.id, user?.email, cleanName);
      updateUser({ name: cleanName });
      setIsEditingProfile(false);
      toast.success('Profile updated and saved to database');
    } catch {
      toast.error('Failed to save profile name');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleConfirmLogout = async () => {
    setShowLogoutConfirm(false);
    await logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  return (
    <aside
      className={cn(
        'flex flex-col bg-white border-r border-slate-200 transition-all duration-200 flex-shrink-0 z-20 shadow-sm',
        collapsed ? 'w-16' : 'w-60'
      )}
      style={{ minHeight: '100vh' }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-4 border-b border-slate-200/80 bg-white">
        <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-white flex items-center justify-center p-1.5 border border-slate-200 shadow-sm">
          <img src="/logo.png" alt="Glide Logo" className="w-full h-full object-contain" />
        </div>
        {!collapsed && (
          <div>
            <span className="text-slate-900 font-extrabold text-base tracking-tight">Glide</span>
            <span className="text-amber-600 text-xs font-bold block leading-none">
              Admin Portal
            </span>
          </div>
        )}
        <button
          onClick={onToggle}
          className="ml-auto p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors flex-shrink-0"
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-3 px-2 space-y-1 overflow-y-auto bg-white">
        {visibleNavItems.map(({ label, icon: Icon, to }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cn(
                'sidebar-link',
                isActive && 'active',
                collapsed && 'justify-center px-2'
              )
            }
            title={collapsed ? label : undefined}
          >
            <Icon size={18} className="flex-shrink-0" />
            {!collapsed && <span className="truncate">{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* User Profile */}
      <div className="border-t border-slate-200 p-2.5 bg-slate-50/70">
        <div
          className={cn(
            'flex items-center gap-2',
            collapsed && 'justify-center'
          )}
        >
          <div
            onClick={handleOpenProfile}
            className="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer hover:bg-slate-200/60 p-1.5 rounded-xl transition-all group"
            title="Click to view & edit admin profile, language, and theme"
          >
            <div className="w-8 h-8 rounded-full bg-amber-500 group-hover:ring-2 group-hover:ring-blue-400 flex items-center justify-center text-white text-xs font-bold flex-shrink-0 shadow-sm transition-all">
              {user ? getInitials(name || user.name || user.email) : 'A'}
            </div>
            {!collapsed && (
              <div className="flex-1 min-w-0 text-left">
                <p className="text-slate-900 text-xs font-bold truncate leading-tight group-hover:text-blue-600 transition-colors">
                  {name || user?.name || user?.email}
                </p>
                <span
                  className={cn(
                    'inline-block mt-0.5 px-1.5 py-0.2 rounded text-[10px] font-bold border',
                    roleInfo.badgeColor
                  )}
                >
                  {roleInfo.label}
                </span>
              </div>
            )}
          </div>

          {!collapsed && (
            <button
              onClick={() => setShowLogoutConfirm(true)}
              className="text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg p-1.5 transition-colors flex-shrink-0"
              title="Logout"
            >
              <LogOut size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Profile & Preferences Modal */}
      <Modal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        title="Admin Profile & Preferences"
        size="md"
      >
        <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
          {/* User Header */}
          <div className="flex items-center gap-3 p-3.5 bg-gradient-to-r from-blue-50 to-indigo-50/40 rounded-2xl border border-blue-100">
            <div className="w-12 h-12 rounded-full bg-amber-500 text-white font-bold text-base flex items-center justify-center shadow-xs">
              {user ? getInitials(name || user.email) : 'AA'}
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-bold text-slate-900">{name || 'Administrator'}</h4>
              <p className="text-xs text-slate-500 truncate">{user?.email || 'admin@atharvatravels.com'}</p>
              <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold text-blue-700 bg-blue-100/70 px-2 py-0.5 rounded-full border border-blue-200">
                <ShieldCheck size={11} />
                {roleInfo.label}
              </span>
            </div>
          </div>

          {/* Section: Profile Info */}
          <div className="space-y-3">
            <h5 className="font-bold text-slate-700 text-xs flex items-center gap-1.5 uppercase tracking-wider">
              <UserIcon size={14} className="text-blue-600" />
              Account Details
            </h5>

            <div>
              <label className="label">Full Name</label>
              <input
                type="text"
                required
                disabled={!isEditingProfile}
                className={cn(
                  'input-field mt-1',
                  !isEditingProfile && 'bg-slate-100 text-slate-500 cursor-not-allowed'
                )}
                placeholder="Admin Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div>
              <label className="label">Email Address (Read-only)</label>
              <input
                type="email"
                disabled
                className="input-field mt-1 bg-slate-100 text-slate-500 cursor-not-allowed"
                value={user?.email || 'admin@atharvatravels.com'}
              />
            </div>
          </div>

          {/* Section: Language */}
          <div className="space-y-3 pt-1 border-t border-slate-100">
            <h5 className="font-bold text-slate-700 text-xs flex items-center gap-1.5 uppercase tracking-wider">
              <Globe size={14} className="text-blue-600" />
              Language
            </h5>

            <div>
              <label className="label">Display Language</label>
              <select
                value="en-IN"
                disabled
                className="input-field mt-1 bg-slate-100 text-slate-600 cursor-not-allowed"
              >
                <option value="en-IN">English</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200/80">
            <button
              type="button"
              onClick={() => setIsEditingProfile(true)}
              className={cn(
                'px-4 py-2 rounded-xl font-semibold border transition',
                isEditingProfile
                  ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-default'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              )}
              disabled={isEditingProfile}
            >
              Change
            </button>
            <button
              type="submit"
              disabled={!isEditingProfile || isSavingProfile}
              className={cn(
                'py-2 px-5 rounded-xl font-semibold shadow-xs transition',
                isEditingProfile && !isSavingProfile
                  ? 'btn-primary'
                  : 'bg-slate-300 text-slate-500 cursor-not-allowed'
              )}
            >
              {isSavingProfile ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Logout Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        onConfirm={handleConfirmLogout}
        title="Confirm Logout"
        message="Are you sure you want to end your current session and log out of Glide Admin Portal?"
        confirmLabel="Yes, Logout"
        cancelLabel="Cancel"
        variant="danger"
      />
    </aside>
  );
};
