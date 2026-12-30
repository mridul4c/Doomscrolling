import { fireEvent } from '@testing-library/react-native';
import { act, renderRouter, screen } from 'expo-router/testing-library';

import {
  completeOnboarding,
  initOnboardingState,
  resetOnboarding,
  setOnboardingAnswer,
} from '@/core/onboarding';
import { resetExitOfferSession } from '@/core/paywall';
import { createMemoryKv } from '@/core/storage';
import { advanceDevDays, resetDevClock } from '@/product/clock';
import { appData } from '@/product/data';
import { purchases } from '@/product/purchases';
import { quizAnswers } from '@/product/testing/appTestUtils';

jest.mock('@/product/config/fonts', () => ({ fontSources: {} }));
jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn(() => Promise.resolve(true)),
  hide: jest.fn(),
  hideAsync: jest.fn(() => Promise.resolve()),
}));

/**
 * Smoke matrix: the whole app, in the states real users end up in, must render every tab without
 * crashing and without ever showing "NaN", "undefined", "null" or an unfilled {placeholder}.
 */
const BAD_TEXT = /\bNaN\b|\bundefined\b|\bInfinity\b|\bnull\b|\[object|\{\{|\}\}|\{[a-zA-Z_]+\}/;
const TABS = ['today', 'plan', 'progress', 'settings'] as const;

async function openApp() {
  initOnboardingState(createMemoryKv());
  resetOnboarding();
  for (const [id, value] of Object.entries(quizAnswers)) {
    setOnboardingAnswer(id, value as string | number | string[]);
  }
  await renderRouter('./src/app');
  await act(() => completeOnboarding());
  await act(() => purchases.devControls!.grant());
}

async function visitEveryTab() {
  for (const tab of TABS) {
    await fireEvent.press(await screen.findByTestId(`tab-${tab}`));
    expect(await screen.findByTestId(`${tab}-screen`)).toBeTruthy();
    const bad = screen.queryAllByText(BAD_TEXT, { includeHiddenElements: true });
    expect({ tab, bad: bad.map((node) => node.props.children) }).toEqual({ tab, bad: [] });
  }
}

/** Plays N days of use: a check-in and (mostly) a finished task each day. */
function liveDays(
  days: number,
  hoursFor: (day: number) => number,
  skipTask = (day: number) => day % 4 === 0,
) {
  appData.ensurePlan(quizAnswers);
  for (let day = 1; day <= days; day++) {
    if (!skipTask(day)) appData.completeTask(Math.min(30, day));
    appData.saveCheckin(
      new Date(Date.now() + (day - 1) * 86_400_000).toISOString().slice(0, 10),
      hoursFor(day),
    );
    if (day % 5 === 0)
      appData.logUrge({ resisted: day % 2 === 0, durationS: day % 2 === 0 ? 60 : 12 });
    advanceDevDays(1);
  }
}

describe('smoke matrix', () => {
  beforeEach(() => {
    resetExitOfferSession();
    resetDevClock();
    appData.resetPlan();
    appData.markWelcomed(); // the first-purchase screen has its own test in gating.test.tsx
  });

  it('a brand-new user (day 1, nothing logged)', async () => {
    await openApp();
    await visitEveryTab();
  });

  it('two weeks in, with missed tasks, urges and varied screen time', async () => {
    liveDays(14, (day) => [5, 4.5, 6, 3, 7, 2.5][day % 6]);
    await openApp();
    await visitEveryTab();
  });

  it('extreme screen-time values (0 and 16 hours)', async () => {
    liveDays(6, (day) => (day % 2 === 0 ? 0 : 16));
    await openApp();
    await visitEveryTab();
  });

  it('a perfect month, and the plan complete', async () => {
    liveDays(
      31,
      () => 2,
      () => false,
    );
    await openApp();
    await visitEveryTab();
  });

  it('long after the plan ended', async () => {
    liveDays(20, () => 3);
    advanceDevDays(60);
    await openApp();
    await visitEveryTab();
  });

  it('a phone whose clock was set back', async () => {
    liveDays(5, () => 4);
    advanceDevDays(-12);
    await openApp();
    await visitEveryTab();
  });

  it('after "Reset plan" from Settings, back on a fresh day 1', async () => {
    liveDays(9, () => 4);
    await openApp();
    await fireEvent.press(await screen.findByTestId('tab-settings'));
    await fireEvent.press(await screen.findByTestId('reset-plan'));
    await fireEvent.press(await screen.findByTestId('reset-confirm-yes'));
    await visitEveryTab();
    await fireEvent.press(await screen.findByTestId('tab-today'));
    expect((await screen.findByTestId('today-day')).props.children).toBe('Day 1 of 30');
  });
});
