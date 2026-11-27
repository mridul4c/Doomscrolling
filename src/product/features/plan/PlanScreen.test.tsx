import { act, render, screen } from '@testing-library/react-native';

import { createTestApp } from '@/product/testing/appTestUtils';

import { PlanScreen } from './PlanScreen';

beforeEach(() => jest.useFakeTimers({ now: new Date(2026, 10, 27, 9, 0, 0) }));
afterEach(() => jest.useRealTimers());

const status = (day: number) => screen.getByTestId(`plan-status-${day}`).props.children.join('');

async function renderPlan(setup?: (app: ReturnType<typeof createTestApp>) => void) {
  const app = createTestApp();
  app.data.ensurePlan({
    age: '25_34',
    screen_time: 6,
    commitment: 'serious',
    apps: ['instagram'],
    time_back: ['reading'],
  });
  setup?.(app);
  await render(app.wrap(<PlanScreen />));
  await act(async () => {});
  return app;
}

describe('PlanScreen', () => {
  it('lists 30 days with day 1 as today and the rest locked', async () => {
    await renderPlan();
    expect(screen.getAllByTestId(/^plan-row-/)).toHaveLength(30);
    expect(status(1)).toBe('Today');
    expect(status(2)).toBe('Locked');
    expect(status(30)).toBe('Locked');
    expect(screen.getByTestId('plan-summary').props.children).toBe('0 of 30 days done');
  });

  it("shows today's detail but not other days'", async () => {
    await renderPlan();
    expect(screen.getByText('Fewer pings, fewer reasons to pick your phone up.')).toBeTruthy();
    expect(screen.queryByText('Start the day on your terms, not your feed’s.')).toBeNull();
  });

  it('shows done, missed and today after a few days', async () => {
    const app = await renderPlan((a) => {
      a.data.completeTask(1);
    });
    await act(async () => void jest.advanceTimersByTime(3 * 86_400_000)); // day 4
    await act(async () => app.data.completeTask(3));

    expect(status(1)).toBe('✓ Done');
    expect(status(2)).toBe('Missed');
    expect(status(3)).toBe('✓ Done');
    expect(status(4)).toBe('Today');
    expect(status(5)).toBe('Locked');
    expect(screen.getByTestId('plan-summary').props.children).toBe('2 of 30 days done');
  });

  it('has no locked or today rows after the plan ends', async () => {
    await renderPlan();
    await act(async () => void jest.advanceTimersByTime(31 * 86_400_000)); // day 32
    expect(status(1)).toBe('Missed');
    expect(status(30)).toBe('Missed');
  });

  it('describes each row for screen readers', async () => {
    await renderPlan();
    expect(
      screen.getByLabelText('Day 1, Today. Turn off notifications for Instagram'),
    ).toBeTruthy();
  });
});
