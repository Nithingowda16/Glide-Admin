import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../lib/api';
import { formatDateTime } from '../lib/utils';
import { Notification } from '../types';
import { Bell, CheckCheck, Check, AlertCircle, Info, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';

export const Notifications: React.FC = () => {
  const queryClient = useQueryClient();
  const [filterType, setFilterType] = useState('ALL');

  const { data, isLoading } = useQuery({
    queryKey: ['adminNotifications', filterType],
    queryFn: () =>
      adminApi.getNotifications({
        type: filterType !== 'ALL' ? filterType : undefined,
      }),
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

  const notifications: Notification[] = data?.data?.data || [];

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
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Admin Notifications</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Operational alerts, wallet threshold warnings, and critical system dispatches
          </p>
        </div>
        <button
          onClick={() => markAllMutation.mutate()}
          disabled={markAllMutation.isPending}
          className="btn-secondary text-xs"
        >
          <CheckCheck size={16} />
          Mark All as Read
        </button>
      </div>

      <div className="flex items-center gap-2">
        {['ALL', 'ALERT', 'ERROR', 'INFO'].map((t) => (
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
        {notifications.length === 0 ? (
          <div className="card p-12 text-center text-slate-400">
            <Bell size={32} className="mx-auto mb-2 text-slate-300" />
            <p className="font-semibold text-slate-600">All caught up</p>
            <p className="text-xs">No notifications to display</p>
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className={`card p-4 flex items-start gap-3 transition-colors ${
                n.isRead ? 'bg-white' : 'bg-amber-50/30 border-amber-200'
              }`}
            >
              <div className="p-2 rounded-lg bg-slate-50 flex-shrink-0 mt-0.5">
                {getIcon(n.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-slate-900">{n.title}</h4>
                  <span className="text-[11px] text-slate-400">
                    {formatDateTime(n.createdAt)}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                {n.relatedEntity && (
                  <span className="inline-block mt-2 font-mono text-[10px] uppercase font-semibold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                    {n.relatedEntity}: {n.relatedId}
                  </span>
                )}
              </div>
              {!n.isRead && (
                <button
                  onClick={() => markOneMutation.mutate(n.id)}
                  className="p-1 rounded text-slate-400 hover:text-emerald-600 hover:bg-slate-100 transition"
                  title="Mark as read"
                >
                  <Check size={16} />
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
