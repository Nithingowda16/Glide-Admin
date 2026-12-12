// Global types for the Admin Portal

export type AdminRole =
  | 'SUPER_ADMIN'
  | 'OPERATIONS'
  | 'FINANCE'
  | 'VENDOR'
  | 'SUPPORT'
  | 'DRIVER_VEHICLE';

export interface User {
  id: string;
  name?: string;
  email: string;
  phone?: string;
  role: AdminRole | 'ADMIN' | 'VENDOR_ADMIN' | 'DRIVER';
  isActive: boolean;
  createdAt: string;
}

export interface AdminStaffUser {
  id: string;
  name: string;
  email: string;
  adminRole: AdminRole;
  isActive: boolean;
  createdAt: string;
}

export interface Company {
  id: string;
  name: string;
  code: string;
  address?: string;
  phone?: string;
  email?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  driversCount?: number;
  tripsCount?: number;
  walletBalance?: number;
  vendorRegCertUrl?: string;
  msmeCertUrl?: string;
  gstCertUrl?: string;
  agreementUrl?: string;
}

export interface Driver {
  id: string;
  userId?: string;
  companyId: string;
  companyName?: string;
  name: string;
  phone: string;
  licenseNo: string;
  badgeNumber?: string;
  aadharNumber?: string;
  panNumber?: string;
  dob?: string;
  gender?: string;
  bloodGroup?: string;
  emergencyContact?: string;
  address?: string;
  joiningDate?: string;
  imeiNumber?: string;
  documents?: Record<string, { fileName: string; fileUrl: string; expiry: string }>;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  tripsCompleted?: number;
  earnings?: number;
  vehicle?: Vehicle;
}

export interface Vehicle {
  id: string;
  companyId: string;
  companyName?: string;
  registrationNo: string;
  type: string;
  brand?: string;
  model: string;
  color?: string;
  fuelType?: string;
  registeredDate?: string;
  engineNumber?: string;
  chassisNumber?: string;
  documents?: Record<string, { fileName: string; fileUrl: string; expiry: string }>;
  capacity: number;
  isActive: boolean;
  createdAt: string;
  driver?: { id: string; name: string };
}

export type ServiceType = 'RAC' | 'ETS' | 'EMERGENCY' | 'OUTSTATION' | 'PACKAGE';
export type TripStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'EN_ROUTE'
  | 'ARRIVED'
  | 'STARTED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'SEARCHING_DRIVER'
  | 'DRIVER_ASSIGNED';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
export type PayoutStatus =
  | 'PENDING'
  | 'SCHEDULED'
  | 'PROCESSING'
  | 'PAID'
  | 'FAILED'
  | 'REVERSED';

export interface Trip {
  id: string;
  tripNo: string;
  source: 'VENDOR' | 'ADMIN';
  companyId: string;
  companyName?: string;
  driverId?: string;
  driverName?: string;
  vehicleId?: string;
  vehicleReg?: string;
  serviceType: ServiceType;
  passengerName: string;
  passengerPhone: string;
  pickup: string;
  drop: string;
  scheduledDate: string;
  scheduledTime: string;
  tripAmount: number;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  commissionRate: number;
  commissionAmount: number;
  driverPayable: number;
  payoutStatus: PayoutStatus;
  tripStatus: TripStatus;
  notes?: string;
  pickupLat?: number;
  pickupLng?: number;
  dropLat?: number;
  dropLng?: number;
  driverLat?: number;
  driverLng?: number;
  driverIsOnline?: boolean;
  statusTimeline?: any;
  platformFee?: number;
  convenienceFee?: number;
  createdAt: string;
  updatedAt: string;
}

export interface TripStatusHistory {
  id: string;
  tripId: string;
  fromStatus?: TripStatus;
  toStatus: TripStatus;
  changedBy: string;
  changedAt: string;
  notes?: string;
}

export interface Wallet {
  id: string;
  entityType: 'VENDOR' | 'COMPANY';
  entityId: string;
  entityName?: string;
  balance: number;
  createdAt: string;
  updatedAt: string;
  lastTransactionAt?: string;
}

export interface WalletTransaction {
  id: string;
  walletId: string;
  type: 'CREDIT' | 'DEBIT';
  amount: number;
  previousBalance: number;
  newBalance: number;
  reference: string;
  description: string;
  relatedTripId?: string;
  createdAt: string;
}

export interface Payment {
  id: string;
  tripId: string;
  tripNo?: string;
  amount: number;
  gateway: string;
  gatewayOrderId?: string;
  gatewayPaymentId?: string;
  status: PaymentStatus;
  webhookVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Commission {
  id: string;
  tripId: string;
  tripNo?: string;
  rate: number;
  amount: number;
  driverBasePrice?: number;
  platformFee?: number;
  convenienceFee?: number;
  totalTripFare?: number;
  createdAt: string;
  companyName?: string;
}

export interface DriverPayable {
  id: string;
  tripId: string;
  tripNo?: string;
  driverId: string;
  driverName?: string;
  amount: number;
  status: PayoutStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Payout {
  id: string;
  driverPayableId: string;
  driverId: string;
  driverName?: string;
  amount: number;
  status: PayoutStatus;
  gatewayRef?: string;
  processedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  relatedEntity?: string;
  relatedId?: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorEmail?: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  previousValue?: Record<string, unknown>;
  newValue?: Record<string, unknown>;
  reason?: string;
  ipAddress?: string;
  createdAt: string;
}

export interface PlatformSetting {
  id: string;
  key: string;
  value: string;
  description?: string;
  updatedBy?: string;
  updatedAt: string;
}

export interface DashboardStats {
  totalTrips: number;
  totalRevenue: number;
  activeVendors: number;
  activeDrivers: number;
  commissionEarned: number;
  driverPayable: number;
  driverPaid: number;
  pendingPayouts: number;
  recentTrips: Trip[];
  recentPayments: Payment[];
  lowBalanceWallets: Wallet[];
  tripVolumeChart: { date: string; count: number }[];
  revenueByServiceChart: { service: string; amount: number }[];
  payoutStatusChart: { status: string; count: number }[];
  vendorWalletChart: { name: string; balance: number }[];
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface Customer {
  id: string;
  userId: string;
  name: string;
  phone: string;
  email: string;
  avatarUrl?: string;
  rating?: string;
  totalRides: number;
  isActive: boolean;
  createdAt: string;
  trips?: Trip[];
  payments?: Payment[];
  refunds?: Refund[];
}

export interface Refund {
  id: string;
  paymentId?: string;
  tripId: string;
  tripNo?: string;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  amount: string;
  status: 'REFUND_PENDING' | 'REFUND_PROCESSING' | 'REFUNDED' | 'REFUND_FAILED';
  gatewayRefundId?: string;
  reason?: string;
  createdAt: string;
}

export interface CustomerMetrics {
  totalCustomers: number;
  activeCustomers: number;
  totalCustomerBookings: number;
  customerRevenue: number;
  completedTrips: number;
  cancelledTrips: number;
  totalRefunds: number;
  totalRefundAmount: number;
}

export interface ApiError {
  message: string;
  code?: string;
  statusCode?: number;
}
