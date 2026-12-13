import { Empty, Tag } from 'antd';
import type { AttendanceRecord } from './personalAttendanceApi';
import { dutyLabels, formatAttendanceTime, statusLabels } from './presentation';
export function AttendanceRecords({
  records,
}: {
  records: AttendanceRecord[];
}) {
  if (!records.length)
    return (
      <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无签到记录" />
    );
  return (
    <>
      {records.map((record) => (
        <article className="pa-record" key={record.id}>
          <div className="pa-row">
            <strong>
              {record.date} · {record.period === 'am' ? '上午' : '下午'}{' '}
              {formatAttendanceTime(record.occurredAt)}
            </strong>
            <Tag
              color={
                record.status === 'confirmed'
                  ? 'green'
                  : record.status === 'pending'
                    ? 'gold'
                    : 'red'
              }
            >
              {statusLabels[record.status]}
            </Tag>
          </div>
          <p>
            {dutyLabels[record.dutyType]} · 距中心{' '}
            {Math.round(record.distanceMeters)} 米
          </p>
          {record.reason && <p>{record.reason}</p>}
        </article>
      ))}
    </>
  );
}
