import { useState } from 'react';
import {
  Alert,
  Button,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Spin,
  Table,
  Tag,
  message,
} from 'antd';
import { DownloadOutlined, SettingOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useAppSelector } from '../../app/hooks';
import { env } from '../../app/env';
import { getStoredToken } from '../auth/oauth';
import {
  useGetManagedAttendanceQuery,
  useReviewPersonalAttendanceMutation,
  useUpdateAttendanceRulesMutation,
  type AttendanceRecord,
  type AttendanceRules,
} from './personalAttendanceApi';
import { attendanceError } from './location';
import {
  beijingDate,
  dutyLabels,
  formatAttendanceTime,
  statusLabels,
} from './presentation';
import './personalAttendance.css';

export function PersonalAttendanceAdminPage() {
  const user = useAppSelector((state) => state.auth.currentUser);
  const scopeKey = `${user?.userId}:${user?.roles.join(',')}:${user?.departmentIds?.join(',')}`;
  const [month, setMonth] = useState(() => beijingDate(new Date()).slice(0, 7));
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<string>();
  const [configuring, setConfiguring] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [form] = Form.useForm<AttendanceRules>();
  const {
    currentData: data,
    isLoading,
    error,
    refetch,
  } = useGetManagedAttendanceQuery(
    { month, scopeKey },
    { refetchOnMountOrArgChange: true },
  );
  const [review, { isLoading: reviewing }] =
    useReviewPersonalAttendanceMutation();
  const [updateRules, { isLoading: saving }] =
    useUpdateAttendanceRulesMutation();
  const records = data?.records ?? [];
  const filtered = records.filter(
    (record) =>
      (!status || record.status === status) &&
      (!keyword.trim() ||
        `${record.name} ${record.departments.join(' ')}`.includes(
          keyword.trim(),
        )),
  );
  const decide = async (id: string, decision: 'confirmed' | 'rejected') => {
    try {
      await review({ id, decision }).unwrap();
      message.success('核实结果已保存');
    } catch (err) {
      message.error(attendanceError(err));
    }
  };
  const save = async () => {
    const values = await form.validateFields();
    try {
      await updateRules(values).unwrap();
      setConfiguring(false);
      message.success('签到规则已保存');
    } catch (err) {
      message.error(attendanceError(err));
    }
  };
  const download = async () => {
    setExporting(true);
    try {
      const token = getStoredToken();
      const response = await fetch(
        `${env.apiBaseUrl.replace(/\/$/, '')}/personal-attendance/export?month=${encodeURIComponent(month)}`,
        { headers: token ? { Authorization: `Bearer ${token}` } : {} },
      );
      if (!response.ok) throw new Error('导出失败，请刷新页面后重试。');
      const url = URL.createObjectURL(await response.blob());
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `个人签到-${month}.xlsx`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      message.error(attendanceError(err));
    } finally {
      setExporting(false);
    }
  };
  return (
    <main className="personal-attendance">
      <header className="pa-heading">
        <div>
          <div className="pa-eyebrow">个人签到 · 授权范围管理</div>
          <h1>签到管理</h1>
          <p className="pa-subtitle">查看签到明细，核实范围外作业</p>
        </div>
        {!error && data?.canConfigure && (
          <Button
            icon={<SettingOutlined />}
            onClick={() => {
              form.setFieldsValue(data.rules);
              setConfiguring(true);
            }}
          >
            规则设置
          </Button>
        )}
      </header>
      {error && (
        <Alert
          type="error"
          showIcon
          message="签到数据加载失败"
          action={<Button onClick={() => void refetch()}>重试</Button>}
        />
      )}
      {isLoading && <Spin />}
      {data && !error && (
        <>
          <div className="pa-row">
            <span className="pa-muted">
              当前授权范围：
              {data.scope === 'company'
                ? '全公司'
                : data.scope === 'department'
                  ? '本部门'
                  : '本人'}{' '}
              · 统计按签到记录计算
            </span>
            <DatePicker
              picker="month"
              allowClear={false}
              value={dayjs(`${month}-01`)}
              onChange={(value) => value && setMonth(value.format('YYYY-MM'))}
            />
          </div>
          <section className="pa-stats">
            {[
              { label: '签到记录', value: records.length },
              {
                label: '有效出勤人数',
                value: new Set(
                  records
                    .filter((record) => record.status === 'confirmed')
                    .map((record) => record.userId),
                ).size,
              },
              {
                label: '待核实',
                value: records.filter((record) => record.status === 'pending')
                  .length,
              },
              {
                label: '已确认',
                value: records.filter((record) => record.status === 'confirmed')
                  .length,
              },
            ].map((stat) => (
              <div className="pa-stat" key={stat.label}>
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </div>
            ))}
          </section>
          <section className="pa-card">
            <div className="pa-toolbar">
              <Input.Search
                aria-label="搜索姓名或部门"
                placeholder="搜索姓名或部门"
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                style={{ width: 220 }}
                allowClear
              />
              <Select
                aria-label="核实状态"
                placeholder="全部状态"
                allowClear
                value={status}
                onChange={setStatus}
                style={{ width: 140 }}
                options={Object.entries(statusLabels).map(([value, label]) => ({
                  value,
                  label,
                }))}
              />
              {data.canExport && (
                <Button
                  icon={<DownloadOutlined />}
                  loading={exporting}
                  onClick={() => void download()}
                >
                  导出本月记录
                </Button>
              )}
            </div>
            <div className="pa-table">
              <Table<AttendanceRecord>
                rowKey="id"
                dataSource={filtered}
                pagination={{
                  pageSize: 20,
                  showTotal: (total) => `共 ${total} 条`,
                }}
                scroll={{ x: 900 }}
                columns={[
                  {
                    title: '员工',
                    dataIndex: 'name',
                    render: (_, record) => (
                      <>
                        <strong>{record.name}</strong>
                        <div className="pa-muted">
                          {record.departments.join(' / ')}
                        </div>
                      </>
                    ),
                  },
                  {
                    title: '签到时间',
                    dataIndex: 'occurredAt',
                    render: (_, record) => (
                      <>
                        {record.date}
                        <div className="pa-muted">
                          {record.period === 'am' ? '上午' : '下午'}{' '}
                          {formatAttendanceTime(record.occurredAt)}
                        </div>
                      </>
                    ),
                  },
                  {
                    title: '签到类型',
                    dataIndex: 'dutyType',
                    render: (value: AttendanceRecord['dutyType']) =>
                      dutyLabels[value],
                  },
                  {
                    title: '范围与原因',
                    dataIndex: 'reason',
                    width: 240,
                    render: (_, record) => (
                      <>
                        <span>
                          距中心 {Math.round(record.distanceMeters)} 米
                        </span>
                        <div className="pa-muted">{record.reason || '—'}</div>
                      </>
                    ),
                  },
                  {
                    title: '状态',
                    dataIndex: 'status',
                    render: (value: AttendanceRecord['status']) => (
                      <Tag
                        color={
                          value === 'pending'
                            ? 'gold'
                            : value === 'confirmed'
                              ? 'green'
                              : 'red'
                        }
                      >
                        {statusLabels[value]}
                      </Tag>
                    ),
                  },
                  {
                    title: '核实',
                    key: 'actions',
                    render: (_, record) =>
                      record.status === 'pending' &&
                      record.userId !== user?.userId ? (
                        <div className="pa-row">
                          <Popconfirm
                            title="确认这条范围外签到属实？"
                            onConfirm={() => decide(record.id, 'confirmed')}
                          >
                            <Button
                              size="small"
                              type="link"
                              disabled={reviewing}
                            >
                              确认
                            </Button>
                          </Popconfirm>
                          <Popconfirm
                            title="确认不通过这条签到？"
                            onConfirm={() => decide(record.id, 'rejected')}
                          >
                            <Button
                              size="small"
                              type="link"
                              danger
                              disabled={reviewing}
                            >
                              不通过
                            </Button>
                          </Popconfirm>
                        </div>
                      ) : (
                        '—'
                      ),
                  },
                ]}
              />
            </div>
          </section>
        </>
      )}
      <Modal
        title="签到规则设置"
        open={configuring}
        onCancel={() => setConfiguring(false)}
        onOk={() => void save()}
        confirmLoading={saving}
        destroyOnClose
      >
        <p className="pa-muted">
          中心坐标使用 WGS84。新规则应用于之后提交的签到。
        </p>
        <Form form={form} layout="vertical">
          <div className="pa-field-grid">
            <Form.Item
              name="latitude"
              label="中心纬度"
              rules={[{ required: true, message: '请填写纬度' }]}
            >
              <InputNumber
                min={-90}
                max={90}
                precision={6}
                style={{ width: '100%' }}
              />
            </Form.Item>
            <Form.Item
              name="longitude"
              label="中心经度"
              rules={[{ required: true, message: '请填写经度' }]}
            >
              <InputNumber
                min={-180}
                max={180}
                precision={6}
                style={{ width: '100%' }}
              />
            </Form.Item>
            <Form.Item
              name="radiusMeters"
              label="签到半径（米）"
              rules={[{ required: true, message: '请填写签到半径' }]}
            >
              <InputNumber
                min={1}
                max={100000}
                precision={0}
                style={{ width: '100%' }}
              />
            </Form.Item>
            <Form.Item
              name="maxAccuracyMeters"
              label="允许定位误差（米）"
              rules={[{ required: true, message: '请填写定位误差' }]}
            >
              <InputNumber
                min={1}
                max={200}
                precision={0}
                style={{ width: '100%' }}
              />
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </main>
  );
}
export default PersonalAttendanceAdminPage;
