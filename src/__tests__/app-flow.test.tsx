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
import { resetDevClock } from '@/product/clock';
import { appData } from '@/product/data';
import { quizAnswers } from '@/product/testing/appTestUtils';
import { purchases } from '@/product/purchases';

jest.mock('@/product/config/fonts', () => ({ fontSources: {} }));
jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn(() => Promise.resolve(true)),
  hide: jest.fn(),
  hideAsync: jest.fn(() => Promise.resolve()),
}));

async function openApp() {
  initOnboardingState(createMemoryKv());
  resetOnboarding();
  for (const [id, value] of Object.entries(quizAnswers)) {
    setOnboardingAnswer(id, value as string | number | string[]);
  }
  await renderRouter('./src/app');
  await act(() => completeOnboarding());
  await act(() => purchases.devControls!.grant());
  return screen;
}

describe('the app after the paywall', () => {
  beforeEach(() => {
    resetExitOfferSession();
    resetDevClock();
    appData.resetPlan();
    appData.markWelcomed(); // the first-purchase screen has its own test in gating.test.tsx
  });

  it('opens on Today, day 1, and starts the plan', async () => {
    await openApp();
    expect(await screen.findByTestId('today-screen')).toBeTruthy();
    expect(screen.getByTestId('today-day').props.children).toBe('Day 1 of 30');
    expect(appData.store.get().plan).not.toBeNull();
  });

  it('switches between Today, Plan and Progress with the tab bar', async () => {
    await openApp();
    expect(await screen.findByTestId('today-screen')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('tab-plan'));
    expect(await screen.findByTestId('plan-screen')).toBeTruthy();
    expect(screen.getAllByTestId(/^plan-row-/)).toHaveLength(30);

    await fireEvent.press(screen.getByTestId('tab-progress'));
    expect(await screen.findByTestId('progress-screen')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('tab-today'));
    expect(await screen.findByTestId('today-screen')).toBeTruthy();
  });

  it('has a Settings tab that opens the settings screen', async () => {
    await openApp();
    expect(await screen.findByTestId('today-screen')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('tab-settings'));
    expect(await screen.findByTestId('settings-screen')).toBeTruthy();
    expect(screen.getByTestId('manage-subscription')).toBeTruthy();
    expect(screen.getByTestId('app-version')).toBeTruthy();
  });

  it('opens the privacy policy from Settings and comes back', async () => {
    await openApp();
    await fireEvent.press(await screen.findByTestId('tab-settings'));
    await fireEvent.press(await screen.findByTestId('open-privacy'));
    expect(await screen.findByText('Privacy Policy')).toBeTruthy();
  });

  it('marks the task done and the streak shows on Progress', async () => {
    await openApp();
    await fireEvent.press(await screen.findByTestId('task-done'));
    expect(screen.getByTestId('streak-value').props.children).toBe('1 d');

    await fireEvent.press(screen.getByTestId('tab-progress'));
    expect(await screen.findByTestId('progress-streak')).toBeTruthy();
    expect(screen.getByTestId('progress-streak').props.children).toBe('1 day');
    expect(screen.getByTestId('progress-tasks').props.children).toBe('1 / 30');
  });

  it('opens the urge exercise, and stopping early returns to Today with the urge logged', async () => {
    await openApp();
    await fireEvent.press(await screen.findByTestId('urge-button'));
    expect(await screen.findByTestId('urge-screen')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('urge-stop'));
    expect(await screen.findByTestId('today-screen')).toBeTruthy();
    expect(appData.store.get().urges).toHaveLength(1);
    expect(appData.store.get().urges[0].resisted).toBe(false);
  });

  it('opens the check-in, saves the day, and the score appears on Today', async () => {
    await openApp();
    await fireEvent.press(await screen.findByTestId('checkin-button'));
    expect(await screen.findByTestId('checkin-screen')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('checkin-save'));
    expect(await screen.findByTestId('today-screen')).toBeTruthy();
    expect(appData.store.get().usage).toHaveLength(1);
    expect(screen.getByTestId('score-value', { includeHiddenElements: true }).props.children).toBe(
      '50', // the slider starts at the baseline
    );
  });

  it('dev tools jump days: day 7 offers the milestone card', async () => {
    await openApp();
    expect(await screen.findByTestId('today-screen')).toBeTruthy();
    expect(screen.queryByTestId('milestone-card')).toBeNull();

    for (let i = 0; i < 6; i++) await fireEvent.press(screen.getByTestId('dev-next-day'));
    expect(screen.getByTestId('today-day').props.children).toBe('Day 7 of 30');
    expect(screen.getByTestId('milestone-card')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('dev-reset-clock'));
    expect(screen.getByTestId('today-day').props.children).toBe('Day 1 of 30');
  });

  it('the milestone card opens the share screen with the real numbers', async () => {
    await openApp();
    for (let i = 0; i < 6; i++) await fireEvent.press(await screen.findByTestId('dev-next-day'));
    await act(async () => appData.saveCheckin('2026-01-01', 1)); // data outside the plan window is ignored
    await fireEvent.press(screen.getByTestId('milestone-share'));
    expect(await screen.findByText('Share your win')).toBeTruthy();
    expect(screen.getByText('in my first week.', { includeHiddenElements: true })).toBeTruthy();
  });
});
