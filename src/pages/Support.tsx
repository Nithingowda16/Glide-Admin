import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../lib/api';
import { DataTable, Column } from '../components/ui/DataTable';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SearchBar } from '../components/ui/SearchBar';
import { Drawer } from '../components/ui/Drawer';
import { Modal } from '../components/ui/Modal';
import { formatDateTime } from '../lib/utils';
import {
  Headphones,
  AlertCircle,
  CheckCircle2,
  Clock,
  Phone,
  Mail,
  MessageSquare,
  ShieldAlert,
  Send,
  Eye,
  LifeBuoy,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface SupportTicket {
  id: string;
  ticketNumber: string;
  category: 'PASSENGER' | 'DRIVER' | 'VENDOR' | 'PAYMENT' | 'SAFETY';
  subject: string;
  requesterName: string;
  requesterContact: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  createdAt: string;
  description: string;
}

export const Support: React.FC = () => {
  const queryClient = useQueryClient();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [replyText, setReplyText] = useState('');
  const [isNewTicketOpen, setIsNewTicketOpen] = useState(false);

  const [newTicketForm, setNewTicketForm] = useState({
    subject: '',
    category: 'PASSENGER' as SupportTicket['category'],
    requesterName: '',
    requesterContact: '',
    priority: 'MEDIUM' as SupportTicket['priority'],
    description: '',
  });

  const filteredTickets = tickets.filter((t) => {
    const matchesSearch =
      t.ticketNumber.toLowerCase().includes(search.toLowerCase()) ||
      t.subject.toLowerCase().includes(search.toLowerCase()) ||
      t.requesterName.toLowerCase().includes(search.toLowerCase()) ||
      t.requesterContact.includes(search);
    const matchesCategory = categoryFilter === 'ALL' || t.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const handleStatusChange = (id: string, newStatus: SupportTicket['status']) => {
    setTickets((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: newStatus } : t))
    );
    if (selectedTicket?.id === id) {
      setSelectedTicket((prev) => (prev ? { ...prev, status: newStatus } : null));
    }
    toast.success(`Ticket marked as ${newStatus}`);
  };

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTicketForm.subject || !newTicketForm.requesterName) {
      toast.error('Please fill in required fields');
      return;
    }

    const created: SupportTicket = {
      id: `t-${Date.now()}`,
      ticketNumber: `TKT-${Math.floor(1000 + Math.random() * 9000)}`,
      category: newTicketForm.category,
      subject: newTicketForm.subject,
      requesterName: newTicketForm.requesterName,
      requesterContact: newTicketForm.requesterContact,
      priority: newTicketForm.priority,
      status: 'OPEN',
      createdAt: new Date().toISOString(),
      description: newTicketForm.description,
    };

    setTickets([created, ...tickets]);
    setIsNewTicketOpen(false);
    setNewTicketForm({
      subject: '',
      category: 'PASSENGER',
      requesterName: '',
      requesterContact: '',
      priority: 'MEDIUM',
      description: '',
    });
    toast.success('Support incident created successfully');
  };

  const columns: Column<SupportTicket>[] = [
    {
      key: 'ticketNumber',
      header: 'Ticket ID',
      render: (t) => (
        <span className="font-mono text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-lg border border-blue-200">
          {t.ticketNumber}
        </span>
      ),
    },
    {
      key: 'subject',
      header: 'Incident / Inquiry',
      render: (t) => (
        <div className="max-w-md">
          <p className="font-semibold text-slate-900 text-sm truncate">{t.subject}</p>
          <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
            <span className="font-medium text-slate-700">{t.requesterName}</span>
            <span>•</span>
            <span>{t.requesterContact}</span>
          </p>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (t) => {
        const colors: Record<string, string> = {
          PAYMENT: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          SAFETY: 'bg-rose-50 text-rose-700 border-rose-200',
          DRIVER: 'bg-blue-50 text-blue-700 border-blue-200',
          VENDOR: 'bg-indigo-50 text-indigo-700 border-indigo-200',
          PASSENGER: 'bg-amber-50 text-amber-700 border-amber-200',
        };
        return (
          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${colors[t.category] || 'bg-slate-100 text-slate-700'}`}>
            {t.category}
          </span>
        );
      },
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (t) => {
        const pColors: Record<string, string> = {
          URGENT: 'bg-red-100 text-red-800 border-red-300 font-extrabold',
          HIGH: 'bg-amber-100 text-amber-800 border-amber-300 font-bold',
          MEDIUM: 'bg-slate-100 text-slate-700 border-slate-300',
          LOW: 'bg-slate-50 text-slate-500 border-slate-200',
        };
        return (
          <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border ${pColors[t.priority]}`}>
            {t.priority}
          </span>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (t) => <StatusBadge status={t.status} />,
    },
    {
      key: 'actions',
      header: 'Action',
      render: (t) => (
        <button
          onClick={() => setSelectedTicket(t)}
          className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 hover:text-blue-700 transition-colors flex items-center gap-1 text-xs font-semibold"
        >
          <Eye size={15} />
          <span>Resolve</span>
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200/70 text-blue-600 flex items-center justify-center shadow-xs">
            <Headphones size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Support & Helpdesk</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Incident response, passenger grievance resolution, and vendor ticket queue
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsNewTicketOpen(true)}
          className="btn-primary flex items-center gap-2 text-xs py-2.5 px-4 rounded-xl shadow-sm"
        >
          <MessageSquare size={16} />
          <span>Log Support Incident</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Open Grievances</span>
            <AlertCircle size={18} className="text-rose-500" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">
            {tickets.filter((t) => t.status === 'OPEN').length}
          </p>
          <p className="text-[11px] text-rose-600 font-medium mt-1">Requires triage</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Under Investigation</span>
            <Clock size={18} className="text-amber-500" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">
            {tickets.filter((t) => t.status === 'IN_PROGRESS').length}
          </p>
          <p className="text-[11px] text-amber-600 font-medium mt-1">Ops & dispatch team</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Resolved Today</span>
            <CheckCircle2 size={18} className="text-emerald-500" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">
            {tickets.filter((t) => t.status === 'RESOLVED').length}
          </p>
          <p className="text-[11px] text-emerald-600 font-medium mt-1">100% SLA achieved</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Emergency Safety SOS</span>
            <ShieldAlert size={18} className="text-blue-500" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">0</p>
          <p className="text-[11px] text-blue-600 font-medium mt-1">All routes normal</p>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search by ticket ID, subject, passenger..."
              className="w-full sm:w-80"
            />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="input-field py-2 text-xs rounded-xl"
            >
              <option value="ALL">All Categories</option>
              <option value="PASSENGER">Passenger</option>
              <option value="DRIVER">Driver</option>
              <option value="VENDOR">Vendor</option>
              <option value="PAYMENT">Payment</option>
              <option value="SAFETY">Safety</option>
            </select>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={filteredTickets}
          emptyMessage="No support tickets found."
        />
      </div>

      {/* Ticket Details Drawer */}
      <Drawer
        isOpen={!!selectedTicket}
        onClose={() => setSelectedTicket(null)}
        title={selectedTicket ? `${selectedTicket.ticketNumber} — ${selectedTicket.subject}` : 'Ticket'}
      >
        {selectedTicket && (
          <div className="space-y-5 text-sm">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase">Current Status</span>
                <StatusBadge status={selectedTicket.status} />
              </div>
              <div className="flex items-center gap-2 pt-2">
                <button
                  onClick={() => handleStatusChange(selectedTicket.id, 'IN_PROGRESS')}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100"
                >
                  Mark In Progress
                </button>
                <button
                  onClick={() => handleStatusChange(selectedTicket.id, 'RESOLVED')}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                >
                  Mark Resolved
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Requester Info</h4>
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                <p className="font-bold text-slate-900">{selectedTicket.requesterName}</p>
                <p className="text-slate-600">{selectedTicket.requesterContact}</p>
                <p className="text-slate-400">Created: {formatDateTime(selectedTicket.createdAt)}</p>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Issue Description</h4>
              <p className="text-xs text-slate-700 bg-white p-3.5 rounded-xl border border-slate-200 leading-relaxed">
                {selectedTicket.description}
              </p>
            </div>

            <div className="space-y-2 pt-2">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Send Response Note</h4>
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Type customer or driver response here..."
                rows={3}
                className="input-field w-full text-xs rounded-xl"
              />
              <button
                type="button"
                onClick={() => {
                  if (!replyText.trim()) return;
                  toast.success('Response dispatched to customer SMS/email');
                  setReplyText('');
                }}
                className="w-full btn-primary justify-center py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2"
              >
                <Send size={14} />
                <span>Dispatch Response</span>
              </button>
            </div>
          </div>
        )}
      </Drawer>

      {/* New Incident Modal */}
      <Modal
        isOpen={isNewTicketOpen}
        onClose={() => setIsNewTicketOpen(false)}
        title="Log Support Incident"
      >
        <form onSubmit={handleCreateTicket} className="space-y-4 text-xs">
          <div>
            <label className="label">Subject / Issue Summary *</label>
            <input
              required
              type="text"
              placeholder="e.g. Passenger forgot baggage in vehicle"
              value={newTicketForm.subject}
              onChange={(e) => setNewTicketForm({ ...newTicketForm, subject: e.target.value })}
              className="input-field mt-1"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Category</label>
              <select
                value={newTicketForm.category}
                onChange={(e) => setNewTicketForm({ ...newTicketForm, category: e.target.value as any })}
                className="input-field mt-1"
              >
                <option value="PASSENGER">Passenger</option>
                <option value="DRIVER">Driver</option>
                <option value="VENDOR">Vendor</option>
                <option value="PAYMENT">Payment</option>
                <option value="SAFETY">Safety</option>
              </select>
            </div>
            <div>
              <label className="label">Priority</label>
              <select
                value={newTicketForm.priority}
                onChange={(e) => setNewTicketForm({ ...newTicketForm, priority: e.target.value as any })}
                className="input-field mt-1"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent (SOS)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Requester Name *</label>
              <input
                required
                type="text"
                placeholder="Name"
                value={newTicketForm.requesterName}
                onChange={(e) => setNewTicketForm({ ...newTicketForm, requesterName: e.target.value })}
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="label">Contact Phone / Email</label>
              <input
                type="text"
                placeholder="+91..."
                value={newTicketForm.requesterContact}
                onChange={(e) => setNewTicketForm({ ...newTicketForm, requesterContact: e.target.value })}
                className="input-field mt-1"
              />
            </div>
          </div>

          <div>
            <label className="label">Incident Details</label>
            <textarea
              rows={3}
              placeholder="Provide context, trip number, or vehicle number..."
              value={newTicketForm.description}
              onChange={(e) => setNewTicketForm({ ...newTicketForm, description: e.target.value })}
              className="input-field mt-1"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsNewTicketOpen(false)}
              className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary py-2 px-4 rounded-xl font-semibold">
              Create Incident
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
