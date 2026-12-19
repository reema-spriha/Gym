import { AppRoute, UserRole } from '../types/gym';

export interface RolePermissions {
  label: string;
  routes: AppRoute[];
  canManagePlans: boolean;
  canDeleteMembers: boolean;
  canManageStaff: boolean;
  canManageExpenses: boolean;
  canManageSettings: boolean;
  canCollectPayments: boolean;
  canExportReports: boolean;
}

export const ROLE_PERMISSIONS: Record<UserRole, RolePermissions> = {
  admin: {
    label: 'Admin',
    routes: [
      'dashboard',
      'members',
      'plans',
      'attendance',
      'payments',
      'expenses',
      'staff',
      'trainers',
      'reports',
      'notifications',
      'settings',
    ],
    canManagePlans: true,
    canDeleteMembers: true,
    canManageStaff: true,
    canManageExpenses: true,
    canManageSettings: true,
    canCollectPayments: true,
    canExportReports: true,
  },
  receptionist: {
    label: 'Receptionist',
    routes: [
      'dashboard',
      'members',
      'plans',
      'attendance',
      'payments',
      'trainers',
      'notifications',
      'reports',
    ],
    canManagePlans: false,
    canDeleteMembers: false,
    canManageStaff: false,
    canManageExpenses: false,
    canManageSettings: false,
    canCollectPayments: true,
    canExportReports: true,
  },
  trainer: {
    label: 'Trainer',
    routes: [
      'dashboard',
      'members',
      'attendance',
      'trainers',
      'notifications',
    ],
    canManagePlans: false,
    canDeleteMembers: false,
    canManageStaff: false,
    canManageExpenses: false,
    canManageSettings: false,
    canCollectPayments: false,
    canExportReports: false,
  },
};

export function hasRouteAccess(role: UserRole, route: AppRoute): boolean {
  return ROLE_PERMISSIONS[role].routes.includes(route);
}
