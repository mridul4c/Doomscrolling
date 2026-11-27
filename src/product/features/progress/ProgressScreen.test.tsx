import { act, render, screen } from '@testing-library/react-native';

import { createTestApp } from '@/product/testing/appTestUtils';

import { ProgressScreen } from './ProgressScreen';

beforeEach(() => jest.useFakeTimers({ now: new Date(2026, 10, 29, 9, 0, 0) })); // day 3
afterEach(() => jest.useRealTimers());

const text = (id: string) => screen.getByTestId(id).props.children;

async function renderProgress(setup: (app: ReturnType<typeof createTestApp>) => void = () => {}) {
  const app = createTestApp();
  jest.setSystemTime(new Date(2026, 10, 27, 9, 0, 0));
  app.data.ensurePlan({
    age: '25_34',
    screen_time: 6,
    commitment: 'serious',
    time_back: ['reading'],
  });
  jest.setSystemTime(new Date(2026, 10, 29, 9, 0, 0));
  setup(app);
  await render(app.wrap(<ProgressScreen />));
  await act(async () => {});
  return app;
}

describe('ProgressScreen', () => {
  it('starts empty and says how to fill it', async () => {
    await renderProgress();
    expect(text('progress-hours-won')).toBe('0');
    expect(text('progress-streak')).toBe('0 days');
    expect(text('progress-urges')).toBe('0');
    expect(text('progress-tasks')).toBe('0 / 30');
    expect(screen.getByText('Log your screen time to see the hours you win back.')).toBeTruthy();
    expect(screen.getByTestId('progress-chart-empty')).toBeTruthy();
  });

  it('adds up hours won, streaks, urges and tasks', async () => {
    await renderProgress((app) => {
      app.data.saveCheckin('2026-11-27', 5); // 1 h under the 6 h baseline
      app.data.saveCheckin('2026-11-28', 4.5); // 1.5 h
      app.data.saveCheckin('2026-11-29', 7); // over: 0
      app.data.completeTask(1);
      jest.setSystemTime(new Date(2026, 10, 28, 9, 0, 0));
      app.data.completeTask(2);
      jest.setSystemTime(new Date(2026, 10, 29, 9, 0, 0));
      app.data.logUrge({ resisted: true, durationS: 60 });
      app.data.logUrge({ resisted: true, durationS: 60 });
      app.data.logUrge({ resisted: false, durationS: 9 });
    });

    expect(text('progress-hours-won')).toBe('2.5');
    expect(text('progress-streak')).toBe('2 days');
    expect(text('progress-longest')).toBe('2 days');
    expect(text('progress-urges')).toBe('2'); // only resisted urges count
    expect(text('progress-tasks')).toBe('2 / 30');
    expect(screen.queryByTestId('progress-chart-empty')).toBeNull();
  });

  it('draws the last 7 days with weekday labels and the two guide lines', async () => {
    await renderProgress((app) => app.data.saveCheckin('2026-11-28', 4));
    // 2026-11-29 is a Sunday; the week runs Mon → Sun.
    for (const label of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    expect(screen.getByText('Your usual 6 h')).toBeTruthy();
    expect(screen.getByText(/Today's target 5\.8 h/)).toBeTruthy();
  });
});
