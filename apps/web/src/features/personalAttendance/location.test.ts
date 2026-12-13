import { afterEach, describe, expect, it, vi } from 'vitest';
import { locateAttendance } from './location';
afterEach(() => vi.unstubAllGlobals());
describe('check-in location', () => {
  it('requests a fresh high accuracy position and preserves accuracy', async () => {
    const getCurrentPosition = vi.fn((success) =>
      success({ coords: { latitude: 21.9, longitude: 108.6, accuracy: 35 } }),
    );
    vi.stubGlobal('navigator', { geolocation: { getCurrentPosition } });
    await expect(locateAttendance()).resolves.toEqual({
      latitude: 21.9,
      longitude: 108.6,
      accuracy: 35,
    });
    expect(getCurrentPosition).toHaveBeenCalledWith(
      expect.any(Function),
      expect.any(Function),
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      },
    );
  });
  it('makes denied location permissions actionable without fabricating coordinates', async () => {
    vi.stubGlobal('navigator', {
      geolocation: {
        getCurrentPosition: (
          _success: unknown,
          failure: (error: { code: number }) => void,
        ) => failure({ code: 1 }),
      },
    });
    await expect(locateAttendance()).rejects.toThrow('定位权限未开启');
  });
});
