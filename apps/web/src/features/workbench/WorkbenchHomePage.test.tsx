import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WorkbenchHomePage } from './WorkbenchHomePage';

vi.mock('./FuelPanel', () => ({ FuelStatisticsPanel: () => <div>燃油月报组件</div>, FuelActualPanel: () => <div>燃油实绩组件</div> }));
vi.mock('./AttendanceDetailsPanel', () => ({ AttendanceDetailsPanel: () => <div>考勤明细组件</div> }));
vi.mock('../files/FileUploadField', () => ({
  FileUploadField: () => <button type="button">上传文件</button>,
}));
vi.mock('../files/useFileUpload', () => ({
  useFileUpload: () => ({
    uploadFile: vi.fn().mockResolvedValue({ id: 'signature-file' }),
  }),
}));

const mockNavigate = vi.fn();
const identity = vi.hoisted(() => ({ roles: ['all_authenticated', 'system_admin'] }));
vi.mock('../../app/hooks', () => ({ useAppSelector: () => identity }));
let mockSearchParams = new URLSearchParams();
const mockSetSearchParams = vi.fn();
const mockGetWorkbenchDashboardQuery = vi.fn();
const mockGetWorkbenchRecordsQuery = vi.fn();
const mockGetWorkbenchRecordQuery = vi.fn();
const mockGetWorkbenchRecordIssuesQuery = vi.fn();
const mockGetWorkbenchModuleSchemaQuery = vi.fn();
const mockGetWorkbenchAttendanceStatisticsQuery = vi.fn();
const mockTriggerPrintSnapshot = vi.fn();
const mockCreateWorkbenchRecord = vi.fn();
const mockPerformWorkbenchRecordAction = vi.fn();
const mockLaunchWorkbenchApproval = vi.fn();
const mockUploadWorkbenchRecordAttachment = vi.fn();
const mockCreateSignatureEvidence = vi.fn();
const mockCreateLocationEvidence = vi.fn();
const mockWxInvoke = vi.fn();
const mockScrollTo = vi.fn();
const mockScrollIntoView = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual =
    await vi.importActual<typeof import('react-router-dom')>(
      'react-router-dom',
    );
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useSearchParams: () => [mockSearchParams, mockSetSearchParams],
  };
});

vi.mock('./workbenchApi', () => ({
  useGetInspectionPeopleQuery: () => ({ data: { data: [] } }),
  useGetWorkbenchDashboardQuery: () => mockGetWorkbenchDashboardQuery(),
  useGetWorkbenchRecordsQuery: (params: unknown, options: unknown) =>
    mockGetWorkbenchRecordsQuery(params, options),
  useGetWorkbenchRecordQuery: (recordId: string, options: unknown) =>
    mockGetWorkbenchRecordQuery(recordId, options),
  useGetWorkbenchRecordIssuesQuery: (recordId: string, options: unknown) =>
    mockGetWorkbenchRecordIssuesQuery(recordId, options),
  useGetWorkbenchModuleSchemaQuery: (moduleCode: string, options: unknown) =>
    mockGetWorkbenchModuleSchemaQuery(moduleCode, options),
  useGetWorkbenchAttendanceStatisticsQuery: (
    params: unknown,
    options: unknown,
  ) => mockGetWorkbenchAttendanceStatisticsQuery(params, options),
  useLazyGetWorkbenchPrintSnapshotQuery: () => [
    mockTriggerPrintSnapshot,
    { isFetching: false },
  ],
  useLazyGetWorkbenchAttachmentDownloadUrlQuery: () => [vi.fn()],
  useCreateWorkbenchRecordMutation: () => [
    mockCreateWorkbenchRecord,
    { isLoading: false },
  ],
  usePerformWorkbenchRecordActionMutation: () => [
    mockPerformWorkbenchRecordAction,
    { isLoading: false },
  ],
  useLaunchWorkbenchApprovalMutation: () => [
    mockLaunchWorkbenchApproval,
    { isLoading: false },
  ],
  useUploadWorkbenchRecordAttachmentMutation: () => [
    mockUploadWorkbenchRecordAttachment,
    { isLoading: false },
  ],
  useCreateWorkbenchSignatureEvidenceMutation: () => [
    mockCreateSignatureEvidence,
    { isLoading: false },
  ],
  useCreateWorkbenchLocationEvidenceMutation: () => [
    mockCreateLocationEvidence,
    { isLoading: false },
  ],
}));

vi.mock('./masterDataApi', () => ({
  useGetMasterDataVesselsQuery: () => ({
    data: {
      data: [
        { id: 'vessel-1', name: '苏南022', code: 'SN022' },
        { id: 'vessel-2', name: '苏南023', code: 'SN023' },
      ],
    },
    isLoading: false,
  }),
}));

vi.mock('../../hooks/useWecomJsSdk', () => ({
  useWecomJsSdk: () => ({ isReady: true, error: null }),
}));

describe('WorkbenchHomePage', () => {
  beforeEach(() => {
    identity.roles = ['all_authenticated', 'system_admin'];
    mockSearchParams = new URLSearchParams();
    mockSetSearchParams.mockReset();
    vi.clearAllMocks();
    window.scrollTo = mockScrollTo;
    window.requestAnimationFrame = (callback: FrameRequestCallback) => {
      callback(0);
      return 0;
    };
    Element.prototype.scrollIntoView = mockScrollIntoView;
    mockWxInvoke.mockImplementation((_api, _config, callback) =>
      callback({ err_msg: 'thirdPartyOpenPage:ok' }),
    );
    window.wx = {
      config: vi.fn(),
      ready: vi.fn(),
      error: vi.fn(),
      agentConfig: vi.fn(),
      chooseImage: vi.fn(),
      uploadImage: vi.fn(),
      invoke: mockWxInvoke,
      previewFile: vi.fn(),
    };
    mockTriggerPrintSnapshot.mockReturnValue({
      unwrap: vi
        .fn()
        .mockResolvedValue({
          data: { paperSize: 'A4', renderedFormat: 'pdf' },
        }),
    });
    mockUploadWorkbenchRecordAttachment.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({ data: { id: 'att-1' } }),
    });
    mockGetWorkbenchDashboardQuery.mockReturnValue({
      data: {
        data: {
          pendingTotal: 5,
          approvalPendingTotal: 2,
          alerts: [{ code: 'a1', message: '审批回调待重试 1 条' }],
          modules: [
            {
              moduleCode: 'shipping_chart_update',
              moduleName: '海图更新',
              departmentCode: 'shipping',
              templateType: 'ledger_form',
              pendingCount: 1,
              requiresApproval: false,
              supportsPrint: true,
              supportsStatistics: false,
              mobileFirst: true,
            },
            {
              moduleCode: 'business_signin_desk',
              moduleName: '签到台',
              departmentCode: 'general_office',
              templateType: 'attendance_statistics',
              pendingCount: 3,
              requiresApproval: true,
              supportsPrint: true,
              supportsStatistics: true,
              mobileFirst: true,
            },
            {
              moduleCode: 'shipping_fuel_bunkering_approval',
              moduleName: '燃油加注审批',
              departmentCode: 'shipping',
              templateType: 'service_asset',
              pendingCount: 2,
              requiresApproval: true,
              supportsPrint: true,
              supportsStatistics: true,
              mobileFirst: true,
            },
          ],
        },
      },
      isLoading: false,
      isError: false,
    });
    mockGetWorkbenchRecordsQuery.mockReturnValue({
      data: {
        data: [
          {
            id: 'record-1',
            moduleCode: 'shipping_chart_update',
            title: '海图批次 2026-04',
            status: 'assigned',
            vesselId: 'ship-1',
            occurredAt: '2026-04-22T10:00:00.000+08:00',
            approvalChannel: 'internal',
          },
        ],
        pagination: {
          page: 1,
          pageSize: 20,
          total: 1,
        },
      },
      isLoading: false,
      isError: false,
    });
    mockGetWorkbenchRecordQuery.mockReturnValue({
      data: undefined,
      isFetching: false,
    });
    mockGetWorkbenchRecordIssuesQuery.mockReturnValue({ data: { data: [] } });
    mockGetWorkbenchModuleSchemaQuery.mockReturnValue({
      data: {
        data: {
          moduleCode: 'shipping_chart_update',
          templateType: 'ledger_form',
          sections: [],
        },
      },
      isLoading: false,
    });
    mockGetWorkbenchAttendanceStatisticsQuery.mockReturnValue({
      currentData: {
        data: {
          month: '2026-04',
          summary: {
            totalCheckIns: 10,
            financeAndShippingCheckIns: 4,
            operationFlowCheckIns: 6,
            morningCount: 7,
            afternoonCount: 3,
            inRangeCount: 8,
            outRangeCount: 2,
            businessTripCount: 1,
            normalDutyCount: 9,
          },
          moduleTotals: [],
        },
      },
      isLoading: false,
    });
  });

  it('新成员可以进入个人签到，不请求考勤统计或审批看板', () => {
    identity.roles = ['all_authenticated'];
    render(<WorkbenchHomePage routeAware />);
    fireEvent.click(screen.getByRole('button', { name: /个人签到/ }));
    expect(mockNavigate).toHaveBeenCalledWith('/workbench/check-in');
    expect(screen.queryByRole('button', {name: /考勤统计|签到管理|审批看板/})).toBeNull();
    expect(mockGetWorkbenchAttendanceStatisticsQuery).toHaveBeenCalledWith(expect.anything(), { skip: true });
    expect(mockGetWorkbenchRecordsQuery).toHaveBeenCalledWith(expect.objectContaining({status:'approval_pending'}), {skip: true});
  });

  it('supports route-aware navigation for workbench entry links', () => {
    render(<WorkbenchHomePage routeAware />);

    fireEvent.click(screen.getByRole('button', { name: /考勤统计/ }));
    fireEvent.click(screen.getByRole('button', { name: /审批看板/ }));
    fireEvent.click(screen.getAllByRole('button', { name: /海图更新/ })[0]);
    fireEvent.click(
      screen.getAllByRole('button', { name: /海图批次 2026-04/ })[0],
    );

    expect(mockNavigate).toHaveBeenCalledWith(
      '/workbench/statistics/attendance',
    );
    expect(mockNavigate).toHaveBeenCalledWith('/workbench/approvals');
    expect(mockNavigate).toHaveBeenCalledWith(
      '/workbench/modules/shipping_chart_update',
    );
    expect(mockNavigate).toHaveBeenCalledWith('/workbench/records/record-1');
  });

  it('keeps the home entry at the top instead of a stale module scroll position', () => {
    render(<WorkbenchHomePage routeAware />);

    expect(mockScrollTo).toHaveBeenCalledWith({ top: 0, left: 0 });
    expect(mockScrollIntoView).not.toHaveBeenCalled();
  });

  it('expands all real module entries and all records from the loaded page', () => {
    const dashboard = mockGetWorkbenchDashboardQuery().data.data;
    mockGetWorkbenchDashboardQuery.mockReturnValue({
      data: {
        data: {
          ...dashboard,
          modules: [
            ...dashboard.modules,
            {
              moduleCode: 'goa_meeting',
              moduleName: '会议管理',
              departmentCode: 'general_office',
              templateType: 'ledger_form',
              pendingCount: 0,
              requiresApproval: false,
              supportsPrint: true,
              supportsStatistics: false,
              mobileFirst: false,
            },
          ],
        },
      },
      isLoading: false,
      isError: false,
    });
    const records = Array.from({ length: 4 }, (_, index) => ({
      id: `record-${index + 1}`,
      moduleCode: 'shipping_chart_update',
      title: `海图记录 ${index + 1}`,
      status: 'assigned',
      vesselId: 'ship-1',
      occurredAt: `2026-04-${22 - index}T10:00:00.000+08:00`,
      approvalChannel: 'internal',
    }));
    mockGetWorkbenchRecordsQuery.mockReturnValue({
      data: {
        data: records,
        pagination: { page: 1, pageSize: 20, total: 4 },
      },
      isLoading: false,
      isError: false,
    });

    render(<WorkbenchHomePage routeAware />);

    const moduleSection = screen
      .getByRole('heading', { name: '模块入口' })
      .closest('section');
    expect(moduleSection).not.toBeNull();
    expect(within(moduleSection!).queryByText('会议管理')).toBeNull();
    fireEvent.click(
      within(moduleSection!).getByRole('button', { name: /查看全部/ }),
    );
    expect(within(moduleSection!).getByText('会议管理')).toBeInTheDocument();

    const recordSection = screen
      .getByRole('heading', { name: '最近记录' })
      .closest('section');
    expect(recordSection).not.toBeNull();
    expect(within(recordSection!).queryByText('海图记录 4')).toBeNull();
    fireEvent.click(
      within(recordSection!).getByRole('button', { name: /展开本页/ }),
    );
    expect(within(recordSection!).getByText('海图记录 4')).toBeInTheDocument();
  });

  it('anchors direct module entries to the module record list', () => {
    render(
      <WorkbenchHomePage routeAware initialModuleCode="business_signin_desk" />,
    );

    expect(
      screen.getByText('签到台').closest('.workbench-module-card'),
    ).toHaveClass('is-selected');
    expect(mockScrollIntoView).toHaveBeenCalledWith({ block: 'start' });
  });

  it('puts the selected task-board module first and supports collapsing the board', () => {
    const dashboard = mockGetWorkbenchDashboardQuery().data.data;
    mockGetWorkbenchDashboardQuery.mockReturnValue({
      data: {
        data: {
          ...dashboard,
          modules: [
            ...dashboard.modules,
            {
              moduleCode: 'goa_meeting',
              moduleName: '会议管理',
              departmentCode: 'general_office',
              templateType: 'ledger_form',
              pendingCount: 0,
              requiresApproval: false,
              supportsPrint: true,
              supportsStatistics: false,
              mobileFirst: false,
            },
          ],
        },
      },
      isLoading: false,
      isError: false,
    });

    render(<WorkbenchHomePage routeAware initialModuleCode="goa_meeting" />);

    const grid = screen.getByTestId('workbench-module-grid');
    expect(grid.firstElementChild).toHaveAttribute('data-module-code', 'goa_meeting');
    expect(grid).toHaveClass('is-collapsed');
    fireEvent.click(screen.getByRole('button', { name: '展开任务看板' }));
    expect(screen.getByTestId('workbench-module-grid')).not.toHaveClass('is-collapsed');
    fireEvent.click(screen.getByRole('button', { name: '收起任务看板' }));
    expect(screen.getByTestId('workbench-module-grid')).toHaveClass('is-collapsed');
  });

  it('formats workbench record times as Shanghai date-time text', () => {
    render(<WorkbenchHomePage routeAware initialModuleCode="shipping_chart_update" />);

    expect(screen.getAllByText('2026-04-22 10:00').length).toBeGreaterThan(0);
    expect(screen.queryByText('2026-04-22T10:00:00.000+08:00')).toBeNull();
  });

  it('uses selectable vessel and date-time controls for voyage approval records', async () => {
    const dashboard = mockGetWorkbenchDashboardQuery().data.data;
    mockGetWorkbenchDashboardQuery.mockReturnValue({
      data: {
        data: {
          ...dashboard,
          modules: [
            {
              moduleCode: 'shipping_voyage_approval',
              moduleName: '航次计划审批',
              departmentCode: 'shipping',
              templateType: 'wecom_approval',
              pendingCount: 0,
              requiresApproval: true,
              supportsPrint: true,
              supportsStatistics: false,
              mobileFirst: true,
            },
          ],
        },
      },
      isLoading: false,
      isError: false,
    });
    mockGetWorkbenchModuleSchemaQuery.mockReturnValue({
      data: {
        data: {
          moduleCode: 'shipping_voyage_approval',
          templateType: 'wecom_approval',
          sections: [
            {
              key: 'voyage',
              title: '航次计划审批单',
              fields: [
                {
                  key: 'departureAt',
                  label: '预计离港时间',
                  required: true,
                  inputType: 'datetime',
                },
              ],
            },
          ],
        },
      },
      isLoading: false,
    });
    mockCreateWorkbenchRecord.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({ data: { id: 'record-voyage-1' } }),
    });

    render(
      <WorkbenchHomePage
        routeAware
        initialModuleCode="shipping_voyage_approval"
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '新建审批记录' }));
    expect(screen.getByLabelText('发生时间（可选）')).toBeInTheDocument();
    expect(screen.getByLabelText('预计离港时间')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('记录标题'), {
      target: { value: '航次计划审批-苏南022' },
    });
    fireEvent.change(screen.getByLabelText('摘要'), {
      target: { value: '北海到钦州航次' },
    });
    fireEvent.change(screen.getByLabelText('发生时间（可选）'), {
      target: { value: '2026-04-21T08:00' },
    });
    fireEvent.keyDown(screen.getByLabelText('发生时间（可选）'), { key: 'Enter', code: 'Enter' });
    fireEvent.blur(screen.getByLabelText('发生时间（可选）'));
    fireEvent.change(screen.getByLabelText('预计离港时间'), {
      target: { value: '2026-04-21T10:30' },
    });
    fireEvent.keyDown(screen.getByLabelText('预计离港时间'), { key: 'Enter', code: 'Enter' });
    fireEvent.blur(screen.getByLabelText('预计离港时间'));
    fireEvent.mouseDown(screen.getByRole('combobox', { name: '船舶（可选）' }));
    expect(await screen.findByText('苏南022 (SN022)')).toBeInTheDocument();
    fireEvent.click(screen.getByText('苏南022 (SN022)'));
    fireEvent.click(screen.getByText(/提\s*交/));

    await waitFor(() => {
      expect(mockCreateWorkbenchRecord).toHaveBeenCalledWith(
        expect.objectContaining({
          moduleCode: 'shipping_voyage_approval',
          vesselId: 'vessel-1',
          occurredAt: expect.stringMatching(/2026-04-21T/),
          payload: {
            departureAt: expect.stringMatching(/2026-04-21T/),
          },
        }),
      );
    });
  });

  it('submits numeric schema fields as numbers', async () => {
    mockGetWorkbenchModuleSchemaQuery.mockReturnValue({ data: { data: { moduleCode: 'shipping_chart_update', templateType: 'ledger_form', sections: [{ key: 'attendance', title: '工时', fields: [{ key: 'workHours', label: '工时（小时）', inputType: 'number', required: true }] }] } }, isLoading: false });
    mockCreateWorkbenchRecord.mockReturnValue({ unwrap: () => Promise.resolve({ data: { id: 'numeric-record' } }) });
    render(<WorkbenchHomePage routeAware initialModuleCode="shipping_chart_update" />);
    fireEvent.click(screen.getByRole('button', { name: '新建台账记录' }));
    fireEvent.change(screen.getByLabelText('记录标题'), { target: { value: '当班记录' } });
    fireEvent.change(screen.getByLabelText('摘要'), { target: { value: '正常值班' } });
    fireEvent.change(screen.getByLabelText('工时（小时）'), { target: { value: '8.5' } });
    fireEvent.blur(screen.getByLabelText('工时（小时）'));
    fireEvent.click(screen.getByText(/提\s*交/));
    await waitFor(() => expect(mockCreateWorkbenchRecord).toHaveBeenCalledWith(expect.objectContaining({ payload: { workHours: 8.5 } })));
  });

  it('adds return actions for direct module, approval and attendance entries', () => {
    const { rerender } = render(
      <WorkbenchHomePage
        routeAware
        initialModuleCode="shipping_chart_update"
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '返回工作台首页' }));
    expect(mockNavigate).toHaveBeenCalledWith('/workbench');

    rerender(<WorkbenchHomePage routeAware moduleFilter="requiresApproval" />);
    fireEvent.click(screen.getByRole('button', { name: '返回工作台首页' }));
    expect(mockNavigate).toHaveBeenCalledWith('/workbench');

    rerender(<WorkbenchHomePage routeAware statisticsOnly />);
    fireEvent.click(screen.getByRole('button', { name: '返回工作台首页' }));
    expect(mockNavigate).toHaveBeenCalledWith('/workbench');
  });

  it('renders workbench side rail from real records without static schedule samples', () => {
    render(<WorkbenchHomePage routeAware />);

    expect(screen.getByText('最近记录')).toBeInTheDocument();
    expect(screen.getByText('优先处理')).toBeInTheDocument();
    expect(screen.getAllByText('海图批次 2026-04').length).toBeGreaterThan(0);
    expect(screen.queryByText('总经办例会')).not.toBeInTheDocument();
    expect(screen.queryByText('证书到期确认')).not.toBeInTheDocument();
    expect(screen.queryByText('+4 今日')).not.toBeInTheDocument();
    expect(screen.queryByText('低于 SLA')).not.toBeInTheDocument();
    expect(screen.getByText('审批回调待重试 1 条')).toBeInTheDocument();
  });

  it('loads approval-pending priorities independently from the recent-record page', () => {
    const recentClosedRecords = Array.from({ length: 20 }, (_, index) => ({
      id: `closed-${index + 1}`,
      moduleCode: 'shipping_chart_update',
      title: `已关闭记录 ${index + 1}`,
      status: 'closed',
      vesselId: 'ship-1',
      occurredAt: `2026-04-${String(30 - index).padStart(2, '0')}T10:00:00.000+08:00`,
      approvalChannel: 'internal',
    }));
    mockGetWorkbenchRecordsQuery.mockImplementation(
      (params: { status?: string }) => ({
        data:
          params?.status === 'approval_pending'
            ? {
                data: [
                  {
                    id: 'older-approval',
                    moduleCode: 'business_signin_desk',
                    title: '较早的待审批记录',
                    status: 'approval_pending',
                    vesselId: null,
                    occurredAt: '2026-03-01T10:00:00.000+08:00',
                    approvalChannel: 'internal',
                  },
                ],
                pagination: { page: 1, pageSize: 100, total: 1 },
              }
            : {
                data: recentClosedRecords,
                pagination: { page: 1, pageSize: 20, total: 20 },
              },
        isLoading: false,
        isError: false,
      }),
    );

    render(<WorkbenchHomePage routeAware />);

    const prioritySection = screen
      .getByRole('heading', { name: '优先处理' })
      .closest('section');
    expect(prioritySection).not.toBeNull();
    expect(
      within(prioritySection!).getByText('较早的待审批记录'),
    ).toBeInTheDocument();
    expect(mockGetWorkbenchRecordsQuery).toHaveBeenCalledWith(
      { status: 'approval_pending', page: 1, pageSize: 100 },
      { skip: false },
    );
  });

  it('shows a partial-data error when the dashboard request fails', () => {
    mockGetWorkbenchDashboardQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
    });

    render(<WorkbenchHomePage routeAware />);

    expect(screen.getByText('部分工作台数据加载失败')).toBeInTheDocument();
  });

  it('shows print actions in record detail and triggers print endpoint', async () => {
    mockGetWorkbenchRecordQuery.mockReturnValue({
      data: {
        data: {
          id: 'record-1',
          moduleCode: 'shipping_chart_update',
          title: '海图批次 2026-04',
          summary: '摘要',
          status: 'assigned',
          vesselId: 'ship-1',
          occurredAt: '2026-04-22T10:00:00.000+08:00',
          approvalChannel: 'internal',
          externalProcessInstanceId: null,
          externalStatus: null,
          steps: [],
          attachments: [],
          actionLogs: [],
          payload: {},
        },
      },
      isFetching: false,
    });

    render(<WorkbenchHomePage routeAware initialRecordId="record-1" />);
    fireEvent.click(screen.getByRole('button', { name: '打印 A4' }));
    fireEvent.click(screen.getByRole('button', { name: '打印 A3' }));

    await waitFor(() => {
      expect(mockTriggerPrintSnapshot).toHaveBeenCalledWith({
        recordId: 'record-1',
        paperSize: 'A4',
      });
      expect(mockTriggerPrintSnapshot).toHaveBeenCalledWith({
        recordId: 'record-1',
        paperSize: 'A3',
      });
    });
  });

  it('filters modules in approval board and filters approval records without templateType when no module selected', async () => {
    mockGetWorkbenchRecordsQuery.mockReturnValue({
      data: {
        data: [
          {
            id: 'record-1',
            moduleCode: 'shipping_chart_update',
            title: '海图批次 2026-04',
            status: 'assigned',
            vesselId: 'ship-1',
            occurredAt: '2026-04-22T10:00:00.000+08:00',
            approvalChannel: 'internal',
          },
          {
            id: 'record-approval-1',
            moduleCode: 'shipping_fuel_bunkering_approval',
            title: '燃油加注 2026-04',
            status: 'assigned',
            vesselId: 'ship-1',
            occurredAt: '2026-04-23T10:00:00.000+08:00',
            approvalChannel: 'wecom_native',
          },
        ],
        pagination: {
          page: 1,
          pageSize: 20,
          total: 2,
        },
      },
      isLoading: false,
    });

    render(<WorkbenchHomePage routeAware moduleFilter="requiresApproval" />);

    expect(screen.queryByText('海图更新')).toBeNull();
    expect(screen.getByText('签到台')).toBeInTheDocument();
    expect(screen.getAllByText('燃油加注审批').length).toBeGreaterThan(0);
    expect(screen.getByText('审批相关记录')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: '燃油加注 2026-04' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '海图批次 2026-04' }),
    ).toBeNull();

    await waitFor(() => {
      expect(mockGetWorkbenchRecordsQuery).toHaveBeenCalledWith(
        {
          requiresApproval: true,
          page: 1,
          pageSize: 20,
        },
        undefined,
      );
    });
    expect(
      mockGetWorkbenchRecordsQuery.mock.calls.map(([params]) => params),
    ).not.toContainEqual(
      expect.objectContaining({ templateType: 'wecom_approval' }),
    );
  });

  it('shows launch approval action for requiresApproval non-wecom detail and calls mutation', async () => {
    mockLaunchWorkbenchApproval.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({
        data: {
          processInstanceId: 'ww-approval-1',
          thirdNo: 'ww-approval-1',
          wecomTemplateId: 'tpl-1',
          wecomLaunchConfig: {
            oaType: '10001',
            templateId: 'tpl-1',
            thirdNo: 'ww-approval-1',
            extData: { fieldList: [] },
          },
        },
      }),
    });
    mockGetWorkbenchRecordQuery.mockReturnValue({
      data: {
        data: {
          id: 'record-approval-1',
          moduleCode: 'shipping_fuel_bunkering_approval',
          title: '燃油加注 2026-04',
          summary: '燃油加注申请',
          status: 'assigned',
          vesselId: 'ship-1',
          occurredAt: '2026-04-23T10:00:00.000+08:00',
          approvalChannel: 'wecom_native',
          externalProcessInstanceId: null,
          externalStatus: null,
          steps: [],
          attachments: [],
          actionLogs: [],
          payload: { amount: 120 },
        },
      },
      isFetching: false,
    });

    render(
      <WorkbenchHomePage routeAware initialRecordId="record-approval-1" />,
    );
    fireEvent.click(screen.getByRole('button', { name: '发起企业微信审批' }));

    await waitFor(() => {
      expect(mockLaunchWorkbenchApproval).toHaveBeenCalledWith({
        moduleCode: 'shipping_fuel_bunkering_approval',
        businessRecordId: 'record-approval-1',
        templateCode: 'shipping_fuel_bunkering_approval_v1',
        title: '燃油加注 2026-04',
        applicantUserId: 'current_user',
        summary: '燃油加注申请',
        payload: { amount: 120 },
      });
      expect(mockWxInvoke).toHaveBeenCalledWith(
        'thirdPartyOpenPage',
        expect.objectContaining({
          templateId: 'tpl-1',
          thirdNo: 'ww-approval-1',
        }),
        expect.any(Function),
      );
    });
  });

  it.each(['fail', 'cancel'])('keeps original approval reconciliation available after SDK %s', async (outcome) => {
    mockGetWorkbenchRecordQuery.mockReturnValue({ data: { data: {
      id: 'record-approval-1', moduleCode: 'shipping_fuel_bunkering_approval', title: '燃油审批', summary: '燃油审批', status: 'approval_pending',
      approvalChannel: 'wecom_native', externalProcessInstanceId: 'original-third-no', externalStatus: 'pending',
      canLaunchApproval: true, steps: [], attachments: [], actionLogs: [], payload: {},
    } }, isFetching: false });
    mockLaunchWorkbenchApproval.mockReturnValue({ unwrap: () => Promise.resolve({ data: { thirdNo: 'original-third-no', wecomLaunchConfig: { oaType: '10002', thirdNo: 'original-third-no', templateId: 'original-template', extData: { fieldList: [] } } } }) });
    mockWxInvoke.mockImplementation((_api, _config, callback) => callback({ err_msg: `thirdPartyOpenPage:${outcome}` }));
    render(<WorkbenchHomePage routeAware initialRecordId="record-approval-1" />);
    fireEvent.click(screen.getByRole('button', { name: '核对企业微信审批' }));
    await waitFor(() => expect(mockWxInvoke).toHaveBeenCalledWith('thirdPartyOpenPage', expect.objectContaining({ oaType: '10002', thirdNo: 'original-third-no' }), expect.any(Function)));
    expect(screen.getByRole('button', { name: '核对企业微信审批' })).toBeEnabled();
    expect(screen.getByText(/状态未核实时请联系管理员处理/)).toBeInTheDocument();
    expect(await screen.findByText(/审批页打开未确认，原审批编号已保留/)).toBeInTheDocument();
  });

  it('renders attendance statistics view and skips module grid in statistics-only mode', () => {
    render(<WorkbenchHomePage routeAware statisticsOnly />);

    const currentMonth = new Date().toISOString().slice(0, 7);

    expect(screen.queryByTestId('workbench-module-grid')).toBeNull();
    expect(screen.getByText('月度考勤统计')).toBeInTheDocument();
    expect(screen.getByTestId('workbench-attendance-stat-grid')).toHaveClass(
      'workbench-attendance-stat-grid',
    );
    expect(
      screen.getAllByTestId('workbench-attendance-stat-card'),
    ).toHaveLength(8);
    expect(mockGetWorkbenchAttendanceStatisticsQuery).toHaveBeenCalledWith(
      { month: currentMonth },
      { skip: false },
    );
  });
  it('从首页下发入口直接打开自查表单，不显示无关模块', async () => {
    mockSearchParams = new URLSearchParams('create=1');
    mockGetWorkbenchDashboardQuery.mockReturnValue({ data: { data: { modules: [{ moduleCode: 'shipping_self_inspection', moduleName: '船舶自查', templateType: 'inspection_rectification', canCreate: true }], alerts: [] } } });
    render(<WorkbenchHomePage initialModuleCode="shipping_self_inspection" routeAware />);
    expect(await screen.findByRole('button', { name: '确认下发' })).toBeInTheDocument();
    expect(screen.getByLabelText('检查任务名称')).toBeInTheDocument();
    expect(screen.queryByText('任务看板')).not.toBeInTheDocument();
    expect(screen.queryByText('考勤统计')).not.toBeInTheDocument();
    expect(mockSetSearchParams).toHaveBeenCalledWith(expect.any(URLSearchParams), { replace: true });
    expect(mockSetSearchParams.mock.calls[0][0].has('create')).toBe(false);
    expect(screen.getByRole('heading', { name: '自查任务' })).toBeInTheDocument();
  });

});
