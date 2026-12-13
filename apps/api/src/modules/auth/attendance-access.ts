import type { CurrentUser } from 'src/common/interfaces/current-user.interface';
import { RoleResolverService } from './role-resolver.service';

// These grants are explicit. Neither a job title nor department membership grants them.
export const WORKBENCH_GRANTS = [
  'attendance_department_manager',
  'attendance_company_manager',
  'approval_board_viewer',
] as const;

export function canViewApprovalBoard(user: CurrentUser) {
  return (
    user.isAdmin ||
    user.roles.includes('system_admin') ||
    user.roles.includes('approval_board_viewer')
  );
}

const resolver = new RoleResolverService();

export function attendanceAccess(user: CurrentUser) {
  const admin = user.isAdmin || user.roles.includes('system_admin');
  const company = admin || user.roles.includes('attendance_company_manager');
  // Company root and "awaiting assignment" cannot be used as management scopes.
  const departmentIds = resolver
    .normalizeDepartmentIds(user.departmentIds ?? [])
    .filter((id) => id > 2);
  const manager =
    user.roles.includes('attendance_department_manager') &&
    departmentIds.length > 0;
  const scope = company ? 'company' : manager ? 'department' : 'self';
  // The legacy workbench stores department codes, while new check-ins retain exact IDs.
  const departmentCodes = resolver.resolveLegacyAttendanceCodes(departmentIds);
  return {
    scope,
    departmentIds,
    departmentCodes,
    canExport: company,
    canConfigure: admin,
  };
}
