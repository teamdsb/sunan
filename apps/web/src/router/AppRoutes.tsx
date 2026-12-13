import { Suspense, lazy, type ComponentType } from 'react';
import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import { useAppSelector } from '../app/hooks';
import { workbenchAccess, type WorkbenchGrant } from './workbenchAccess';
import { myRouteConfig } from './myRouteConfig';
import { officeRouteConfig } from './officeRouteConfig';
import { procurementRouteConfig } from './procurementRouteConfig';
import { workbenchRouteConfig } from './workbenchRouteConfig';

function lazyNamed<
  TModule extends Record<string, unknown>,
  TExport extends keyof TModule,
>(loader: () => Promise<TModule>, exportName: TExport) {
  return lazy(async () => ({
    default: (await loader())[exportName] as ComponentType,
  }));
}

const EnterpriseProfilePage = lazyNamed(
  () => import('../features/enterprise/EnterpriseProfilePage'),
  'EnterpriseProfilePage',
);
const AuthCallbackPage = lazyNamed(
  () => import('../features/auth/AuthCallbackPage'),
  'AuthCallbackPage',
);
const RequireAuth = lazyNamed(() => import('./RequireAuth'), 'RequireAuth');
const PersonalAttendancePage = lazyNamed(() => import('../features/personalAttendance/PersonalAttendancePage'), 'PersonalAttendancePage');
const PersonalAttendanceAdminPage = lazyNamed(() => import('../features/personalAttendance/PersonalAttendanceAdminPage'), 'PersonalAttendanceAdminPage');

function WorkbenchGate({ grant, children }: { grant?: WorkbenchGrant; children: React.ReactElement }) {
  const user = useAppSelector(state => state.auth.currentUser);
  const { moduleCode } = useParams();
  const required = moduleCode === 'business_signin_desk' ? 'operations' : grant;
  if (!required) return children;
  if (!user) return <div role="status">正在确认工作平台权限…</div>;
  return workbenchAccess(user)[required] ? children : <Navigate to={workbenchRouteConfig.home.path} replace />;
}
const AppShell = lazyNamed(() => import('../layouts/AppShell'), 'AppShell');
const MyHomePage = lazyNamed(
  () => import('../features/ui/MyHomePage'),
  'MyHomePage',
);
const EnterpriseProfileDetailPage = lazyNamed(
  () => import('../features/enterprise/EnterpriseProfileDetailPage'),
  'EnterpriseProfileDetailPage',
);
const EnterprisePolicyPage = lazyNamed(
  () => import('../features/enterprise/EnterprisePolicyPage'),
  'EnterprisePolicyPage',
);
const EnterprisePolicyDetailPage = lazyNamed(
  () => import('../features/enterprise/EnterprisePolicyPage'),
  'EnterprisePolicyDetailPage',
);
const CertificateListPage = lazyNamed(
  () => import('../features/certificate/CertificateListPage'),
  'CertificateListPage',
);
const CertificateDetailPage = lazyNamed(
  () => import('../features/certificate/CertificateDetailPage'),
  'CertificateDetailPage',
);
const ReminderDashboardPage = lazyNamed(
  () => import('../features/reminder/ReminderDashboardPage'),
  'ReminderDashboardPage',
);
const ReminderDetailPage = lazyNamed(
  () => import('../features/reminder/ReminderDetailPage'),
  'ReminderDetailPage',
);
const MonitorPage = lazyNamed(
  () => import('../features/monitor/MonitorPage'),
  'MonitorPage',
);
const SettingsPage = lazyNamed(
  () => import('../features/settings/SettingsPage'),
  'SettingsPage',
);
const UserManagementPage = lazyNamed(
  () => import('../features/settings/UserManagementPage'),
  'UserManagementPage',
);
const OfficeHomePage = lazyNamed(
  () => import('../features/office/OfficeHomePage'),
  'OfficeHomePage',
);
const OfficeSearchPage = lazyNamed(
  () => import('../features/office/OfficeSearchPage'),
  'OfficeSearchPage',
);
const OfficeAdminPage = lazyNamed(
  () => import('../features/office/OfficeAdminPage'),
  'OfficeAdminPage',
);
const ProcurementOrderListPage = lazyNamed(
  () => import('../features/procurement/ProcurementOrderListPage'),
  'ProcurementOrderListPage',
);
const ProcurementOrderCreatePage = lazyNamed(
  () => import('../features/procurement/ProcurementOrderCreatePage'),
  'ProcurementOrderCreatePage',
);
const ProcurementOrderDetailPage = lazyNamed(
  () => import('../features/procurement/ProcurementOrderDetailPage'),
  'ProcurementOrderDetailPage',
);
const ProcurementApprovalPage = lazyNamed(
  () => import('../features/procurement/ProcurementApprovalPage'),
  'ProcurementApprovalPage',
);
const ProcurementReportPage = lazyNamed(
  () => import('../features/procurement/ProcurementReportPage'),
  'ProcurementReportPage',
);
const ProcurementReportRequestDetailPage = lazyNamed(
  () => import('../features/procurement/ProcurementReportRequestDetailPage'),
  'ProcurementReportRequestDetailPage',
);
const ProcurementReportApprovalPage = lazyNamed(
  () => import('../features/procurement/ProcurementReportApprovalPage'),
  'ProcurementReportApprovalPage',
);
const ProcurementDictionaryAdminPage = lazyNamed(
  () => import('../features/procurement/ProcurementDictionaryAdminPage'),
  'ProcurementDictionaryAdminPage',
);
const ProcurementBudgetAdminPage = lazyNamed(
  () => import('../features/procurement/ProcurementBudgetAdminPage'),
  'ProcurementBudgetAdminPage',
);
const WorkbenchHomeRoutePage = lazyNamed(
  () => import('../features/workbench/WorkbenchHomeRoutePage'),
  'WorkbenchHomeRoutePage',
);
const MasterDataPage = lazyNamed(
  () => import('../features/workbench/MasterDataPage'),
  'MasterDataPage',
);
const TaskCenterPage = lazyNamed(() => import('../features/workbench/TaskCenterPage'), 'TaskCenterPage');
const TaskDetailPage = lazyNamed(() => import('../features/workbench/TaskDetailPage'), 'TaskDetailPage');
const PlanManagementPage = lazyNamed(() => import('../features/workbench/PlanManagementPage'), 'PlanManagementPage');
const InspectionTemplatePage = lazyNamed(() => import('../features/workbench/InspectionCapaPages'), 'InspectionTemplatePage');
const InspectionPlanPage = lazyNamed(() => import('../features/workbench/InspectionCapaPages'), 'InspectionPlanPage');
const InspectionListPage = lazyNamed(() => import('../features/workbench/InspectionCapaPages'), 'InspectionListPage');
const InspectionDetailPage = lazyNamed(() => import('../features/workbench/InspectionCapaPages'), 'InspectionDetailPage');
const IssueCenterPage = lazyNamed(() => import('../features/workbench/InspectionCapaPages'), 'IssueCenterPage');
const IssueDetailPage = lazyNamed(() => import('../features/workbench/InspectionCapaPages'), 'IssueDetailPage');
const WorkbenchModulePage = lazyNamed(
  () => import('../features/workbench/WorkbenchModulePage'),
  'WorkbenchModulePage',
);
const WorkbenchRecordDetailPage = lazyNamed(
  () => import('../features/workbench/WorkbenchRecordDetailPage'),
  'WorkbenchRecordDetailPage',
);
const WorkbenchAttendancePage = lazyNamed(
  () => import('../features/workbench/WorkbenchAttendancePage'),
  'WorkbenchAttendancePage',
);
const WorkbenchApprovalPage = lazyNamed(
  () => import('../features/workbench/WorkbenchApprovalPage'),
  'WorkbenchApprovalPage',
);

function renderLazyPage(page: JSX.Element) {
  return (
    <Suspense
      fallback={
        <div className="route-loading-panel" role="status" aria-live="polite">
          <span>页面加载中...</span>
        </div>
      }
    >
      {page}
    </Suspense>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/auth/callback"
        element={renderLazyPage(<AuthCallbackPage />)}
      />
      <Route element={renderLazyPage(<RequireAuth />)}>
        <Route element={renderLazyPage(<AppShell />)}>
          <Route
            path={myRouteConfig.myHome.path}
            element={renderLazyPage(<MyHomePage />)}
          />
          <Route
            path={myRouteConfig.enterpriseProfile.path}
            element={renderLazyPage(<EnterpriseProfilePage />)}
          />
          <Route
            path={myRouteConfig.enterpriseProfile.detailPath}
            element={renderLazyPage(<EnterpriseProfileDetailPage />)}
          />
          <Route
            path={myRouteConfig.enterprisePolicy.path}
            element={renderLazyPage(<EnterprisePolicyPage />)}
          />
          <Route
            path={myRouteConfig.enterprisePolicy.detailPath}
            element={renderLazyPage(<EnterprisePolicyDetailPage />)}
          />
          <Route
            path={myRouteConfig.certificates.path}
            element={renderLazyPage(<CertificateListPage />)}
          />
          <Route
            path={myRouteConfig.certificates.detailPath}
            element={renderLazyPage(<CertificateDetailPage />)}
          />
          <Route
            path={myRouteConfig.reminders.path}
            element={renderLazyPage(<ReminderDashboardPage />)}
          />
          <Route
            path={myRouteConfig.reminders.detailPath}
            element={renderLazyPage(<ReminderDetailPage />)}
          />
          <Route
            path={myRouteConfig.masterData.path}
            element={renderLazyPage(<MasterDataPage />)}
          />
          <Route
            path={myRouteConfig.monitors.path}
            element={renderLazyPage(<MonitorPage />)}
          />
          <Route
            path={myRouteConfig.monitors.detailPath}
            element={renderLazyPage(<MonitorPage />)}
          />
          <Route
            path={myRouteConfig.settings.path}
            element={renderLazyPage(<SettingsPage />)}
          />
          <Route
            path={myRouteConfig.userManagement.path}
            element={renderLazyPage(<UserManagementPage />)}
          />
          <Route
            path={officeRouteConfig.officeHome.path}
            element={renderLazyPage(<OfficeHomePage />)}
          />
          <Route
            path={officeRouteConfig.officeSearch.path}
            element={renderLazyPage(<OfficeSearchPage />)}
          />
          <Route
            path={officeRouteConfig.officeAdmin.path}
            element={renderLazyPage(<OfficeAdminPage />)}
          />
          <Route
            path={procurementRouteConfig.orderList.path}
            element={renderLazyPage(<ProcurementOrderListPage />)}
          />
          <Route
            path={procurementRouteConfig.orderCreate.path}
            element={renderLazyPage(<ProcurementOrderCreatePage />)}
          />
          <Route
            path={procurementRouteConfig.orderDetail.path}
            element={renderLazyPage(<ProcurementOrderDetailPage />)}
          />
          <Route
            path={procurementRouteConfig.approvals.path}
            element={renderLazyPage(<ProcurementApprovalPage />)}
          />
          <Route
            path={procurementRouteConfig.reports.path}
            element={renderLazyPage(<ProcurementReportPage />)}
          />
          <Route
            path={procurementRouteConfig.reportRequestDetail.path}
            element={renderLazyPage(<ProcurementReportRequestDetailPage />)}
          />
          <Route
            path={procurementRouteConfig.reportApprovals.path}
            element={renderLazyPage(<ProcurementReportApprovalPage />)}
          />
          <Route
            path={procurementRouteConfig.dictionaries.path}
            element={renderLazyPage(<ProcurementDictionaryAdminPage />)}
          />
          <Route
            path={procurementRouteConfig.budgets.path}
            element={renderLazyPage(<ProcurementBudgetAdminPage />)}
          />
          <Route
            path={workbenchRouteConfig.home.path}
            element={renderLazyPage(<WorkbenchHomeRoutePage />)}
          />
          <Route
            path={workbenchRouteConfig.masterData.path}
            element={renderLazyPage(<MasterDataPage />)}
          />
          <Route path={workbenchRouteConfig.tasks.path} element={renderLazyPage(<TaskCenterPage />)} />
          <Route path={workbenchRouteConfig.taskDetail.path} element={renderLazyPage(<TaskDetailPage />)} />
          <Route path={workbenchRouteConfig.plans.path} element={renderLazyPage(<PlanManagementPage />)} />
          <Route path={workbenchRouteConfig.planDetail.path} element={renderLazyPage(<PlanManagementPage />)} />
          <Route path={workbenchRouteConfig.inspectionTemplates.path} element={renderLazyPage(<InspectionTemplatePage />)} />
          <Route path={workbenchRouteConfig.inspectionPlans.path} element={renderLazyPage(<InspectionPlanPage />)} />
          <Route path={workbenchRouteConfig.inspections.path} element={renderLazyPage(<InspectionListPage />)} />
          <Route path={workbenchRouteConfig.inspectionDetail.path} element={renderLazyPage(<InspectionDetailPage />)} />
          <Route path={workbenchRouteConfig.issues.path} element={renderLazyPage(<IssueCenterPage />)} />
          <Route path={workbenchRouteConfig.issueDetail.path} element={renderLazyPage(<IssueDetailPage />)} />
          <Route
            path={workbenchRouteConfig.module.path}
            element={<WorkbenchGate>{renderLazyPage(<WorkbenchModulePage />)}</WorkbenchGate>}
          />
          <Route
            path="/workbench/self-inspection/records/:recordId"
            element={renderLazyPage(<WorkbenchRecordDetailPage />)}
          />
          <Route
            path={workbenchRouteConfig.recordDetail.path}
            element={renderLazyPage(<WorkbenchRecordDetailPage />)}
          />
          <Route path={workbenchRouteConfig.checkIn.path} element={renderLazyPage(<PersonalAttendancePage />)} />
          <Route path={workbenchRouteConfig.attendanceManagement.path}
            element={<WorkbenchGate grant="attendance">{renderLazyPage(<PersonalAttendanceAdminPage />)}</WorkbenchGate>} />
          <Route
            path={workbenchRouteConfig.attendanceStatistics.path}
            element={<WorkbenchGate grant="attendance">{renderLazyPage(<WorkbenchAttendancePage />)}</WorkbenchGate>}
          />
          <Route
            path={workbenchRouteConfig.approvals.path}
            element={<WorkbenchGate grant="approvals">{renderLazyPage(<WorkbenchApprovalPage />)}</WorkbenchGate>}
          />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/my" replace />} />
    </Routes>
  );
}
