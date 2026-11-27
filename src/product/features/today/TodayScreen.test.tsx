import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { createAnalytics, initAnalytics } from '@/core/analytics';
import { createTestApp } from '@/product/testing/appTestUtils';

import { TodayScreen } from './TodayScreen';

type Event = { name: string; params: Record<string, unknown> };
let events: Event[];

beforeEach(() => {
  currentDay = 1;
  jest.useFakeTimers({ now: new Date(2026, 10, 27, 9, 0, 0) });
  events = [];
  initAnalytics(
    createAnalytics([
      {
        name: 'test',
        logEvent: (name, params) => events.push({ name, params }),
        setUserProperty: jest.fn(),
        setCollectionEnabled: jest.fn(),
        reset: jest.fn(),
      },
    ]),
  );
});
afterEach(() => jest.useRealTimers());

const handlers = () => ({ onUrge: jest.fn(), onCheckin: jest.fn(), onMilestone: jest.fn() });

async function renderToday(h = handlers()) {
  const app = createTestApp();
  await render(app.wrap(<TodayScreen {...h} />));
  await act(async () => {});
  return { ...app, h };
}

const text = (id: string) => screen.getByTestId(id, { includeHiddenElements: true }).props.children;
// Moves the (fake) clock forward whole days, passing midnight like a real day change.
let currentDay = 1;
const goToDay = async (day: number) => {
  await act(async () => void jest.advanceTimersByTime((day - currentDay) * 86_400_000));
  currentDay = day;
};

describe('TodayScreen: day 1', () => {
  it('starts the plan today and shows day 1 with its task', async () => {
    const { data } = await renderToday();
    expect(data.store.get().plan?.startDate).toBe('2026-11-27');
    expect(text('today-day')).toBe('Day 1 of 30');
    expect(text('task-title')).toBe('Turn off notifications for Instagram');
  });

  it('has no score yet and invites a screen-time check-in', async () => {
    await renderToday();
    expect(text('score-value')).toBe('–');
    expect(text('score-hint')).toBe("Log today's screen time to see your score.");
    expect(text('saved-value')).toBe('–');
    expect(text('hours-won-value')).toBe('0 h');
    expect(text('streak-value')).toBe('–');
  });

  it('marks the task done: streak 1, note shown, analytics reported', async () => {
    const { data } = await renderToday();
    await fireEvent.press(screen.getByTestId('task-done'));

    expect(screen.queryByTestId('task-done')).toBeNull();
    expect(screen.getByTestId('task-done-note')).toBeTruthy();
    expect(text('streak-value')).toBe('1 d');
    expect(data.store.get().completions).toEqual([{ planDay: 1, completedOn: '2026-11-27' }]);
    expect(events.find((e) => e.name === 'task_completed')?.params).toEqual({
      day: 1,
      task_id: 'd1_notifications_app',
    });
  });

  it('opens the urge exercise and the check-in', async () => {
    const { h } = await renderToday();
    await fireEvent.press(screen.getByTestId('urge-button'));
    expect(h.onUrge).toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('checkin-button'));
    expect(h.onCheckin).toHaveBeenCalledWith();
    expect(screen.getByText('Log screen time')).toBeTruthy();
  });

  it('does not offer a yesterday check-in on day 1', async () => {
    await renderToday();
    expect(screen.queryByTestId('checkin-yesterday')).toBeNull();
  });
});

describe('TodayScreen: with screen-time data', () => {
  it('shows the score, the target and the minutes saved after a check-in', async () => {
    const { data } = await renderToday();
    await act(async () => data.saveCheckin('2026-11-27', 4));

    expect(text('score-value')).toBe('100');
    expect(text('score-hint')).toBe('4 h used · target 5.9 h');
    expect(text('saved-value')).toBe('2h');
    expect(text('hours-won-value')).toBe('2 h');
    expect(screen.getByText("Update today's screen time")).toBeTruthy();
  });

  it('a heavy day scores lower and saves nothing', async () => {
    const { data } = await renderToday();
    await act(async () => data.saveCheckin('2026-11-27', 8));
    expect(Number(text('score-value'))).toBeLessThan(50);
    expect(text('saved-value')).toBe('0m');
  });
});

describe('TodayScreen: later days', () => {
  it('rolls over to the next day and its task', async () => {
    await renderToday();
    await goToDay(2);
    expect(text('today-day')).toBe('Day 2 of 30');
    expect(text('task-title')).toBe('No phone for the first 15 minutes after waking');
  });

  it('keeps a streak across days and breaks it after a missed day', async () => {
    const { data } = await renderToday();
    await fireEvent.press(screen.getByTestId('task-done'));
    await goToDay(2);
    await fireEvent.press(screen.getByTestId('task-done'));
    expect(text('streak-value')).toBe('2 d');

    await goToDay(3); // day 3 not done yet: the streak is still alive
    expect(text('streak-value')).toBe('2 d');
    await goToDay(5); // two missed days
    expect(text('streak-value')).toBe('–');
    expect(data.store.get().completions).toHaveLength(2);
  });

  it('offers a yesterday check-in when it is missing', async () => {
    const { h } = await renderToday();
    await goToDay(2);
    await fireEvent.press(screen.getByTestId('checkin-yesterday'));
    expect(h.onCheckin).toHaveBeenCalledWith('2026-11-27');
  });

  it('offers the day-7 milestone card, and lets the user share or dismiss it', async () => {
    const { h, data } = await renderToday();
    await goToDay(6);
    expect(screen.queryByTestId('milestone-card')).toBeNull();

    await goToDay(7);
    expect(screen.getByTestId('milestone-card')).toBeTruthy();
    expect(screen.getByText('Day 7 reached')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('milestone-share'));
    expect(h.onMilestone).toHaveBeenCalledWith({ day: 7, hours: 0, streak: 0 });

    await fireEvent.press(screen.getByTestId('milestone-dismiss'));
    expect(screen.queryByTestId('milestone-card')).toBeNull();
    expect(data.store.get().handledMilestones).toEqual([7]);
  });

  it('shows the completed state after day 30', async () => {
    await renderToday();
    await goToDay(31);
    expect(screen.getByTestId('plan-complete')).toBeTruthy();
    expect(screen.queryByTestId('task-card')).toBeNull();
    expect(screen.getByText('Your 30 days are done')).toBeTruthy();
    expect(screen.getByTestId('milestone-card')).toBeTruthy(); // the day-30 card
  });
});

describe('TodayScreen: developer tools', () => {
  it('only shows them when the route asks for them', async () => {
    await renderToday();
    expect(screen.queryByTestId('dev-tools')).toBeNull();
  });

  it('jumps to the next day', async () => {
    const app = createTestApp();
    const nextDay = jest.fn();
    await render(
      app.wrap(<TodayScreen {...handlers()} devTools={{ nextDay, resetClock: jest.fn() }} />),
    );
    await act(async () => {});
    await fireEvent.press(screen.getByTestId('dev-next-day'));
    expect(nextDay).toHaveBeenCalled();
    expect(screen.queryByTestId('dev-lock')).toBeNull(); // only when a lock handler exists
  });
});

describe('TodayScreen: developer tools', () => {
  it('offer Crashlytics checks that call what they are given', async () => {
    const testError = jest.fn();
    const testCrash = jest.fn();
    const app = createTestApp();
    await render(
      app.wrap(
        <TodayScreen
          onUrge={jest.fn()}
          onCheckin={jest.fn()}
          onMilestone={jest.fn()}
          devTools={{ nextDay: jest.fn(), resetClock: jest.fn(), testError, testCrash }}
        />,
      ),
    );
    await act(async () => {});
    await fireEvent.press(screen.getByTestId('dev-test-error'));
    await fireEvent.press(screen.getByTestId('dev-test-crash'));
    expect(testError).toHaveBeenCalledTimes(1);
    expect(testCrash).toHaveBeenCalledTimes(1);
  });

  it('are absent without devTools (release builds)', async () => {
    await renderToday();
    expect(screen.queryByTestId('dev-tools')).toBeNull();
    expect(screen.queryByTestId('dev-test-crash')).toBeNull();
  });
});
