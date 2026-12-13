export interface AttendanceRules {
  centerLatitude: number;
  centerLongitude: number;
  radiusMeters: number;
  maxAccuracyMeters: number;
  morningStart: string;
  morningEnd: string;
  afternoonStart: string;
  afternoonEnd: string;
}

export const DEFAULT_ATTENDANCE_RULES: AttendanceRules = {
  centerLatitude: 21.98247,
  centerLongitude: 108.65061,
  radiusMeters: 15000,
  maxAccuracyMeters: 200,
  morningStart: '06:00',
  morningEnd: '11:59',
  afternoonStart: '12:00',
  afternoonEnd: '23:59',
};

export function shanghaiTime(now: Date): {
  date: string;
  month: string;
  time: string;
} {
  const local = new Date(now.getTime() + 8 * 3600_000).toISOString();
  return {
    date: local.slice(0, 10),
    month: local.slice(0, 7),
    time: local.slice(11, 16),
  };
}

export function attendancePeriod(
  now: Date,
  rules: AttendanceRules,
): 'morning' | 'afternoon' | null {
  const { time } = shanghaiTime(now);
  if (time >= rules.morningStart && time <= rules.morningEnd) return 'morning';
  if (time >= rules.afternoonStart && time <= rules.afternoonEnd)
    return 'afternoon';
  return null;
}

export function distanceMeters(
  latitude: number,
  longitude: number,
  rules: AttendanceRules,
): number {
  const rad = Math.PI / 180;
  const deltaLat = (latitude - rules.centerLatitude) * rad;
  const deltaLng = (longitude - rules.centerLongitude) * rad;
  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(latitude * rad) *
      Math.cos(rules.centerLatitude * rad) *
      Math.sin(deltaLng / 2) ** 2;
  return 6371008.8 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
