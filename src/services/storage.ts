import { createSeedDatabase, DEFAULT_SETTINGS } from '../data/seed';
import { GymDatabase, Member, NotificationItem } from '../types/gym';
import { daysBetween, getEffectiveMemberStatus, isExpiringSoon, todayISO } from '../utils/format';

const DB_STORAGE_KEY = 'reema_gym_database_v1';
const SESSION_STORAGE_KEY = 'reema_gym_session_v1';

export interface SessionData {
  userId: string;
  signedInAt: string;
}

export function loadDatabase(): GymDatabase {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedDatabase();
      seeded.notifications = syncSystemNotifications(seeded);
      saveDatabase(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw) as Partial<GymDatabase>;
    const normalized: GymDatabase = {
      users: Array.isArray(parsed.users) ? parsed.users : createSeedDatabase().users,
      members: Array.isArray(parsed.members) ? parsed.members : [],
      membershipPlans: Array.isArray(parsed.membershipPlans) ? parsed.membershipPlans : [],
      memberships: Array.isArray(parsed.memberships) ? parsed.memberships : [],
      attendance: Array.isArray(parsed.attendance) ? parsed.attendance : [],
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      staff: Array.isArray(parsed.staff) ? parsed.staff : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      gymSettings: { ...DEFAULT_SETTINGS, ...(parsed.gymSettings ?? {}) },
      version: typeof parsed.version === 'number' ? parsed.version : 1,
      lastUpdated: typeof parsed.lastUpdated === 'string' ? parsed.lastUpdated : new Date().toISOString(),
    };
    normalized.members = normalized.members.map((m) => ({
      ...m,
      status: getEffectiveMemberStatus(m),
    }));
    return normalized;
  } catch {
    const fallback = createSeedDatabase();
    fallback.notifications = syncSystemNotifications(fallback);
    saveDatabase(fallback);
    return fallback;
  }
}

export function saveDatabase(db: GymDatabase): void {
  const payload: GymDatabase = {
    ...db,
    lastUpdated: new Date().toISOString(),
  };
  localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(payload));
}

export function loadSession(): SessionData | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SessionData;
    return parsed?.userId ? parsed : null;
  } catch {
    return null;
  }
}

export function saveSession(session: SessionData | null): void {
  if (!session) {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    return;
  }
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
}

export function syncSystemNotifications(db: GymDatabase): NotificationItem[] {
  const today = todayISO();
  const reminderDays = db.gymSettings.expiryReminderDays || 7;
  const existingByKey = new Map<string, NotificationItem>();
  db.notifications.forEach((n) => existingByKey.set(n.dedupeKey, n));

  const generated: NotificationItem[] = [...db.notifications];

  const ensureNotification = (
    dedupeKey: string,
    payload: Omit<NotificationItem, 'id' | 'read' | 'createdAt' | 'dedupeKey'>
  ) => {
    if (existingByKey.has(dedupeKey)) return;
    const item: NotificationItem = {
      id: `ntf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      read: false,
      createdAt: new Date().toISOString(),
      dedupeKey,
      ...payload,
    };
    generated.unshift(item);
    existingByKey.set(dedupeKey, item);
  };

  db.members.forEach((m: Member) => {
    const status = getEffectiveMemberStatus(m, today);
    if (status === 'expired') {
      ensureNotification(`expired_${m.id}_${m.membershipExpiryDate}`, {
        type: 'expired',
        title: 'Membership expired',
        message: `${m.fullName} (${m.memberCode}) expired on ${m.membershipExpiryDate}.`,
        memberId: m.id,
        memberName: m.fullName,
        memberPhone: m.phone,
      });
    } else if (isExpiringSoon(m, reminderDays, today)) {
      const left = daysBetween(today, m.membershipExpiryDate);
      ensureNotification(`expiring_${m.id}_${m.membershipExpiryDate}`, {
        type: 'expiring_soon',
        title: left === 0 ? 'Expires today' : `Expiring in ${left} day${left === 1 ? '' : 's'}`,
        message: `${m.fullName} (${m.memberCode}) on ${m.planName} ends on ${m.membershipExpiryDate}.`,
        memberId: m.id,
        memberName: m.fullName,
        memberPhone: m.phone,
      });
    }

    if (m.pendingAmount > 0) {
      ensureNotification(`pending_${m.id}_${m.pendingAmount}`, {
        type: 'payment_pending',
        title: 'Pending payment balance',
        message: `${m.fullName} (${m.memberCode}) has ${db.gymSettings.currencySymbol}${m.pendingAmount.toLocaleString('en-IN')} pending.`,
        memberId: m.id,
        memberName: m.fullName,
        memberPhone: m.phone,
      });
    }
  });

  return generated.slice(0, 120);
}

export function generateNextMemberCode(members: Member[]): string {
  const maxNum = members.reduce((max, m) => {
    const match = m.memberCode.match(/(\d+)$/);
    const n = match ? Number(match[1]) : 1000;
    return Math.max(max, Number.isFinite(n) ? n : 1000);
  }, 1000);
  return `RG-${maxNum + 1}`;
}

export function generateReceiptNo(prefix: string, count: number): string {
  const year = new Date().getFullYear();
  return `${prefix || 'RG'}-${year}-${String(1001 + count)}`;
}
