import { usageCopy } from '@/product/config/usageCopy';

import { createMeasureScreenTime } from './measure';
import { createTestUsage, day } from './testing';

const NOW = new Date(2026, 10, 27, 10, 0, 0);

function setup(granted: boolean, hoursPerDay: number[]) {
  const t = createTestUsage({ granted });
  // the 7 full days before today: 2026-11-20 … 2026-11-26
  hoursPerDay.forEach((h, i) => {
    const date = `2026-11-${20 + i}`;
    t.phone.state.days[date] = day(date, h);
  });
  const measure = createMeasureScreenTime({
    access: t.access,
    client: t.phone.client,
    now: () => NOW,
  });
  return { ...t, measure };
}

describe('createMeasureScreenTime', () => {
  it('averages the last 7 full days when access is already granted', async () => {
    const { measure, phone } = setup(true, [5, 6, 7, 6, 5, 6, 7]);
    expect(await measure()).toEqual({ value: 6, note: usageCopy.measure.done });
    expect(phone.readDays).toHaveBeenCalledWith(
      [
        '2026-11-20',
        '2026-11-21',
        '2026-11-22',
        '2026-11-23',
        '2026-11-24',
        '2026-11-25',
        '2026-11-26',
      ],
      [],
    );
  });

  it('shows the explainer first, then measures once the user has granted access', async () => {
    const { measure, access, phone } = setup(false, [4, 4, 4, 4, 4, 4, 4]);
    const result = measure();
    expect(access.store.get().explainer?.source).toBe('onboarding');

    access.openSettings();
    phone.state.granted = true;
    access.refresh();
    expect(await result).toEqual({ value: 4, note: usageCopy.measure.done });
  });

  it('keeps the estimate and says why when the user declines', async () => {
    const { measure, access } = setup(false, [4, 4]);
    const result = measure();
    access.decline();
    expect(await result).toEqual({ value: null, note: usageCopy.measure.denied });
  });

  it('keeps the estimate when the phone has too little history', async () => {
    const { measure } = setup(true, [6]);
    expect(await measure()).toEqual({ value: null, note: usageCopy.measure.notEnoughData });
  });

  it('never throws if reading fails', async () => {
    const { measure, phone } = setup(true, [6, 6, 6]);
    phone.readDays.mockRejectedValueOnce(new Error('boom'));
    expect(await measure()).toEqual({ value: null, note: usageCopy.measure.failed });
  });
});
