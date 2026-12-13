import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Button,
  DatePicker,
  Input,
  Radio,
  Spin,
  Tabs,
  Tag,
  message,
} from 'antd';
import {
  EnvironmentOutlined,
  ReloadOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useAppSelector } from '../../app/hooks';
import {
  useCheckInMutation,
  useGetPersonalAttendanceQuery,
  type DutyType,
} from './personalAttendanceApi';
import {
  locateAttendance,
  attendanceError,
  type AttendanceLocation,
} from './location';
import {
  beijingDate,
  currentPeriod,
  distanceMeters,
  dutyLabels,
} from './presentation';
import { AttendanceRecords } from './AttendanceRecords';
import './personalAttendance.css';

export function PersonalAttendancePage() {
  const user = useAppSelector((state) => state.auth.currentUser);
  const scopeKey = `${user?.userId}:${user?.roles.join(',')}:${user?.departmentIds?.join(',')}`;
  const [clock, setClock] = useState(Date.now());
  const [selectedMonth, setMonth] = useState<string>();
  const [serverOffset, setServerOffset] = useState(0);
  const currentMonth = beijingDate(new Date(clock + serverOffset)).slice(0, 7);
  const month = selectedMonth ?? currentMonth;
  const {
    currentData: data,
    isLoading,
    error,
    refetch,
    fulfilledTimeStamp,
  } = useGetPersonalAttendanceQuery(
    {
      month: currentMonth,
      scopeKey,
    },
    { refetchOnMountOrArgChange: true },
  );
  const history = useGetPersonalAttendanceQuery(
    { month, scopeKey },
    { refetchOnMountOrArgChange: true },
  );
  const autoLocated = useRef('');
  const [checkIn, { isLoading: submitting }] = useCheckInMutation();
  const [position, setPosition] = useState<AttendanceLocation>();
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [dutyType, setDutyType] = useState<DutyType>('field');
  const [reason, setReason] = useState('');
  const [locatedAt, setLocatedAt] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (data && fulfilledTimeStamp) {
      setServerOffset(Date.parse(data.serverTime) - fulfilledTimeStamp);
      setClock(Date.now());
    }
  }, [data, fulfilledTimeStamp]);
  const now = new Date(clock + serverOffset);
  const today = beijingDate(now);
  const period = currentPeriod(now);
  const todayRecords =
    data?.records.filter((record) => record.date === today) ?? [];
  const alreadySigned = todayRecords.some((record) => record.period === period);
  const distance =
    position && data ? distanceMeters(position, data.rules) : null;
  const outside =
    distance !== null && !!data && distance > data.rules.radiusMeters;
  const inaccurate =
    !!position && !!data && position.accuracy > data.rules.maxAccuracyMeters;
  const stale = !!position && clock - locatedAt > 60000;
  const locate = async () => {
    setLocating(true);
    setLocationError('');
    setPosition(undefined);
    try {
      setPosition(await locateAttendance());
      setLocatedAt(Date.now());
    } catch (err) {
      setLocationError(attendanceError(err));
    } finally {
      setLocating(false);
    }
  };
  useEffect(() => {
    if (!user || !data || !period || alreadySigned || error) return;
    const slot = [user.userId, today, period].join('/');
    if (autoLocated.current === slot) return;
    autoLocated.current = slot;
    void locate();
  }, [user, data, today, period, alreadySigned, error]);
  const personalMonthRecords =
    history.currentData?.records.filter(
      (record) => record.userId === user?.userId,
    ) ?? [];
  const monthStats = [
    {
      label: '正常有效',
      value: personalMonthRecords.filter(
        (record) =>
          record.dutyType === 'normal' && record.status === 'confirmed',
      ).length,
    },
    {
      label: '外勤有效',
      value: personalMonthRecords.filter(
        (record) =>
          record.dutyType !== 'normal' && record.status === 'confirmed',
      ).length,
    },
    {
      label: '待核实',
      value: personalMonthRecords.filter(
        (record) => record.status === 'pending',
      ).length,
    },
  ];
  const submit = async () => {
    if (!position || !period || inaccurate || stale || alreadySigned || !data)
      return;
    if (outside && !reason.trim()) {
      message.warning('请填写出差、外派或外勤原因。');
      return;
    }
    try {
      const result = await checkIn({
        ...position,
        dutyType: outside ? dutyType : 'normal',
        ...(outside ? { reason: reason.trim() } : {}),
      }).unwrap();
      message.success(
        result.status === 'pending' ? '签到已提交，等待核实' : '签到成功',
      );
      setPosition(undefined);
      setReason('');
    } catch (err) {
      message.error(attendanceError(err));
    }
  };
  return (
    <main className="personal-attendance">
      <header className="pa-heading">
        <div>
          <div className="pa-eyebrow">
            {user?.name} · {user?.department.join('、') || '公司成员'}
          </div>
          <h1>个人签到</h1>
          <p className="pa-subtitle">
            上午 06:00–11:59、下午 12:00–23:59 各签到一次
          </p>
        </div>
        <Button
          icon={<ReloadOutlined />}
          onClick={() => void refetch()}
          aria-label="刷新签到记录"
        />
      </header>
      <section className="pa-clock-panel">
        <div className="pa-date">{today} · 北京时间</div>
        <div className="pa-clock">
          {now.toLocaleTimeString('zh-CN', {
            timeZone: 'Asia/Shanghai',
            hour12: false,
          })}
        </div>
        <div className="pa-location">
          <EnvironmentOutlined />
          <div>
            {!period
              ? '06:00 开放上午签到'
              : alreadySigned
                ? '本时段已提交，请查看今日记录'
                : position
                  ? `当前位置 ${position.latitude.toFixed(5)}, ${position.longitude.toFixed(5)}`
                  : locating
                    ? '正在获取当前位置…'
                    : '尚未获取位置，请重新定位'}
            <div className="pa-date">
              {position && distance !== null && !alreadySigned && period
                ? `定位精度约 ${Math.round(position.accuracy)} 米 · 距中心 ${Math.round(distance ?? 0)} 米`
                : '位置仅用于签到范围核验'}
            </div>
          </div>
        </div>
      </section>
      {isLoading && <Spin style={{ display: 'block', margin: 24 }} />}
      {error && (
        <Alert
          type="error"
          showIcon
          message="签到信息加载失败"
          action={<Button onClick={() => void refetch()}>重试</Button>}
        />
      )}
      {data && !error && (
        <>
          <div className="pa-grid">
            <section className="pa-card">
              <div className="pa-row">
                <h2>本时段签到</h2>
                <Tag color={alreadySigned ? 'green' : 'blue'}>
                  {alreadySigned
                    ? '已签到'
                    : period
                      ? '等待签到'
                      : '未到签到时间'}
                </Tag>
              </div>
              <div className="pa-muted">
                签到范围：距中心{' '}
                {(data.rules.radiusMeters / 1000).toLocaleString()} 公里内
              </div>
              {(['am', 'pm'] as const).map((slot) => (
                <div className="pa-period" key={slot}>
                  <div>
                    <strong>{slot === 'am' ? '上午' : '下午'}</strong>
                    <div className="pa-muted">
                      {slot === 'am' ? '06:00–11:59' : '12:00–23:59'}
                    </div>
                  </div>
                  <span className="pa-muted">
                    {todayRecords.some((record) => record.period === slot)
                      ? '已记录'
                      : slot === period
                        ? '当前时段'
                        : '未签到'}
                  </span>
                </div>
              ))}
              {!alreadySigned && period && (
                <>
                  <Button
                    block
                    loading={locating}
                    icon={<EnvironmentOutlined />}
                    onClick={() => void locate()}
                  >
                    重新获取当前位置
                  </Button>
                  {locationError && (
                    <Alert type="error" showIcon message={locationError} />
                  )}
                  {inaccurate && (
                    <Alert
                      type="warning"
                      showIcon
                      message={`定位精度不足，需在 ${data.rules.maxAccuracyMeters} 米以内，请重新定位。`}
                    />
                  )}
                  {stale && (
                    <Alert
                      type="warning"
                      showIcon
                      message="定位已超过一分钟，请重新获取位置。"
                    />
                  )}
                  {outside && (
                    <>
                      <Alert
                        type="info"
                        showIcon
                        message="当前位置在签到范围外，请选择事由并填写原因，由管理人员核实。"
                      />
                      <Radio.Group
                        style={{ margin: '16px 0' }}
                        value={dutyType}
                        onChange={(event) => setDutyType(event.target.value)}
                        options={(
                          ['business_trip', 'dispatch', 'field'] as const
                        ).map((value) => ({ value, label: dutyLabels[value] }))}
                      />
                      <Input.TextArea
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                        maxLength={500}
                        showCount
                        rows={3}
                        aria-label="范围外签到原因"
                        placeholder="请填写事由、工作地点等信息"
                      />
                    </>
                  )}
                  <Button
                    className="pa-action"
                    type="primary"
                    icon={<CheckCircleOutlined />}
                    loading={submitting}
                    disabled={
                      !position ||
                      inaccurate ||
                      stale ||
                      (outside && !reason.trim())
                    }
                    onClick={() => void submit()}
                  >
                    {outside ? '提交范围外签到' : '一键签到'}
                  </Button>
                </>
              )}
            </section>
            <section className="pa-card">
              <Tabs
                items={[
                  {
                    key: 'today',
                    label: '今日记录',
                    children: <AttendanceRecords records={todayRecords} />,
                  },
                  {
                    key: 'month',
                    label: '月度记录',
                    children: (
                      <>
                        <DatePicker
                          picker="month"
                          allowClear={false}
                          value={dayjs(`${month}-01`)}
                          onChange={(value) =>
                            value && setMonth(value.format('YYYY-MM'))
                          }
                          style={{ marginBottom: 12 }}
                        />
                        <section className="pa-stats">
                          {monthStats.map((stat) => (
                            <div className="pa-stat" key={stat.label}>
                              <strong>{stat.value}</strong>
                              <span>{stat.label}（次）</span>
                            </div>
                          ))}
                        </section>
                        <AttendanceRecords records={personalMonthRecords} />
                        {history.isFetching && <Spin size="small" />}
                        {history.error && (
                          <Alert
                            type="error"
                            message="月度记录加载失败"
                            action={
                              <Button onClick={() => void history.refetch()}>
                                重试
                              </Button>
                            }
                          />
                        )}
                      </>
                    ),
                  },
                ]}
              />
            </section>
          </div>
        </>
      )}
    </main>
  );
}
export default PersonalAttendancePage;
