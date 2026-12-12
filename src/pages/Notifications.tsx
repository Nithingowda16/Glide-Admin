import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { getRoleConfig } from '../lib/roles';
import { formatDateTime } from '../lib/utils';
import { Modal } from '../components/ui/Modal';
import {
  Bell,
  CheckCheck,
  Check,
  AlertCircle,
  Info,
  ShieldAlert,
  Plus,
  Send,
  MessageSquare,
  Users,
  Building2,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';

const ADMIN_CHANNELS = [
  { id: 'all-admins', label: 'All Admins', role: 'Broadcast' },
  { id: 'role-super-admin', label: 'Super Admin', role: 'Admin' },
  { id: 'role-operations', label: 'Operations Admin', role: 'Admin' },
  { id: 'role-finance', label: 'Finance Admin', role: 'Admin' },
  { id: 'role-support', label: 'Support Admin', role: 'Admin' },
];

export const Notifications: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'notifications' | 'chat'>('notifications');
  const [filterType, setFilterType] = useState('ALL');
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Create Notification Form
  const [notifForm, setNotifForm] = useState({
    title: '',
    message: '',
    type: 'INFO',
    recipientGroup: 'ALL',
    recipientName: 'All Admins & Vendors',
  });

  // Chat State
  const [selectedChannel, setSelectedChannel] = useState<{
    id: string;
    label: string;
    group: string;
  }>({ id: 'all-admins', label: 'All Admins', group: 'Admin' });
  const [chatInput, setChatInput] = useState('');

  const { data: companiesData } = useQuery({
    queryKey: ['companiesListForNotif'],
    queryFn: () => adminApi.getCompanies({ limit: 100 }),
  });
  const vendors: any[] = companiesData?.data?.data || [];

  const { data, isLoading } = useQuery({
    queryKey: ['adminNotifications', filterType],
    queryFn: () =>
      adminApi.getNotifications({
        type: filterType !== 'ALL' ? filterType : undefined,
      }),
    refetchInterval: 5000,
  });

  const { data: chatData, isLoading: chatLoading } = useQuery({
    queryKey: ['adminChatMessages', selectedChannel.id],
    queryFn: () => adminApi.getChatMessages(selectedChannel.id),
    enabled: activeTab === 'chat',
    refetchInterval: 4000,
  });

  const notifications: any[] = data?.data?.data || [];
  const chatMessages: any[] = chatData?.data?.data || [];

  const syncDocsMutation = useMutation({
    mutationFn: () => adminApi.syncDocumentAlertNotifications(),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['adminNotifications'] });
      const count = res?.data?.synced ?? 0;
      toast.success(`Synced ${count} document alert(s) from Neon DB`);
    },
    onError: () => {
      toast.error('Failed to sync document alerts');
    },
  });

  useEffect(() => {
    adminApi
      .syncDocumentAlertNotifications()
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ['adminNotifications'] });
        queryClient.invalidateQueries({ queryKey: ['notifications', 'unread'] });
      })
      .catch(() => {});
  }, [queryClient]);

  const createNotifMutation = useMutation({
    mutationFn: () =>
      adminApi.createNotification({
        ...notifForm,
        senderName: user?.name || getRoleConfig(user?.role).label,
        senderRole: user?.role || 'DRIVER_VEHICLE',
      }),
    onSuccess: () => {
      toast.success('Notification sent successfully');
      queryClient.invalidateQueries({ queryKey: ['adminNotifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications', 'unread'] });
      setIsCreateOpen(false);
      setNotifForm({
        title: '',
        message: '',
        type: 'INFO',
        recipientGroup: 'ALL',
        recipientName: 'All Admins & Vendors',
      });
    },
    onError: () => {
      toast.error('Failed to send notification');
    },
  });

  const markOneMutation = useMutation({
    mutationFn: (id: string) => adminApi.markNotificationRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminNotifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications', 'unread'] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: () => adminApi.markAllRead(),
    onSuccess: () => {
      toast.success('All notifications marked as read');
      queryClient.invalidateQueries({ queryKey: ['adminNotifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications', 'unread'] });
    },
  });

  const sendChatMutation = useMutation({
    mutationFn: (message: string) =>
      adminApi.sendChatMessage({
        channel: selectedChannel.id,
        recipientName: selectedChannel.label,
        senderName: user?.name || getRoleConfig(user?.role).label,
        senderRole: getRoleConfig(user?.role).label,
        message,
      }),
    onSuccess: () => {
      setChatInput('');
      queryClient.invalidateQueries({ queryKey: ['adminChatMessages', selectedChannel.id] });
    },
    onError: () => {
      toast.error('Failed to send message');
    },
  });

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const msg = chatInput.trim();
    if (!msg) return;
    sendChatMutation.mutate(msg);
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'ALERT':
        return <ShieldAlert size={18} className="text-amber-500" />;
      case 'ERROR':
        return <AlertCircle size={18} className="text-red-500" />;
      default:
        return <Info size={18} className="text-blue-500" />;
    }
  };

  return (
    <div className="space-y-6 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Notifications & Chat Support</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Send alerts and chat directly with Admins and Vendors (persisted in Neon DB)
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          {activeTab === 'notifications' && (
            <>
              <button
                onClick={() => syncDocsMutation.mutate()}
                disabled={syncDocsMutation.isPending}
                className="btn-secondary text-xs"
              >
                <RefreshCw size={14} className={syncDocsMutation.isPending ? 'animate-spin' : ''} />
                Sync Doc Alerts
              </button>
              <button
                onClick={() => markAllMutation.mutate()}
                disabled={markAllMutation.isPending}
                className="btn-secondary text-xs"
              >
                <CheckCheck size={16} />
                Mark All Read
              </button>
            </>
          )}
          <button
            onClick={() => setIsCreateOpen(true)}
            className="btn-primary text-xs"
          >
            <Plus size={16} />
            Create Notification
          </button>
        </div>
      </div>

      {/* Mode Switch Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('notifications')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
            activeTab === 'notifications'
              ? 'bg-primary text-white shadow-sm'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Bell size={15} />
          Notifications
        </button>
        <button
          onClick={() => setActiveTab('chat')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
            activeTab === 'chat'
              ? 'bg-primary text-white shadow-sm'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          <MessageSquare size={15} />
          Chat Support (Admins & Vendors)
        </button>
      </div>

      {activeTab === 'notifications' ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            {['ALL', 'INFO', 'ALERT', 'ERROR'].map((t) => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                  filterType === t
                    ? 'bg-primary text-white'
                    : 'bg-white border border-border text-slate-600 hover:bg-slate-50'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {isLoading ? (
              <div className="card p-6 text-center text-sm text-slate-400">
                Loading notifications...
              </div>
            ) : notifications.length === 0 ? (
              <div className="card p-8 text-center space-y-2">
                <Bell size={28} className="mx-auto text-slate-300" />
                <p className="text-sm font-semibold text-slate-700">No notifications found</p>
                <p className="text-xs text-slate-400">
                  Click "Create Notification" to broadcast an update to admins or vendors.
                </p>
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`card p-4 flex items-start justify-between gap-4 ${
                    n.isRead ? 'bg-white opacity-80' : 'bg-blue-50/40 border-blue-200'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">{getIcon(n.type)}</div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-slate-900">{n.title}</h3>
                        <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                          To: {n.recipientName || n.recipientGroup || 'All'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">{n.message}</p>
                      <p className="text-[11px] text-slate-400">
                        From: {n.senderName || 'Admin'} ({n.senderRole || 'ADMIN'}) •{' '}
                        {n.createdAt ? formatDateTime(n.createdAt) : ''}
                      </p>
                    </div>
                  </div>
                  {!n.isRead && (
                    <button
                      onClick={() => markOneMutation.mutate(n.id)}
                      className="text-xs font-semibold text-blue-600 hover:bg-blue-100 px-2.5 py-1 rounded-lg flex items-center gap-1 shrink-0"
                    >
                      <Check size={13} />
                      Mark Read
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 min-h-[540px]">
          {/* Channels Sidebar: Admins & Vendors only */}
          <div className="card p-3 space-y-4 overflow-y-auto max-h-[600px]">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-2 flex items-center gap-1.5">
                <Users size={12} />
                Admins
              </p>
              <div className="space-y-1">
                {ADMIN_CHANNELS.map((ch) => (
                  <button
                    key={ch.id}
                    onClick={() =>
                      setSelectedChannel({ id: ch.id, label: ch.label, group: 'Admin' })
                    }
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition flex items-center justify-between ${
                      selectedChannel.id === ch.id
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="truncate">{ch.label}</span>
                    <span className="text-[10px] text-slate-400">{ch.role}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-2 flex items-center gap-1.5">
                <Building2 size={12} />
                Vendors
              </p>
              <div className="space-y-1">
                <button
                  onClick={() =>
                    setSelectedChannel({ id: 'all-vendors', label: 'All Vendors', group: 'Vendor' })
                  }
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition ${
                    selectedChannel.id === 'all-vendors'
                      ? 'bg-blue-50 text-blue-700 border border-blue-200'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  All Vendors (Broadcast)
                </button>
                {vendors.map((v) => {
                  const chId = `vendor-${v.id}`;
                  return (
                    <button
                      key={chId}
                      onClick={() =>
                        setSelectedChannel({ id: chId, label: v.name, group: 'Vendor' })
                      }
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition truncate ${
                        selectedChannel.id === chId
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {v.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Chat Messages Panel */}
          <div className="lg:col-span-3 card flex flex-col max-h-[600px] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{selectedChannel.label}</h3>
                <p className="text-[11px] text-slate-500">
                  {selectedChannel.group} channel • Stored in Neon DB
                </p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/30">
              {chatLoading ? (
                <p className="text-xs text-slate-400 text-center py-8">Loading messages...</p>
              ) : chatMessages.length === 0 ? (
                <div className="text-center py-12 space-y-1">
                  <MessageSquare size={24} className="mx-auto text-slate-300" />
                  <p className="text-xs font-medium text-slate-500">No messages yet</p>
                  <p className="text-[11px] text-slate-400">
                    Start a conversation with {selectedChannel.label}.
                  </p>
                </div>
              ) : (
                chatMessages.map((msg) => {
                  const isMine = msg.senderName === (user?.name || getRoleConfig(user?.role).label);
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <span className="text-[10px] text-slate-400 mb-0.5 px-1">
                        {msg.senderName} ({msg.senderRole})
                      </span>
                      <div
                        className={`max-w-[75%] px-3.5 py-2 rounded-2xl text-xs shadow-sm ${
                          isMine
                            ? 'bg-blue-600 text-white rounded-br-sm'
                            : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm'
                        }`}
                      >
                        {msg.message}
                      </div>
                      <span className="text-[10px] text-slate-400 mt-0.5 px-1">
                        {msg.createdAt ? formatDateTime(msg.createdAt) : ''}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={handleSendChat}
              className="p-3 border-t border-slate-200 bg-white flex items-center gap-2"
            >
              <input
                type="text"
                placeholder={`Message ${selectedChannel.label}...`}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                className="input-field flex-1"
              />
              <button
                type="submit"
                disabled={sendChatMutation.isPending || !chatInput.trim()}
                className="btn-primary px-4 py-2.5 text-xs shrink-0"
              >
                <Send size={14} />
                Send
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Create Notification Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Create & Send Notification"
        size="lg"
        footer={
          <>
            <button onClick={() => setIsCreateOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button
              onClick={() => {
                if (!notifForm.title.trim() || !notifForm.message.trim()) {
                  toast.error('Please enter both title and message');
                  return;
                }
                createNotifMutation.mutate();
              }}
              disabled={createNotifMutation.isPending}
              className="btn-primary"
            >
              <Send size={14} />
              Send Notification
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label">Type / Priority</label>
              <select
                className="select-field"
                value={notifForm.type}
                onChange={(e) => setNotifForm({ ...notifForm, type: e.target.value })}
              >
                <option value="INFO">Info</option>
                <option value="ALERT">Alert</option>
                <option value="ERROR">Urgent / Error</option>
              </select>
            </div>
            <div>
              <label className="label">Recipient (Admins / Vendors)</label>
              <select
                className="select-field"
                value={notifForm.recipientGroup}
                onChange={(e) => {
                  const val = e.target.value;
                  const label = e.target.options[e.target.selectedIndex]?.text || val;
                  setNotifForm({ ...notifForm, recipientGroup: val, recipientName: label });
                }}
              >
                <option value="ALL">All Admins & Vendors</option>
                <option value="ALL_ADMINS">All Admins</option>
                <option value="SUPER_ADMIN">Super Admin</option>
                <option value="OPERATIONS">Operations Admin</option>
                <option value="FINANCE">Finance Admin</option>
                <option value="SUPPORT">Support Admin</option>
                <option value="ALL_VENDORS">All Vendors</option>
                {vendors.map((v) => (
                  <option key={v.id} value={`VENDOR_${v.id}`}>
                    Vendor: {v.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="label">Notification Title *</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. New Vehicle Inducted / Document Expiry Alert"
              value={notifForm.title}
              onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })}
            />
          </div>

          <div>
            <label className="label">Message *</label>
            <textarea
              className="input-field resize-none h-28"
              placeholder="Write your notification message for admins or vendors..."
              value={notifForm.message}
              onChange={(e) => setNotifForm({ ...notifForm, message: e.target.value })}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};
