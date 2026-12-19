export type UserRole = 'admin' | 'receptionist' | 'trainer';

export type MemberStatus = 'active' | 'expired' | 'inactive';

export type Gender = 'Male' | 'Female' | 'Other';

export type PaymentMethod = 'Cash' | 'UPI' | 'Card' | 'Bank Transfer';

export type PaymentStatus = 'paid' | 'partial' | 'pending';

export type ExpenseCategory =
  | 'Rent'
  | 'Electricity'
  | 'Equipment'
  | 'Maintenance'
  | 'Staff Salary'
  | 'Cleaning'
  | 'Other Expenses';

export type StaffDesignation = 'Admin' | 'Receptionist' | 'Trainer' | 'Maintenance' | 'Manager';

export type NotificationType =
  | 'expiring_soon'
  | 'expired'
  | 'payment_pending'
  | 'new_member'
  | 'payment_received';

export type AppRoute =
  | 'dashboard'
  | 'members'
  | 'plans'
  | 'attendance'
  | 'payments'
  | 'expenses'
  | 'staff'
  | 'trainers'
  | 'reports'
  | 'notifications'
  | 'settings';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone: string;
  avatarUrl?: string;
  passwordHash: string;
  createdAt: string;
  active: boolean;
}

export interface MembershipPlan {
  id: string;
  name: string;
  durationDays: number;
  price: number;
  description: string;
  facilities: string[];
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}

export interface Member {
  id: string;
  memberCode: string;
  fullName: string;
  photoUrl?: string;
  phone: string;
  email: string;
  gender: Gender;
  dateOfBirth: string;
  address: string;
  joiningDate: string;
  emergencyContact: string;
  medicalNotes?: string;
  planId: string;
  planName: string;
  membershipStartDate: string;
  membershipExpiryDate: string;
  status: MemberStatus;
  assignedTrainerId?: string;
  totalFee: number;
  paidAmount: number;
  pendingAmount: number;
  createdAt: string;
  updatedAt: string;
}

export interface MembershipRecord {
  id: string;
  memberId: string;
  memberName: string;
  planId: string;
  planName: string;
  startDate: string;
  expiryDate: string;
  amount: number;
  paidAmount: number;
  type: 'new' | 'renewal';
  createdAt: string;
}

export interface AttendanceRecord {
  id: string;
  memberId: string;
  memberCode: string;
  memberName: string;
  date: string; // YYYY-MM-DD
  checkInTime: string; // HH:mm
  checkOutTime?: string; // HH:mm
  overrideDuplicate?: boolean;
  notes?: string;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  receiptNo: string;
  memberId: string;
  memberCode: string;
  memberName: string;
  planId: string;
  planName: string;
  totalAmount: number;
  amountPaid: number;
  pendingAfter: number;
  method: PaymentMethod;
  transactionId?: string;
  paymentDate: string; // YYYY-MM-DD
  status: PaymentStatus;
  verificationNote?: string;
  notes?: string;
  recordedBy: string;
  createdAt: string;
}

export interface ExpenseRecord {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  date: string; // YYYY-MM-DD
  method: PaymentMethod;
  description?: string;
  receiptUrl?: string;
  receiptName?: string;
  recordedBy: string;
  createdAt: string;
}

export interface StaffAttendanceEntry {
  date: string; // YYYY-MM-DD
  status: 'present' | 'absent' | 'half-day';
  checkIn?: string;
}

export interface SalaryPaymentEntry {
  id: string;
  month: string; // YYYY-MM
  amount: number;
  paidDate: string;
  method: PaymentMethod;
  reference?: string;
}

export interface StaffMember {
  id: string;
  name: string;
  phone: string;
  email: string;
  designation: StaffDesignation;
  role: UserRole;
  salary: number;
  joiningDate: string;
  avatarUrl?: string;
  specialization?: string;
  availability?: string;
  experienceYears?: number;
  bio?: string;
  active: boolean;
  attendance: StaffAttendanceEntry[];
  salaryHistory: SalaryPaymentEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  memberId?: string;
  memberName?: string;
  memberPhone?: string;
  read: boolean;
  createdAt: string;
  dedupeKey: string;
}

export interface GymSettings {
  gymName: string;
  tagline: string;
  logoUrl: string;
  address: string;
  phone: string;
  email: string;
  currency: string;
  currencySymbol: string;
  gstNumber: string;
  membershipRules: string;
  receiptPrefix: string;
  receiptFooter: string;
  theme: 'dark' | 'light';
  allowDuplicateCheckInDefault: boolean;
  expiryReminderDays: number;
  whatsappBusinessNumber: string;
  whatsappApiConfigured: boolean;
  updatedAt: string;
}

export interface GymDatabase {
  users: AuthUser[];
  members: Member[];
  membershipPlans: MembershipPlan[];
  memberships: MembershipRecord[];
  attendance: AttendanceRecord[];
  payments: PaymentRecord[];
  expenses: ExpenseRecord[];
  staff: StaffMember[];
  notifications: NotificationItem[];
  gymSettings: GymSettings;
  version: number;
  lastUpdated: string;
}
