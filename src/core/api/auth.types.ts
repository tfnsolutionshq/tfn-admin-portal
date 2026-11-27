import type { PortalRole } from '@/data/types';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  is_active: boolean;
  must_change_password: boolean;
  roles: string[];
  permissions: string[];
  created_at: string;
}

export interface LoginPayload {
  email: string;
  password: string;
  device_name?: string;
}

export interface LoginResponse {
  token: string;
  token_type: string;
  expires_at?: string;
  user: AuthUser;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export interface ChangePasswordPayload {
  current_password: string;
  password: string;
  password_confirmation: string;
}

export interface MessageResponse {
  message?: string;
}

export type AdminPermissionArea =
  | 'programmes'
  | 'cohorts'
  | 'admissions'
  | 'finance'
  | 'certificates'
  | 'hub'
  | 'website'
  | 'inbox'
  | 'classrooms'
  | 'people'
  | 'staff'
  | 'settings'
  | 'reports';

export function isSuperAdmin(user: AuthUser | null | undefined): boolean {
  if (!user) return false;
  return user.roles.some((r) => r.toLowerCase() === 'super-admin' || r.toLowerCase() === 'super_admin');
}

export function resolvePortalRole(user: AuthUser | null | undefined): PortalRole {
  if (!user || !user.roles.length) return 'admin';
  const lower = user.roles.map((r) => r.toLowerCase());
  if (lower.some((r) => r === 'student' || r === 'applicant')) {
    // Only route to student portal if they don't also hold an admin/facilitator role
    const hasStaffOrFac = lower.some((r) => r !== 'student' && r !== 'applicant');
    if (!hasStaffOrFac) return 'stu';
  }
  if (
    lower.some((r) => r === 'instructor' || r === 'facilitator') &&
    !lower.some((r) => r !== 'instructor' && r !== 'facilitator' && r !== 'student')
  ) {
    return 'fac';
  }
  return 'admin';
}

export function getDefaultRouteForUser(user: AuthUser | null | undefined): string {
  if (!user) return '/';
  if (user.must_change_password) return '/change-password';
  const role = resolvePortalRole(user);
  if (role === 'fac') return '/fac/today';
  if (role === 'stu') return '/stu/today';
  return '/admin/dashboard';
}

export function canAccessArea(
  user: AuthUser | null | undefined,
  areas?: AdminPermissionArea | AdminPermissionArea[],
): boolean {
  if (!user) return false;
  if (!areas) return true;
  if (isSuperAdmin(user)) return true;

  const list = Array.isArray(areas) ? areas : [areas];
  if (!list.length) return true;

  const perms = user.permissions.map((p) => p.toLowerCase());
  if (perms.includes('*') || perms.includes('all')) return true;

  return list.some((area) => {
    const prefix = area.toLowerCase();
    return perms.some(
      (p) =>
        p === prefix ||
        p.startsWith(`${prefix}.`) ||
        p.startsWith(`${prefix}:`) ||
        p.endsWith(`.${prefix}`) ||
        p.includes(`${prefix}.`),
    );
  });
}

export function formatRoleLabel(roles: string[] | undefined): string {
  if (!roles || !roles.length) return 'Staff';
  const primary = roles[0];
  return primary
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
