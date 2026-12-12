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
  Palette,
  Check,
  ShieldCheck,
  UserCheck,
  CarFront,
  Bell,
} from 'lucide-react';
import { cn, getInitials } from '../../lib/utils';
import { useAuth } from '../../contexts/AuthContext';
import { canAccessRoute, getRoleConfig } from '../../lib/roles';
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
  const [phone, setPhone] = useState(user?.phone || '+91 98765 43210');
  const [language, setLanguage] = useState(localStorage.getItem('admin_language') || 'en-IN');
  const [theme, setTheme] = useState(localStorage.getItem('admin_theme') || 'light');
  const [dateFormat, setDateFormat] = useState(localStorage.getItem('admin_date_format') || 'DD/MM/YYYY');

  const roleInfo = getRoleConfig(user?.role);
  const visibleNavItems = navItems.filter((item) => canAccessRoute(user?.role, item.to));

  const handleOpenProfile = () => {
    setName(user?.name || 'Atharva Admin');
    setPhone(user?.phone || '+91 98765 43210');
    setShowProfileModal(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateUser({ name, phone });
    localStorage.setItem('admin_language', language);
    localStorage.setItem('admin_theme', theme);
    localStorage.setItem('admin_date_format', dateFormat);
    toast.success('Profile and preferences updated successfully');
    setShowProfileModal(false);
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
                className="input-field mt-1"
                placeholder="Admin Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Email Address (Read-only)</label>
                <input
                  type="email"
                  disabled
                  className="input-field mt-1 bg-slate-100 text-slate-500 cursor-not-allowed"
                  value={user?.email || 'admin@atharvatravels.com'}
                />
              </div>
              <div>
                <label className="label">Phone Number</label>
                <input
                  type="text"
                  className="input-field mt-1"
                  placeholder="+91..."
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Section: Language & Region */}
          <div className="space-y-3 pt-1 border-t border-slate-100">
            <h5 className="font-bold text-slate-700 text-xs flex items-center gap-1.5 uppercase tracking-wider">
              <Globe size={14} className="text-blue-600" />
              Language & Regional Settings
            </h5>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Display Language</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="input-field mt-1"
                >
                  <option value="en-IN">English (India)</option>
                  <option value="hi-IN">हिंदी (Hindi)</option>
                  <option value="kn-IN">ಕನ್ನಡ (Kannada)</option>
                  <option value="ta-IN">தமிழ் (Tamil)</option>
                  <option value="te-IN">తెలుగు (Telugu)</option>
                  <option value="mr-IN">मराठी (Marathi)</option>
                </select>
              </div>

              <div>
                <label className="label">Date Format</label>
                <select
                  value={dateFormat}
                  onChange={(e) => setDateFormat(e.target.value)}
                  className="input-field mt-1"
                >
                  <option value="DD/MM/YYYY">DD/MM/YYYY (Indian Standard)</option>
                  <option value="YYYY-MM-DD">YYYY-MM-DD (ISO)</option>
                  <option value="MM/DD/YYYY">MM/DD/YYYY (US)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section: Theme Appearance */}
          <div className="space-y-3 pt-1 border-t border-slate-100">
            <h5 className="font-bold text-slate-700 text-xs flex items-center gap-1.5 uppercase tracking-wider">
              <Palette size={14} className="text-blue-600" />
              Portal Appearance & Theme
            </h5>

            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={cn(
                  'p-3 rounded-xl border text-center transition-all',
                  theme === 'light'
                    ? 'border-blue-600 bg-blue-50/50 text-blue-900 font-bold ring-1 ring-blue-600 shadow-xs'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                )}
              >
                <div className="w-5 h-5 rounded-full bg-white border border-slate-300 mx-auto mb-1 flex items-center justify-center">
                  {theme === 'light' && <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />}
                </div>
                <span className="block text-[11px]">Clean White</span>
              </button>

              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={cn(
                  'p-3 rounded-xl border text-center transition-all',
                  theme === 'dark'
                    ? 'border-blue-600 bg-blue-50/50 text-blue-900 font-bold ring-1 ring-blue-600 shadow-xs'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                )}
              >
                <div className="w-5 h-5 rounded-full bg-slate-900 mx-auto mb-1 flex items-center justify-center">
                  {theme === 'dark' && <span className="w-2.5 h-2.5 rounded-full bg-blue-400" />}
                </div>
                <span className="block text-[11px]">Dark Slate</span>
              </button>

              <button
                type="button"
                onClick={() => setTheme('system')}
                className={cn(
                  'p-3 rounded-xl border text-center transition-all',
                  theme === 'system'
                    ? 'border-blue-600 bg-blue-50/50 text-blue-900 font-bold ring-1 ring-blue-600 shadow-xs'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                )}
              >
                <div className="w-5 h-5 rounded-full bg-gradient-to-r from-white to-slate-800 border border-slate-300 mx-auto mb-1 flex items-center justify-center">
                  {theme === 'system' && <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />}
                </div>
                <span className="block text-[11px]">System Auto</span>
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200/80">
            <button
              type="button"
              onClick={() => setShowProfileModal(false)}
              className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary py-2 px-5 rounded-xl font-semibold shadow-xs"
            >
              Save Preferences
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
