import {
  attendancePeriod,
  DEFAULT_ATTENDANCE_RULES,
  distanceMeters,
  shanghaiTime,
} from './attendance-policy';

describe('personal attendance policy', () => {
  it('uses Shanghai date across UTC month boundary', () => {
    expect(shanghaiTime(new Date('2026-12-31T16:01:00Z'))).toEqual({
      date: '2027-01-01',
      month: '2027-01',
      time: '00:01',
    });
  });
  it('accepts configured window boundaries but rejects the gap', () => {
    expect(
      attendancePeriod(
        new Date('2026-12-13T00:00:00Z'),
        DEFAULT_ATTENDANCE_RULES,
      ),
    ).toBe('morning');
    expect(
      attendancePeriod(
        new Date('2026-12-13T03:59:00Z'),
        DEFAULT_ATTENDANCE_RULES,
      ),
    ).toBe('morning');
    expect(
      attendancePeriod(
        new Date('2026-12-12T21:59:00Z'),
        DEFAULT_ATTENDANCE_RULES,
      ),
    ).toBeNull();
  });
  it('distinguishes the 15 km boundary from a remote location', () => {
    expect(
      distanceMeters(
        DEFAULT_ATTENDANCE_RULES.centerLatitude,
        DEFAULT_ATTENDANCE_RULES.centerLongitude,
        DEFAULT_ATTENDANCE_RULES,
      ),
    ).toBe(0);
    expect(
      distanceMeters(
        DEFAULT_ATTENDANCE_RULES.centerLatitude + 0.1,
        DEFAULT_ATTENDANCE_RULES.centerLongitude,
        DEFAULT_ATTENDANCE_RULES,
      ),
    ).toBeLessThan(15000);
    expect(
      distanceMeters(
        DEFAULT_ATTENDANCE_RULES.centerLatitude + 0.2,
        DEFAULT_ATTENDANCE_RULES.centerLongitude,
        DEFAULT_ATTENDANCE_RULES,
      ),
    ).toBeGreaterThan(15000);
  });
});
