import { DataSource } from 'typeorm';
import { CurrentUser } from 'src/common/interfaces/current-user.interface';
import { PersonalAttendanceService } from './personal-attendance.service';
import { attendanceAccess } from '../auth/attendance-access';
jest.mock('../auth/attendance-access', () => ({ attendanceAccess: jest.fn() }));
const access = attendanceAccess as jest.Mock;
const user: CurrentUser = {
  userId: 'u',
  corpId: 'c',
  name: '员工',
  avatar: null,
  departments: [],
  position: null,
  roles: [],
  isAdmin: false,
};
describe('personal attendance access and validation', () => {
  const query = jest.fn();
  const service = new PersonalAttendanceService({
    query,
  } as unknown as DataSource);
  beforeEach(() => {
    query.mockReset();
    access.mockReturnValue({
      scope: 'self',
      departmentIds: [],
      canExport: false,
      canConfigure: false,
    });
  });
  it('rejects inactive employees before reading records', async () => {
    query.mockResolvedValueOnce([]);
    await expect(service.list(user)).rejects.toThrow('仅有效员工');
    expect(query).toHaveBeenCalledTimes(1);
  });
  it('denies employee management, configuration and review', async () => {
    query.mockResolvedValue([{ name: '员工' }]);
    await expect(service.list(user, undefined, true)).rejects.toThrow();
    await expect(
      service.configure(user, {
        latitude: 21,
        longitude: 108,
        radiusMeters: 15000,
        maxAccuracyMeters: 200,
      }),
    ).rejects.toThrow();
    await expect(
      service.review(user, '00000000-0000-0000-0000-000000000000', 'confirmed'),
    ).rejects.toThrow();
    expect(
      query.mock.calls.every(([sql]) =>
        sql.startsWith('SELECT name FROM wecom_users'),
      ),
    ).toBe(true);
  });
  it('rejects imprecise locations without inserting a record', async () => {
    query.mockResolvedValueOnce([{ name: '员工' }]).mockResolvedValueOnce([]);
    await expect(
      service.checkIn(user, {
        latitude: 21.98,
        longitude: 108.65,
        accuracy: 201,
        dutyType: 'normal',
      }),
    ).rejects.toThrow('定位精度不足');
    expect(query).toHaveBeenCalledTimes(2);
  });
  it('scopes department verification and prevents self review in the atomic update', async () => {
    access.mockReturnValue({ scope: 'department', departmentIds: [7] });
    query.mockResolvedValueOnce([{ name: '主管' }]).mockResolvedValueOnce([]);
    await expect(
      service.review(user, '00000000-0000-0000-0000-000000000000', 'confirmed'),
    ).rejects.toThrow('无可核实记录');
    const [sql, params] = query.mock.calls[1];
    expect(sql).toContain('user_id<>$4');
    expect(sql).toContain("status='pending'");
    expect(sql).toContain('jsonb_array_elements_text($6::jsonb)');
    expect(params[5]).toBe('[7]');
  });
});
