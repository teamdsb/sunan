import type {
  AttendanceRecord,
  AttendanceRules,
  DutyType,
} from './personalAttendanceApi';
import type { AttendanceLocation } from './location';
export const dutyLabels: Record<DutyType, string> = {
  normal: '范围内签到',
  business_trip: '出差',
  dispatch: '外派',
  field: '外勤',
};
export const statusLabels: Record<AttendanceRecord['status'], string> = {
  confirmed: '已确认',
  pending: '待核实',
  rejected: '未通过',
};
export function beijingDate(time: Date): string {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(time);
}
export function currentPeriod(time: Date): 'am' | 'pm' | null {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Shanghai',
      hour: '2-digit',
      hourCycle: 'h23',
    }).format(time),
  );
  return hour < 6 ? null : hour < 12 ? 'am' : 'pm';
}
export function distanceMeters(
  location: AttendanceLocation,
  rules: AttendanceRules,
): number {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((location.latitude - rules.latitude) * rad) / 2) ** 2 +
    Math.cos(location.latitude * rad) *
      Math.cos(rules.latitude * rad) *
      Math.sin(((location.longitude - rules.longitude) * rad) / 2) ** 2;
  return 6371008.8 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
export function formatAttendanceTime(value: string): string {
  return new Date(value).toLocaleTimeString('zh-CN', {
    timeZone: 'Asia/Shanghai',
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
  });
}
