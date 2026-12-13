import { describe, expect, it } from 'vitest';
import { beijingDate, currentPeriod, distanceMeters } from './presentation';
describe('personal attendance policy presentation', () => {
  it('uses Beijing date and boundaries independent of browser timezone', () => {
    expect(beijingDate(new Date('2026-12-12T16:01:00Z'))).toBe('2026-12-13');
    expect(currentPeriod(new Date('2026-12-12T21:59:59Z'))).toBeNull();
    expect(currentPeriod(new Date('2026-12-12T22:00:00Z'))).toBe('am');
    expect(currentPeriod(new Date('2026-12-13T03:59:59Z'))).toBe('am');
    expect(currentPeriod(new Date('2026-12-13T04:00:00Z'))).toBe('pm');
    expect(currentPeriod(new Date('2026-12-13T15:59:59Z'))).toBe('pm');
    expect(currentPeriod(new Date('2026-12-13T16:00:00Z'))).toBeNull();
  });
  it('measures WGS84 position distance in meters for range guidance', () => {
    const rules = {
      latitude: 21.95,
      longitude: 108.62,
      radiusMeters: 15000,
      maxAccuracyMeters: 200,
    };
    expect(
      distanceMeters(
        { latitude: 21.95, longitude: 108.62, accuracy: 10 },
        rules,
      ),
    ).toBe(0);
    expect(
      distanceMeters(
        { latitude: 22.05, longitude: 108.62, accuracy: 10 },
        rules,
      ),
    ).toBeCloseTo(11119.49, 0);
    expect(
      distanceMeters(
        { latitude: 22.15, longitude: 108.62, accuracy: 10 },
        rules,
      ),
    ).toBeGreaterThan(rules.radiusMeters);
  });
});
