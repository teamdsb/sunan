import type { CurrentUser } from '../features/auth/types';

export function workbenchAccess(user: CurrentUser | null) {
  const roles = new Set(user?.roles);
  const admin = user?.isAdmin || roles.has('system_admin');
  return {
    attendance:
      admin ||
      roles.has('attendance_company_manager') ||
      (roles.has('attendance_department_manager') &&
        !!user?.departmentIds?.some((id) => id > 2)),
    approvals: admin || roles.has('approval_board_viewer'),
    operations: admin || roles.has('business') || roles.has('general_office'),
  };
}
export type WorkbenchGrant = keyof ReturnType<typeof workbenchAccess>;
