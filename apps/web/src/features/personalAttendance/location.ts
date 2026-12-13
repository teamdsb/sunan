export interface AttendanceLocation {
  latitude: number;
  longitude: number;
  accuracy: number;
}

export function locateAttendance(): Promise<AttendanceLocation> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(
        new Error('当前环境不支持定位，请使用支持定位的浏览器打开并授权定位。'),
      );
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        resolve({
          latitude: coords.latitude,
          longitude: coords.longitude,
          accuracy: coords.accuracy,
        }),
      (error) =>
        reject(
          new Error(
            error.code === 1
              ? '定位权限未开启，请允许定位后重试。'
              : '暂时无法获取位置，请到信号良好的位置重试。',
          ),
        ),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  });
}

export function attendanceError(error: unknown): string {
  if (error instanceof Error) return error.message;
  const data = (error as { data?: { message?: unknown } } | null)?.data;
  if (typeof data?.message === 'string') return data.message;
  return '操作失败，请稍后重试。';
}
