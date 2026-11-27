import { act, renderHook } from '@testing-library/react-native';

import { useCountUp } from './useCountUp';

describe('useCountUp', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('counts from 0 up to the target', async () => {
    const { result } = await renderHook(() => useCountUp(10, 1000));
    expect(result.current).toBe(0);
    await act(async () => {
      jest.advanceTimersByTime(1100);
    });
    expect(result.current).toBeCloseTo(10);
  });

  it('returns the target immediately when disabled', async () => {
    const { result } = await renderHook(() => useCountUp(7.5, 1000, false));
    expect(result.current).toBe(7.5);
  });
});
