import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createSeedDatabase } from '../data/seed';
import {
  loadDatabase,
  loadSession,
  saveDatabase,
  saveSession,
  syncSystemNotifications,
  generateNextMemberCode,
  generateReceiptNo,
} from '../services/storage';
import {
  AppRoute,
  AttendanceRecord,
  AuthUser,
  ExpenseRecord,
  GymDatabase,
  GymSettings,
  Member,
  MembershipPlan,
  NotificationItem,
  PaymentMethod,
  PaymentRecord,
  SalaryPaymentEntry,
  StaffMember,
} from '../types/gym';
import {
  addDaysISO,
  currentTimeHHMM,
  generateId,
  getEffectiveMemberStatus,
  simpleHash,
  todayISO,
} from '../utils/format';
import { hasRouteAccess } from '../utils/permissions';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'info' | 'warning' | 'danger';
}

interface GymContextValue {
  db: GymDatabase;
  currentUser: AuthUser | null;
  activeRoute: AppRoute;
  setActiveRoute: (route: AppRoute) => void;
  navigateBack: () => boolean;
  canGoBack: boolean;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  showToast: (title: string, description?: string, tone?: ToastMessage['tone']) => void;
  // Auth
  login: (email: string, password: string) => { ok: boolean; error?: string };
  loginAsDemoRole: (role: 'admin' | 'receptionist' | 'trainer') => void;
  resetPasswordRequest: (email: string, newPassword: string) => { ok: boolean; error?: string };
  logout: () => void;
  // Members
  addMember: (input: {
    fullName: string;
    photoUrl?: string;
    phone: string;
    email: string;
    gender: 'Male' | 'Female' | 'Other';
    dateOfBirth: string;
    address: string;
    joiningDate: string;
    emergencyContact: string;
    medicalNotes?: string;
    planId: string;
    membershipStartDate: string;
    assignedTrainerId?: string;
    paidAmount: number;
    paymentMethod: PaymentMethod;
    transactionId?: string;
  }) => Member;
  updateMember: (memberId: string, patch: Partial<Member>) => void;
  deleteMember: (memberId: string) => void;
  renewMember: (input: {
    memberId: string;
    planId: string;
    startDate: string;
    paidAmount: number;
    method: PaymentMethod;
    transactionId?: string;
    notes?: string;
  }) => void;
  // Plans
  addPlan: (input: Omit<MembershipPlan, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updatePlan: (planId: string, patch: Partial<MembershipPlan>) => void;
  deletePlan: (planId: string) => void;
  // Attendance
  checkInMember: (memberId: string, options?: { allowDuplicate?: boolean; notes?: string }) => {
    ok: boolean;
    error?: string;
    duplicate?: boolean;
  };
  checkOutAttendance: (attendanceId: string) => void;
  deleteAttendance: (attendanceId: string) => void;
  // Payments
  collectPayment: (input: {
    memberId: string;
    amountPaid: number;
    method: PaymentMethod;
    transactionId?: string;
    paymentDate: string;
    notes?: string;
  }) => PaymentRecord;
  deletePayment: (paymentId: string) => void;
  // Expenses
  addExpense: (input: Omit<ExpenseRecord, 'id' | 'createdAt' | 'recordedBy'>) => void;
  updateExpense: (expenseId: string, patch: Partial<ExpenseRecord>) => void;
  deleteExpense: (expenseId: string) => void;
  // Staff & Trainers
  addStaff: (input: Omit<StaffMember, 'id' | 'createdAt' | 'updatedAt' | 'attendance' | 'salaryHistory'>) => void;
  updateStaff: (staffId: string, patch: Partial<StaffMember>) => void;
  deleteStaff: (staffId: string) => void;
  markStaffAttendance: (staffId: string, date: string, status: 'present' | 'absent' | 'half-day') => void;
  recordSalaryPayment: (staffId: string, entry: Omit<SalaryPaymentEntry, 'id'>) => void;
  // Notifications
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearReadNotifications: () => void;
  // Settings & Backup
  updateSettings: (patch: Partial<GymSettings>) => void;
  updateAdminProfile: (patch: { name: string; email: string; phone: string; avatarUrl?: string }) => void;
  restoreBackup: (data: GymDatabase) => { ok: boolean; error?: string };
  resetToDemoData: () => void;
  clearAllRecords: () => void;
}

const GymContext = createContext<GymContextValue | undefined>(undefined);

export function GymProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<GymDatabase>(() => loadDatabase());
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => loadSession()?.userId ?? null);
  const [routeStack, setRouteStack] = useState<AppRoute[]>(['dashboard']);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const activeRoute = routeStack[routeStack.length - 1] ?? 'dashboard';

  const currentUser = useMemo(() => {
    if (!currentUserId) return null;
    return db.users.find((u) => u.id === currentUserId && u.active) ?? null;
  }, [db.users, currentUserId]);

  // Apply dark/light theme class cleanly to documentElement
  useEffect(() => {
    const html = document.documentElement;
    if (db.gymSettings.theme === 'light') {
      html.classList.remove('dark');
      html.classList.add('light');
    } else {
      html.classList.remove('light');
      html.classList.add('dark');
    }
  }, [db.gymSettings.theme]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((title: string, description?: string, tone: ToastMessage['tone'] = 'info') => {
    const id = generateId('tst');
    setToasts((prev) => [...prev.slice(-2), { id, title, description, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const commitDb = useCallback((updater: (prev: GymDatabase) => GymDatabase) => {
    setDb((prev) => {
      const next = updater(prev);
      const withNotifs: GymDatabase = {
        ...next,
        notifications: syncSystemNotifications(next),
        lastUpdated: new Date().toISOString(),
      };
      saveDatabase(withNotifs);
      return withNotifs;
    });
  }, []);

  const setActiveRoute = useCallback(
    (route: AppRoute) => {
      if (currentUser && !hasRouteAccess(currentUser.role, route)) {
        showToast('Access restricted', `Your role (${currentUser.role}) cannot open ${route}.`, 'warning');
        return;
      }
      setRouteStack((prev) => {
        if (prev[prev.length - 1] === route) return prev;
        const trimmed = prev.slice(-10);
        const next = [...trimmed, route];
        window.history.pushState({ reemaRoute: route }, '');
        return next;
      });
    },
    [currentUser, showToast]
  );

  const navigateBack = useCallback(() => {
    if (routeStack.length <= 1) return false;
    setRouteStack((prev) => prev.slice(0, -1));
    return true;
  }, [routeStack.length]);

  // Android browser/hardware back button support via History API
  useEffect(() => {
    const handlePopState = () => {
      setRouteStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Auth operations
  const login = useCallback(
    (email: string, password: string) => {
      const normalized = email.trim().toLowerCase();
      const user = db.users.find((u) => u.email.toLowerCase() === normalized);
      if (!user) {
        return { ok: false, error: 'No account found with this email address.' };
      }
      if (!user.active) {
        return { ok: false, error: 'This account has been deactivated by an administrator.' };
      }
      if (user.passwordHash !== simpleHash(password)) {
        return { ok: false, error: 'Incorrect password. Please try again.' };
      }
      setCurrentUserId(user.id);
      saveSession({ userId: user.id, signedInAt: new Date().toISOString() });
      setRouteStack(['dashboard']);
      showToast(`Welcome back, ${user.name.split(' ')[0]}`, `Signed in as ${user.role}`);
      return { ok: true };
    },
    [db.users, showToast]
  );

  const loginAsDemoRole = useCallback(
    (role: 'admin' | 'receptionist' | 'trainer') => {
      const user = db.users.find((u) => u.role === role && u.active) ?? db.users[0];
      if (!user) return;
      setCurrentUserId(user.id);
      saveSession({ userId: user.id, signedInAt: new Date().toISOString() });
      setRouteStack(['dashboard']);
      showToast(`Signed in as ${user.name}`, `Role: ${user.role} (local workspace)`);
    },
    [db.users, showToast]
  );

  const resetPasswordRequest = useCallback(
    (email: string, newPassword: string) => {
      const normalized = email.trim().toLowerCase();
      const exists = db.users.some((u) => u.email.toLowerCase() === normalized);
      if (!exists) {
        return { ok: false, error: 'No local account matches that email.' };
      }
      if (newPassword.length < 6) {
        return { ok: false, error: 'New password must be at least 6 characters.' };
      }
      commitDb((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.email.toLowerCase() === normalized ? { ...u, passwordHash: simpleHash(newPassword) } : u
        ),
      }));
      showToast('Password updated', 'You can now sign in with your new password.');
      return { ok: true };
    },
    [db.users, commitDb, showToast]
  );

  const logout = useCallback(() => {
    setCurrentUserId(null);
    saveSession(null);
    setRouteStack(['dashboard']);
    showToast('Signed out', 'Session closed safely.');
  }, [showToast]);

  // Member operations
  const addMember: GymContextValue['addMember'] = useCallback(
    (input) => {
      const plan = db.membershipPlans.find((p) => p.id === input.planId) ?? db.membershipPlans[0];
      const memberId = generateId('mem');
      const memberCode = generateNextMemberCode(db.members);
      const expiryDate = addDaysISO(input.membershipStartDate, plan.durationDays);
      const totalFee = plan.price;
      const paidAmount = Math.max(0, Math.min(totalFee, Number(input.paidAmount) || 0));
      const pendingAmount = Math.max(0, totalFee - paidAmount);
      const now = new Date().toISOString();

      const member: Member = {
        id: memberId,
        memberCode,
        fullName: input.fullName.trim(),
        photoUrl: input.photoUrl,
        phone: input.phone.trim(),
        email: input.email.trim(),
        gender: input.gender,
        dateOfBirth: input.dateOfBirth,
        address: input.address.trim(),
        joiningDate: input.joiningDate,
        emergencyContact: input.emergencyContact.trim(),
        medicalNotes: input.medicalNotes?.trim(),
        planId: plan.id,
        planName: plan.name,
        membershipStartDate: input.membershipStartDate,
        membershipExpiryDate: expiryDate,
        status: expiryDate < todayISO() ? 'expired' : 'active',
        assignedTrainerId: input.assignedTrainerId || undefined,
        totalFee,
        paidAmount,
        pendingAmount,
        createdAt: now,
        updatedAt: now,
      };

      const membershipRecord = {
        id: generateId('mship'),
        memberId,
        memberName: member.fullName,
        planId: plan.id,
        planName: plan.name,
        startDate: input.membershipStartDate,
        expiryDate,
        amount: totalFee,
        paidAmount,
        type: 'new' as const,
        createdAt: now,
      };

      const newNotif: NotificationItem = {
        id: generateId('ntf'),
        type: 'new_member',
        title: 'New member registered',
        message: `${member.fullName} (${member.memberCode}) joined on ${plan.name}.`,
        memberId,
        memberName: member.fullName,
        memberPhone: member.phone,
        read: false,
        createdAt: now,
        dedupeKey: `new_member_${memberId}`,
      };

      commitDb((prev) => {
        const nextPayments = [...prev.payments];
        if (paidAmount > 0) {
          nextPayments.unshift({
            id: generateId('pay'),
            receiptNo: generateReceiptNo(prev.gymSettings.receiptPrefix, prev.payments.length),
            memberId,
            memberCode,
            memberName: member.fullName,
            planId: plan.id,
            planName: plan.name,
            totalAmount: totalFee,
            amountPaid: paidAmount,
            pendingAfter: pendingAmount,
            method: input.paymentMethod,
            transactionId: input.transactionId?.trim() || undefined,
            paymentDate: input.joiningDate,
            status: pendingAmount === 0 ? 'paid' : 'partial',
            verificationNote:
              input.paymentMethod === 'Cash'
                ? 'Collected at front desk'
                : 'Manually entered — verify via bank/UPI statement',
            recordedBy: currentUser?.name ?? 'Staff',
            createdAt: now,
          });
        }
        return {
          ...prev,
          members: [member, ...prev.members],
          memberships: [membershipRecord, ...prev.memberships],
          payments: nextPayments,
          notifications: [newNotif, ...prev.notifications],
        };
      });

      showToast('Member added', `${member.fullName} (${member.memberCode}) registered.`);
      return member;
    },
    [db.membershipPlans, db.members, commitDb, currentUser?.name, showToast]
  );

  const updateMember = useCallback(
    (memberId: string, patch: Partial<Member>) => {
      commitDb((prev) => ({
        ...prev,
        members: prev.members.map((m) => {
          if (m.id !== memberId) return m;
          const updated: Member = { ...m, ...patch, updatedAt: new Date().toISOString() };
          return {
            ...updated,
            status: patch.status === 'inactive' ? 'inactive' : getEffectiveMemberStatus(updated),
          };
        }),
      }));
      showToast('Member updated', 'Changes saved successfully.');
    },
    [commitDb, showToast]
  );

  const deleteMember = useCallback(
    (memberId: string) => {
      commitDb((prev) => ({
        ...prev,
        members: prev.members.filter((m) => m.id !== memberId),
        attendance: prev.attendance.filter((a) => a.memberId !== memberId),
        memberships: prev.memberships.filter((ms) => ms.memberId !== memberId),
        notifications: prev.notifications.filter((n) => n.memberId !== memberId),
      }));
      showToast('Member removed', 'Member record deleted from database.', 'warning');
    },
    [commitDb, showToast]
  );

  const renewMember: GymContextValue['renewMember'] = useCallback(
    (input) => {
      const plan = db.membershipPlans.find((p) => p.id === input.planId);
      const member = db.members.find((m) => m.id === input.memberId);
      if (!plan || !member) return;

      const expiryDate = addDaysISO(input.startDate, plan.durationDays);
      const totalFee = plan.price;
      const paidNow = Math.max(0, Math.min(totalFee, Number(input.paidAmount) || 0));
      const pendingAfter = Math.max(0, totalFee - paidNow);
      const now = new Date().toISOString();

      commitDb((prev) => {
        const nextPayments = [...prev.payments];
        const nextNotifs = [...prev.notifications];
        if (paidNow > 0) {
          nextPayments.unshift({
            id: generateId('pay'),
            receiptNo: generateReceiptNo(prev.gymSettings.receiptPrefix, prev.payments.length),
            memberId: member.id,
            memberCode: member.memberCode,
            memberName: member.fullName,
            planId: plan.id,
            planName: plan.name,
            totalAmount: totalFee,
            amountPaid: paidNow,
            pendingAfter,
            method: input.method,
            transactionId: input.transactionId?.trim() || undefined,
            paymentDate: todayISO(),
            status: pendingAfter === 0 ? 'paid' : 'partial',
            notes: input.notes?.trim() || 'Membership renewal',
            verificationNote:
              input.method === 'Cash'
                ? 'Collected at front desk'
                : 'Manually entered — verify via bank/UPI statement',
            recordedBy: currentUser?.name ?? 'Staff',
            createdAt: now,
          });
          nextNotifs.unshift({
            id: generateId('ntf'),
            type: 'payment_received',
            title: 'Renewal payment recorded',
            message: `${prev.gymSettings.currencySymbol}${paidNow.toLocaleString('en-IN')} from ${member.fullName} (${plan.name}).`,
            memberId: member.id,
            memberName: member.fullName,
            memberPhone: member.phone,
            read: false,
            createdAt: now,
            dedupeKey: `pay_renew_${member.id}_${now}`,
          });
        }

        return {
          ...prev,
          members: prev.members.map((m) =>
            m.id === member.id
              ? {
                  ...m,
                  planId: plan.id,
                  planName: plan.name,
                  membershipStartDate: input.startDate,
                  membershipExpiryDate: expiryDate,
                  status: expiryDate < todayISO() ? 'expired' : 'active',
                  totalFee,
                  paidAmount: paidNow,
                  pendingAmount: pendingAfter,
                  updatedAt: now,
                }
              : m
          ),
          memberships: [
            {
              id: generateId('mship'),
              memberId: member.id,
              memberName: member.fullName,
              planId: plan.id,
              planName: plan.name,
              startDate: input.startDate,
              expiryDate,
              amount: totalFee,
              paidAmount: paidNow,
              type: 'renewal',
              createdAt: now,
            },
            ...prev.memberships,
          ],
          payments: nextPayments,
          notifications: nextNotifs,
        };
      });

      showToast('Membership renewed', `${member.fullName} extended until ${expiryDate}.`);
    },
    [db.membershipPlans, db.members, commitDb, currentUser?.name, showToast]
  );

  // Plan operations
  const addPlan = useCallback(
    (input: Omit<MembershipPlan, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const plan: MembershipPlan = { ...input, id: generateId('plan'), createdAt: now, updatedAt: now };
      commitDb((prev) => ({ ...prev, membershipPlans: [...prev.membershipPlans, plan] }));
      showToast('Plan created', `${plan.name} added.`);
    },
    [commitDb, showToast]
  );

  const updatePlan = useCallback(
    (planId: string, patch: Partial<MembershipPlan>) => {
      commitDb((prev) => ({
        ...prev,
        membershipPlans: prev.membershipPlans.map((p) =>
          p.id === planId ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p
        ),
      }));
      showToast('Plan updated', 'Membership plan saved.');
    },
    [commitDb, showToast]
  );

  const deletePlan = useCallback(
    (planId: string) => {
      commitDb((prev) => ({
        ...prev,
        membershipPlans: prev.membershipPlans.filter((p) => p.id !== planId),
      }));
      showToast('Plan deleted', 'Membership plan removed.', 'warning');
    },
    [commitDb, showToast]
  );

  // Attendance operations
  const checkInMember: GymContextValue['checkInMember'] = useCallback(
    (memberId, options) => {
      const member = db.members.find((m) => m.id === memberId);
      if (!member) return { ok: false, error: 'Member not found.' };
      const today = todayISO();
      const alreadyCheckedIn = db.attendance.some((a) => a.memberId === memberId && a.date === today);
      if (alreadyCheckedIn && !options?.allowDuplicate) {
        return {
          ok: false,
          duplicate: true,
          error: `${member.fullName} is already checked in today.`,
        };
      }
      const record: AttendanceRecord = {
        id: generateId('att'),
        memberId: member.id,
        memberCode: member.memberCode,
        memberName: member.fullName,
        date: today,
        checkInTime: currentTimeHHMM(),
        overrideDuplicate: alreadyCheckedIn || undefined,
        notes: options?.notes,
        createdAt: new Date().toISOString(),
      };
      commitDb((prev) => ({ ...prev, attendance: [record, ...prev.attendance] }));
      showToast('Checked in', `${member.fullName} at ${record.checkInTime}`);
      return { ok: true };
    },
    [db.members, db.attendance, commitDb, showToast]
  );

  const checkOutAttendance = useCallback(
    (attendanceId: string) => {
      const time = currentTimeHHMM();
      commitDb((prev) => ({
        ...prev,
        attendance: prev.attendance.map((a) =>
          a.id === attendanceId ? { ...a, checkOutTime: time } : a
        ),
      }));
      showToast('Checked out', `Exit recorded at ${time}`);
    },
    [commitDb, showToast]
  );

  const deleteAttendance = useCallback(
    (attendanceId: string) => {
      commitDb((prev) => ({
        ...prev,
        attendance: prev.attendance.filter((a) => a.id !== attendanceId),
      }));
      showToast('Attendance removed', 'Entry deleted.', 'warning');
    },
    [commitDb, showToast]
  );

  // Payment operations
  const collectPayment: GymContextValue['collectPayment'] = useCallback(
    (input) => {
      const member = db.members.find((m) => m.id === input.memberId);
      if (!member) {
        throw new Error('Selected member not found.');
      }
      const amount = Math.max(0, Number(input.amountPaid) || 0);
      const pendingBefore = member.pendingAmount > 0 ? member.pendingAmount : member.totalFee;
      const pendingAfter = Math.max(0, member.pendingAmount - amount);
      const now = new Date().toISOString();

      const record: PaymentRecord = {
        id: generateId('pay'),
        receiptNo: generateReceiptNo(db.gymSettings.receiptPrefix, db.payments.length),
        memberId: member.id,
        memberCode: member.memberCode,
        memberName: member.fullName,
        planId: member.planId,
        planName: member.planName,
        totalAmount: pendingBefore,
        amountPaid: amount,
        pendingAfter: member.pendingAmount > 0 ? pendingAfter : 0,
        method: input.method,
        transactionId: input.transactionId?.trim() || undefined,
        paymentDate: input.paymentDate,
        status: pendingAfter === 0 ? 'paid' : 'partial',
        verificationNote:
          input.method === 'Cash'
            ? 'Cash received at desk'
            : 'Manually recorded — confirm via gateway/bank statement',
        notes: input.notes?.trim() || undefined,
        recordedBy: currentUser?.name ?? 'Staff',
        createdAt: now,
      };

      const notif: NotificationItem = {
        id: generateId('ntf'),
        type: 'payment_received',
        title: 'Payment received',
        message: `${db.gymSettings.currencySymbol}${amount.toLocaleString('en-IN')} received from ${member.fullName} via ${input.method}.`,
        memberId: member.id,
        memberName: member.fullName,
        memberPhone: member.phone,
        read: false,
        createdAt: now,
        dedupeKey: `pay_${record.id}`,
      };

      commitDb((prev) => ({
        ...prev,
        payments: [record, ...prev.payments],
        members: prev.members.map((m) =>
          m.id === member.id
            ? {
                ...m,
                paidAmount: m.paidAmount + amount,
                pendingAmount: Math.max(0, m.pendingAmount - amount),
                updatedAt: now,
              }
            : m
        ),
        notifications: [notif, ...prev.notifications],
      }));

      showToast('Payment recorded', `Receipt ${record.receiptNo} generated.`);
      return record;
    },
    [db.members, db.payments.length, db.gymSettings.receiptPrefix, db.gymSettings.currencySymbol, commitDb, currentUser?.name, showToast]
  );

  const deletePayment = useCallback(
    (paymentId: string) => {
      commitDb((prev) => {
        const target = prev.payments.find((p) => p.id === paymentId);
        return {
          ...prev,
          payments: prev.payments.filter((p) => p.id !== paymentId),
          members: target
            ? prev.members.map((m) =>
                m.id === target.memberId
                  ? {
                      ...m,
                      paidAmount: Math.max(0, m.paidAmount - target.amountPaid),
                      pendingAmount: Math.min(m.totalFee, m.pendingAmount + target.amountPaid),
                    }
                  : m
              )
            : prev.members,
        };
      });
      showToast('Payment deleted', 'Member balance adjusted.', 'warning');
    },
    [commitDb, showToast]
  );

  // Expenses
  const addExpense = useCallback(
    (input: Omit<ExpenseRecord, 'id' | 'createdAt' | 'recordedBy'>) => {
      const record: ExpenseRecord = {
        ...input,
        id: generateId('exp'),
        recordedBy: currentUser?.name ?? 'Admin',
        createdAt: new Date().toISOString(),
      };
      commitDb((prev) => ({ ...prev, expenses: [record, ...prev.expenses] }));
      showToast('Expense recorded', `${record.title} saved.`);
    },
    [commitDb, currentUser?.name, showToast]
  );

  const updateExpense = useCallback(
    (expenseId: string, patch: Partial<ExpenseRecord>) => {
      commitDb((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) => (e.id === expenseId ? { ...e, ...patch } : e)),
      }));
      showToast('Expense updated', 'Changes saved.');
    },
    [commitDb, showToast]
  );

  const deleteExpense = useCallback(
    (expenseId: string) => {
      commitDb((prev) => ({ ...prev, expenses: prev.expenses.filter((e) => e.id !== expenseId) }));
      showToast('Expense deleted', 'Record removed.', 'warning');
    },
    [commitDb, showToast]
  );

  // Staff & Trainers
  const addStaff: GymContextValue['addStaff'] = useCallback(
    (input) => {
      const now = new Date().toISOString();
      const member: StaffMember = {
        ...input,
        id: generateId('stf'),
        attendance: [],
        salaryHistory: [],
        createdAt: now,
        updatedAt: now,
      };
      commitDb((prev) => ({ ...prev, staff: [...prev.staff, member] }));
      showToast('Staff added', `${member.name} joined as ${member.designation}.`);
    },
    [commitDb, showToast]
  );

  const updateStaff = useCallback(
    (staffId: string, patch: Partial<StaffMember>) => {
      commitDb((prev) => ({
        ...prev,
        staff: prev.staff.map((s) =>
          s.id === staffId ? { ...s, ...patch, updatedAt: new Date().toISOString() } : s
        ),
      }));
      showToast('Staff updated', 'Profile changes saved.');
    },
    [commitDb, showToast]
  );

  const deleteStaff = useCallback(
    (staffId: string) => {
      commitDb((prev) => ({
        ...prev,
        staff: prev.staff.filter((s) => s.id !== staffId),
        members: prev.members.map((m) =>
          m.assignedTrainerId === staffId ? { ...m, assignedTrainerId: undefined } : m
        ),
      }));
      showToast('Staff removed', 'Record deleted.', 'warning');
    },
    [commitDb, showToast]
  );

  const markStaffAttendance = useCallback(
    (staffId: string, date: string, status: 'present' | 'absent' | 'half-day') => {
      commitDb((prev) => ({
        ...prev,
        staff: prev.staff.map((s) => {
          if (s.id !== staffId) return s;
          const filtered = s.attendance.filter((a) => a.date !== date);
          return {
            ...s,
            attendance: [
              { date, status, checkIn: status === 'absent' ? undefined : currentTimeHHMM() },
              ...filtered,
            ],
            updatedAt: new Date().toISOString(),
          };
        }),
      }));
      showToast('Staff attendance saved', `Marked ${status} for ${date}.`);
    },
    [commitDb, showToast]
  );

  const recordSalaryPayment = useCallback(
    (staffId: string, entry: Omit<SalaryPaymentEntry, 'id'>) => {
      const target = db.staff.find((s) => s.id === staffId);
      if (!target) return;
      const salEntry: SalaryPaymentEntry = { ...entry, id: generateId('sal') };
      commitDb((prev) => ({
        ...prev,
        staff: prev.staff.map((s) =>
          s.id === staffId
            ? { ...s, salaryHistory: [salEntry, ...s.salaryHistory], updatedAt: new Date().toISOString() }
            : s
        ),
        expenses: [
          {
            id: generateId('exp'),
            title: `Salary: ${target.name} (${entry.month})`,
            category: 'Staff Salary',
            amount: entry.amount,
            date: entry.paidDate,
            method: entry.method,
            description: entry.reference ? `Ref: ${entry.reference}` : 'Staff salary payment',
            recordedBy: currentUser?.name ?? 'Admin',
            createdAt: new Date().toISOString(),
          },
          ...prev.expenses,
        ],
      }));
      showToast('Salary recorded', `Also logged under Expenses (${entry.month}).`);
    },
    [db.staff, commitDb, currentUser?.name, showToast]
  );

  // Notifications
  const markNotificationRead = useCallback(
    (id: string) => {
      commitDb((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      }));
    },
    [commitDb]
  );

  const markAllNotificationsRead = useCallback(() => {
    commitDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    showToast('All read', 'Notifications marked as read.');
  }, [commitDb, showToast]);

  const clearReadNotifications = useCallback(() => {
    commitDb((prev) => ({
      ...prev,
      notifications: prev.notifications.filter((n) => !n.read),
    }));
    showToast('Cleared', 'Read notifications removed.');
  }, [commitDb, showToast]);

  // Settings & backup
  const updateSettings = useCallback(
    (patch: Partial<GymSettings>) => {
      commitDb((prev) => ({
        ...prev,
        gymSettings: { ...prev.gymSettings, ...patch, updatedAt: new Date().toISOString() },
      }));
      showToast('Settings saved', 'Club configuration updated.');
    },
    [commitDb, showToast]
  );

  const updateAdminProfile = useCallback(
    (patch: { name: string; email: string; phone: string; avatarUrl?: string }) => {
      if (!currentUser) return;
      commitDb((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === currentUser.id ? { ...u, ...patch } : u)),
      }));
      showToast('Profile updated', 'Account details saved.');
    },
    [currentUser, commitDb, showToast]
  );

  const restoreBackup = useCallback(
    (data: GymDatabase) => {
      if (!data || !Array.isArray(data.members) || !Array.isArray(data.membershipPlans)) {
        return { ok: false, error: 'Invalid backup file structure.' };
      }
      saveDatabase(data);
      setDb(data);
      showToast('Backup restored', 'All gym records loaded from JSON file.');
      return { ok: true };
    },
    [showToast]
  );

  const resetToDemoData = useCallback(() => {
    const fresh = createSeedDatabase();
    fresh.notifications = syncSystemNotifications(fresh);
    saveDatabase(fresh);
    setDb(fresh);
    showToast('Sample dataset loaded', 'Fresh demo records restored.');
  }, [showToast]);

  const clearAllRecords = useCallback(() => {
    commitDb((prev) => ({
      ...prev,
      members: [],
      memberships: [],
      attendance: [],
      payments: [],
      expenses: [],
      notifications: [],
    }));
    showToast('Operational records cleared', 'Plans, staff, and accounts preserved.', 'warning');
  }, [commitDb, showToast]);

  const value: GymContextValue = {
    db,
    currentUser,
    activeRoute,
    setActiveRoute,
    navigateBack,
    canGoBack: routeStack.length > 1,
    toasts,
    dismissToast,
    showToast,
    login,
    loginAsDemoRole,
    resetPasswordRequest,
    logout,
    addMember,
    updateMember,
    deleteMember,
    renewMember,
    addPlan,
    updatePlan,
    deletePlan,
    checkInMember,
    checkOutAttendance,
    deleteAttendance,
    collectPayment,
    deletePayment,
    addExpense,
    updateExpense,
    deleteExpense,
    addStaff,
    updateStaff,
    deleteStaff,
    markStaffAttendance,
    recordSalaryPayment,
    markNotificationRead,
    markAllNotificationsRead,
    clearReadNotifications,
    updateSettings,
    updateAdminProfile,
    restoreBackup,
    resetToDemoData,
    clearAllRecords,
  };

  return <GymContext.Provider value={value}>{children}</GymContext.Provider>;
}

export function useGym(): GymContextValue {
  const ctx = useContext(GymContext);
  if (!ctx) {
    throw new Error('useGym must be used within a GymProvider');
  }
  return ctx;
}
