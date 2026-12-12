import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import toast from 'react-hot-toast';
import * as neonAdmin from './neonAdminClient';
import type { AdminRole } from '../types';

const API_URL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    if (error.response?.status !== 401) {
      const message =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'An error occurred';
      toast.error(message);
    }
    return Promise.reject(error);
  }
);

// Auth API — Direct Neon DB Authentication (works on Netlify & localhost)
export const authApi = {
  login: (email: string, password: string) =>
    neonAdmin.loginWithNeon(email, password),
  refresh: async (refreshToken: string) => ({
    data: { accessToken: refreshToken },
  }),
  logout: async (_refreshToken: string) => ({ data: { success: true } }),
};

// Admin API — Direct Neon DB Sync (100% synced with Vendor Portal)
export const adminApi = {
  getDashboard: () => neonAdmin.getDashboardFromNeon(),

  // Staff & 6-Role Access Management
  getAdminStaff: () => neonAdmin.getAdminStaffFromNeon(),
  createAdminStaff: (data: {
    name: string;
    email: string;
    password: string;
    adminRole: AdminRole;
  }) => neonAdmin.createAdminStaffInNeon(data),
  updateAdminStaffRole: (id: string, adminRole: AdminRole) =>
    neonAdmin.updateAdminStaffRoleInNeon(id, adminRole),
  toggleAdminStaff: (id: string, isActive: boolean) =>
    neonAdmin.toggleAdminStaffInNeon(id, isActive),

  // Companies
  getCompanies: (_params?: Record<string, unknown>) =>
    neonAdmin.getCompaniesFromNeon(),
  getCompany: (id: string) => neonAdmin.getCompanyFromNeon(id),
  createCompany: (data: Record<string, unknown>) =>
    neonAdmin.createCompanyInNeon(data),
  updateCompany: (id: string, data: Record<string, unknown>) =>
    neonAdmin.updateCompanyInNeon(id, data),
  toggleCompany: (id: string, isActive: boolean) =>
    neonAdmin.toggleCompanyInNeon(id, isActive),
  deleteCompany: (id: string) => neonAdmin.deleteCompanyInNeon(id),

  // Drivers
  getDrivers: (_params?: Record<string, unknown>) =>
    neonAdmin.getDriversFromNeon(),
  getDriver: (id: string) => neonAdmin.getDriverFromNeon(id),
  createDriver: (data: Record<string, unknown>) =>
    neonAdmin.createDriverInNeon(data),
  updateDriver: (id: string, data: Record<string, unknown>) =>
    neonAdmin.updateDriverInNeon(id, data),
  toggleDriver: (id: string, isActive: boolean) =>
    neonAdmin.toggleDriverInNeon(id, isActive),
  deleteDriver: (id: string) => neonAdmin.deleteDriverInNeon(id),
  getDriverLogs: (driverId?: string) => neonAdmin.getDriverLogsFromNeon(driverId),

  // Vehicles
  getVehicles: (_params?: Record<string, unknown>) =>
    neonAdmin.getVehiclesFromNeon(),
  getVehicle: (id: string) => neonAdmin.getVehicleFromNeon(id),
  createVehicle: (data: Record<string, unknown>) =>
    neonAdmin.createVehicleInNeon(data),
  updateVehicle: (id: string, data: Record<string, unknown>) =>
    neonAdmin.updateVehicleInNeon(id, data),
  assignDriver: (id: string, driverId: string) =>
    neonAdmin.assignDriverInNeon(id, driverId),
  toggleVehicle: (id: string, isActive: boolean) =>
    neonAdmin.toggleVehicleInNeon(id, isActive),
  deleteVehicle: (id: string) => neonAdmin.deleteVehicleInNeon(id),

  // Trips
  getTrips: (params?: Record<string, unknown>) =>
    neonAdmin.getTripsFromNeon(params),
  getTrip: (id: string) => neonAdmin.getTripFromNeon(id),
  createTrip: (data: Record<string, unknown>) =>
    neonAdmin.createTripInNeon(data),
  updateTrip: (id: string, data: Record<string, unknown>) =>
    neonAdmin.updateTripInNeon(id, data),
  getTripStatusHistory: (id: string) =>
    neonAdmin.getTripStatusHistoryFromNeon(id),

  // Payments
  getPayments: (_params?: Record<string, unknown>) =>
    neonAdmin.getPaymentsFromNeon(),
  getPayment: (_id: string) => Promise.resolve({ data: null }),

  // Wallets
  getWallets: (_params?: Record<string, unknown>) =>
    neonAdmin.getWalletsFromNeon(),
  getWallet: (id: string) => neonAdmin.getWalletFromNeon(id),
  getWalletTransactions: (id: string, _params?: Record<string, unknown>) =>
    neonAdmin.getWalletTransactionsFromNeon(id),
  adjustWallet: (id: string, data: Record<string, unknown>) =>
    neonAdmin.adjustWalletInNeon(id, data),

  // Commissions
  getCommissions: (_params?: Record<string, unknown>) =>
    neonAdmin.getCommissionsFromNeon(),
  getCurrentRate: () => neonAdmin.getCurrentRateFromNeon(),
  updateRate: (data: Record<string, unknown>) =>
    neonAdmin.updateRateInNeon(data),
  getRateHistory: () => neonAdmin.getRateHistoryFromNeon(),

  // Driver Payables
  getPayables: (_params?: Record<string, unknown>) =>
    neonAdmin.getPayablesFromNeon(),
  triggerPayout: (id: string) => neonAdmin.triggerPayoutInNeon(id),

  // Payouts
  getPayouts: (_params?: Record<string, unknown>) =>
    neonAdmin.getPayoutsFromNeon(),
  retryPayout: (id: string) => neonAdmin.retryPayoutInNeon(id),

  // Reports
  getTripReport: (params?: Record<string, unknown>) =>
    neonAdmin.getTripReportFromNeon(params),
  getFinancialReport: (params?: Record<string, unknown>) =>
    neonAdmin.getFinancialReportFromNeon(params),
  getVendorReport: (params?: Record<string, unknown>) =>
    neonAdmin.getVendorReportFromNeon(params),
  getDriverReport: (params?: Record<string, unknown>) =>
    neonAdmin.getDriverReportFromNeon(params),

  // Vehicle KPIs (Induction Admin Dashboard)
  getVehicleKpis: () => neonAdmin.getVehicleKpisFromNeon(),

  // Notifications & Internal Chat (Admins & Vendors only)
  getNotifications: (params?: Record<string, unknown>) =>
    neonAdmin.getNotificationsFromNeon(params),
  createNotification: (data: Record<string, unknown>) =>
    neonAdmin.createNotificationInNeon(data),
  markNotificationRead: (id: string) =>
    neonAdmin.markNotificationReadInNeon(id),
  markAllRead: () => neonAdmin.markAllNotificationsReadInNeon(),
  syncDocumentAlertNotifications: () =>
    neonAdmin.syncDocumentAlertNotificationsInNeon(),
  getChatMessages: (channel: string) =>
    neonAdmin.getChatMessagesFromNeon(channel),
  sendChatMessage: (data: Record<string, unknown>) =>
    neonAdmin.sendChatMessageInNeon(data),

  // Audit Logs
  getAuditLogs: (_params?: Record<string, unknown>) =>
    neonAdmin.getAuditLogsFromNeon(),
  getAuditLog: (_id: string) => Promise.resolve({ data: null }),

  // Settings
  getSettings: () => neonAdmin.getSettingsFromNeon(),
  updateSetting: (key: string, data: Record<string, unknown>) =>
    neonAdmin.updateSettingInNeon(key, String(data?.value ?? '')),

  // Customers
  getCustomers: (_params?: Record<string, unknown>) =>
    neonAdmin.getCustomersFromNeon(),
  getCustomer: (id: string) => neonAdmin.getCustomerFromNeon(id),
  updateCustomerStatus: (id: string, isActive: boolean) =>
    neonAdmin.updateCustomerStatusInNeon(id, isActive),
  getCustomerMetrics: () => neonAdmin.getCustomerMetricsFromNeon(),

  // Refunds
  getRefunds: (_params?: Record<string, unknown>) =>
    neonAdmin.getRefundsFromNeon(),
  processRefund: (id: string) => neonAdmin.processRefundInNeon(id),
};

export default api;
