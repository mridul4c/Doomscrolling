import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { createTestApp } from '@/product/testing/appTestUtils';

import { CheckinScreen } from './CheckinScreen';

beforeEach(() => jest.useFakeTimers({ now: new Date(2026, 10, 28, 20, 0, 0) })); // day 2
afterEach(() => jest.useRealTimers());

const inc = async (times: number) => {
  for (let i = 0; i < times; i++) {
    await fireEvent(screen.getByTestId('slider'), 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    });
  }
};

async function renderCheckin(initialDate?: string, withPlan = true) {
  const app = createTestApp();
  if (withPlan) {
    jest.setSystemTime(new Date(2026, 10, 27, 9, 0, 0));
    app.data.ensurePlan({ age: '25_34', screen_time: 6, commitment: 'serious' });
    jest.setSystemTime(new Date(2026, 10, 28, 20, 0, 0));
  }
  const onClose = jest.fn();
  await render(app.wrap(<CheckinScreen initialDate={initialDate} onClose={onClose} />));
  await act(async () => {});
  return { ...app, onClose };
}

const value = () => screen.getByTestId('slider-value').props.children;

describe('CheckinScreen', () => {
  it('starts at the baseline and saves the chosen hours for today', async () => {
    const { data, onClose } = await renderCheckin();
    expect(value()).toBe('6');
    await inc(3); // +1.5 h
    expect(value()).toBe('7.5');

    await fireEvent.press(screen.getByTestId('checkin-save'));
    expect(onClose).toHaveBeenCalled();
    expect(data.store.get().usage).toEqual([
      { localDate: '2026-11-28', packageName: '', ms: 7.5 * 3_600_000, source: 'manual' },
    ]);
  });

  it('shows the saved number when editing, and replaces it', async () => {
    const { data } = await renderCheckin();
    await act(async () => data.saveCheckin('2026-11-28', 4));
    expect(value()).toBe('4');
    await inc(1);
    await fireEvent.press(screen.getByTestId('checkin-save'));
    expect(data.store.get().usage).toHaveLength(1);
    expect(data.store.get().usage[0].ms).toBe(4.5 * 3_600_000);
  });

  it('can log yesterday instead, keeping each day’s number separate', async () => {
    const { data } = await renderCheckin();
    await fireEvent.press(screen.getByTestId('checkin-day-yesterday'));
    expect(screen.getByText('Your best estimate for Fri.')).toBeTruthy();
    await inc(2);
    await fireEvent.press(screen.getByTestId('checkin-save'));
    expect(data.store.get().usage).toEqual([
      { localDate: '2026-11-27', packageName: '', ms: 7 * 3_600_000, source: 'manual' },
    ]);
  });

  it('opens on yesterday when asked to', async () => {
    await renderCheckin('2026-11-27');
    expect(screen.getByTestId('checkin-day-yesterday').props.accessibilityState.selected).toBe(
      true,
    );
  });

  it('ignores a bad date and falls back to today', async () => {
    await renderCheckin('not-a-date');
    expect(screen.getByTestId('checkin-day-today').props.accessibilityState.selected).toBe(true);
  });

  it('does not offer yesterday before the plan began', async () => {
    jest.setSystemTime(new Date(2026, 10, 27, 9, 0, 0));
    const app = createTestApp();
    app.data.ensurePlan({ age: '25_34', screen_time: 6, commitment: 'serious' });
    await render(app.wrap(<CheckinScreen onClose={jest.fn()} />));
    await act(async () => {});
    expect(screen.queryByTestId('checkin-day-yesterday')).toBeNull();
  });

  it('cancel saves nothing', async () => {
    const { data, onClose } = await renderCheckin();
    await inc(2);
    await fireEvent.press(screen.getByTestId('checkin-cancel'));
    expect(onClose).toHaveBeenCalled();
    expect(data.store.get().usage).toEqual([]);
  });
});
