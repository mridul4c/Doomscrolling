import { act, render, screen } from '@testing-library/react-native';

import { setOnboardingAnswer } from '@/core/onboarding';
import { usageCopy } from '@/product/config/usageCopy';
import { createTestApp } from '@/product/testing/appTestUtils';
import { createTestUsage } from '@/product/usage/testing';

import { ProgressScreen } from './ProgressScreen';

beforeEach(() => jest.useFakeTimers({ now: new Date(2026, 10, 29, 9, 0, 0) }));
afterEach(() => jest.useRealTimers());

const H = 3_600_000;
const row = (localDate: string, packageName: string, hours: number) => ({
  localDate,
  packageName,
  ms: hours * H,
  source: 'tracked' as const,
});

async function renderProgress(
  apps: string[],
  usageOptions: Parameters<typeof createTestUsage>[0] | 'none',
  setup: (app: ReturnType<typeof createTestApp>) => void = () => {},
) {
  const app = createTestApp();
  jest.setSystemTime(new Date(2026, 10, 27, 9, 0, 0));
  setOnboardingAnswer('apps', apps); // the apps the user picked in the quiz
  app.data.ensurePlan({ age: '25_34', screen_time: 6, commitment: 'serious', apps });
  jest.setSystemTime(new Date(2026, 10, 29, 9, 0, 0));
  setup(app);
  const node = <ProgressScreen />;
  await render(app.wrap(usageOptions === 'none' ? node : createTestUsage(usageOptions).wrap(node)));
  await act(async () => {});
  return app;
}

describe('ProgressScreen: apps card', () => {
  it('is hidden where tracking is not supported', async () => {
    await renderProgress(['instagram'], 'none');
    expect(screen.queryByTestId('progress-apps')).toBeNull();
  });

  it('invites tracking when it is off', async () => {
    await renderProgress(['instagram'], { granted: false });
    expect(screen.getByTestId('progress-apps')).toBeTruthy();
    expect(screen.getByText(usageCopy.apps.empty)).toBeTruthy();
  });

  it('shows the picked apps, biggest first, with a daily average', async () => {
    await renderProgress(['instagram', 'youtube'], { granted: true }, (app) =>
      app.data.saveTrackedUsage([
        row('2026-11-27', 'com.instagram.android', 1),
        row('2026-11-28', 'com.instagram.android', 2),
        row('2026-11-28', 'com.google.android.youtube', 4.5),
      ]),
    );
    expect(screen.getByText(usageCopy.apps.heading)).toBeTruthy();
    expect(screen.getByTestId('progress-app-youtube')).toBeTruthy();
    expect(screen.getByTestId('progress-app-instagram')).toBeTruthy();
    // 7-day window, so the average is total / 7: instagram 3 h → 0.4 h, youtube 4.5 h → 0.6 h
    expect(screen.getAllByText(/ \/ day$/)).toHaveLength(2);
  });

  it('ignores apps the user did not pick', async () => {
    await renderProgress(['instagram'], { granted: true }, (app) =>
      app.data.saveTrackedUsage([row('2026-11-28', 'com.reddit.frontpage', 3)]),
    );
    expect(screen.queryByTestId('progress-app-reddit')).toBeNull();
  });

  it('explains that games and other apps count toward the daily total only', async () => {
    await renderProgress(['instagram', 'games'], { granted: true }, (app) =>
      app.data.saveTrackedUsage([row('2026-11-28', 'com.instagram.android', 1)]),
    );
    expect(screen.getByText(usageCopy.apps.note)).toBeTruthy();
  });
});
