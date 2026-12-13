import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { PersonalAttendancePage } from './PersonalAttendancePage';

const mock = vi.hoisted(() => ({
  checkIn: vi.fn(),
  locate: vi.fn(),
  employee: {
    userId: 'worker',
    name: '员工',
    department: [],
    roles: ['all_authenticated'],
  },
  overview: {
    serverTime: '2026-12-14T00:00:00.000Z',
    rules: {
      latitude: 21.98247,
      longitude: 108.65061,
      radiusMeters: 15000,
      maxAccuracyMeters: 200,
    },
    records: [] as {
      period: string;
      date: string;
      status: string;
      userId: string;
      occurredAt: string;
    }[],
  },
  received: Date.now(),
}));
vi.mock('../../app/hooks', () => ({ useAppSelector: () => mock.employee }));
vi.mock('./personalAttendanceApi', () => ({
  useGetPersonalAttendanceQuery: () => ({
    currentData: mock.overview,
    fulfilledTimeStamp: mock.received,
  }),
  useCheckInMutation: () => [mock.checkIn, { isLoading: false }],
}));
vi.mock('./location', () => ({
  locateAttendance: mock.locate,
  attendanceError: String,
}));

beforeEach(() => {
  mock.overview.records = [];
  mock.received = Date.now();
  mock.locate.mockReset();
  mock.checkIn
    .mockReset()
    .mockReturnValue({ unwrap: async () => ({ status: 'pending' }) });
});

it('范围外需说明事由，提交不携带可代填的员工或时间', async () => {
  const position = { latitude: 22.5, longitude: 108.6, accuracy: 30 };
  mock.locate.mockResolvedValue(position);
  render(<PersonalAttendancePage />);
  const button = await screen.findByRole('button', { name: /提交范围外签到/ });
  expect(button).toBeDisabled();
  fireEvent.change(screen.getByLabelText('范围外签到原因'), {
    target: { value: ' 港口作业 ' },
  });
  fireEvent.click(button);
  await waitFor(() =>
    expect(mock.checkIn).toHaveBeenCalledWith({
      ...position,
      dutyType: 'field',
      reason: '港口作业',
    }),
  );
  expect(mock.locate).toHaveBeenCalledTimes(1);
});

it('签到位置过于模糊时不允许按范围内上报', async () => {
  mock.locate.mockResolvedValue({
    latitude: 21.98247,
    longitude: 108.65061,
    accuracy: 500,
  });
  render(<PersonalAttendancePage />);
  expect(await screen.findByText(/定位精度不足/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /一键签到/ })).toBeDisabled();
  expect(mock.checkIn).not.toHaveBeenCalled();
});
