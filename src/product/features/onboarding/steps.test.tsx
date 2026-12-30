import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import { createAnalytics, initAnalytics } from '@/core/analytics';
import { createLocalExperimentProvider } from '@/core/config';
import type { CustomStepProps } from '@/core/onboarding';
import { initOnboardingState, onboardingState, OnboardingFlow } from '@/core/onboarding';
import { createMemoryKv } from '@/core/storage';
import { ThemeProvider } from '@/core/theme';
import { quizConfig } from '@/product/config/quiz';

import { hookCopy } from '@/product/config/onboardingCopy';

import { HookStep } from './HookStep';
import { PlanPreviewStep } from './PlanPreviewStep';
import { ResultStep } from './ResultStep';
import { WinBackStep } from './WinBackStep';
import { customSteps } from './customSteps';
import { onboardingVisuals } from './visuals';

type Event = { name: string; params: Record<string, unknown> };
let events: Event[];

beforeEach(() => {
  jest.useFakeTimers();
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

const customStep = { id: 'x', type: 'custom', component: 'x' } as const;
const props = (answers: CustomStepProps['answers']): CustomStepProps => ({
  step: customStep,
  answers,
  variant: 'control',
  next: jest.fn(),
  back: jest.fn(),
});

const answers = { age: '25_34', screen_time: 6, time_back: ['learning'], commitment: 'serious' };

const show = (node: ReactElement) => render(<ThemeProvider>{node}</ThemeProvider>);
const tick = (ms: number) => act(async () => void jest.advanceTimersByTime(ms));

describe('HookStep', () => {
  it('stops the feed on one tap, says so, and moves on by itself', async () => {
    const p = props({});
    await show(<HookStep {...p} />);
    expect(screen.queryByTestId('hook-stopped')).toBeNull();
    await fireEvent.press(screen.getByTestId('step-cta'));
    expect(screen.getByText(hookCopy.stopped)).toBeTruthy();
    expect(p.next).not.toHaveBeenCalled();
    await tick(1200);
    expect(p.next).toHaveBeenCalledTimes(1);
  });
});

describe('ResultStep', () => {
  it('shows the years figure, the grid and the per-year days', async () => {
    await show(<ResultStep {...props(answers)} />);
    await tick(2500);
    expect(screen.getByTestId('result-years').props.children).toBe('12.6');
    expect(screen.getByText('years')).toBeTruthy();
    expect(screen.getByTestId('result-per-year').props.children).toBe("That's 91 days every year.");
    expect(
      screen.getByLabelText(
        "At this rate, you'll spend 12.6 years of your remaining life on your phone.",
      ),
    ).toBeTruthy();
    expect(
      screen.getByLabelText(
        'About 51 years ahead of you, with 12.6 years of them going to your phone.',
      ),
    ).toBeTruthy();
  });

  it('reports only a bucketed years value, never the exact figure', async () => {
    await show(<ResultStep {...props(answers)} />);
    const viewed = events.filter((e) => e.name === 'result_viewed');
    expect(viewed).toHaveLength(1);
    expect(viewed[0].params).toEqual({ source: 'self_reported', years_bucket: 12 });
  });

  it('reports no number at all when the phone measured the screen time', async () => {
    await show(<ResultStep {...props({ ...answers, 'screen_time:source': 'measured' })} />);
    expect(events.find((e) => e.name === 'result_viewed')?.params).toEqual({ source: 'measured' });
  });

  it('calls next from the call to action', async () => {
    const p = props(answers);
    await show(<ResultStep {...p} />);
    await fireEvent.press(screen.getByTestId('step-cta'));
    expect(p.next).toHaveBeenCalled();
  });

  it('keeps sharing optional: it opens over the result and closes back to it', async () => {
    const p = props(answers);
    await show(<ResultStep {...p} />);
    expect(screen.queryByTestId('share-overlay')).toBeNull();
    await fireEvent.press(screen.getByTestId('result-share'));
    expect(screen.getByTestId('share-overlay')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('share-close'));
    expect(screen.queryByTestId('share-overlay')).toBeNull();
    expect(p.next).not.toHaveBeenCalled();
  });

  it('survives missing answers by falling back to defaults', async () => {
    await show(<ResultStep {...props({})} />);
    await tick(2500);
    expect(screen.getByTestId('result-years').props.children).toBe('10.5');
  });
});

describe('WinBackStep', () => {
  it('shows what the goal is worth, and says it depends on reaching it', async () => {
    await show(<WinBackStep {...props(answers)} />);
    await tick(2500);
    expect(screen.getByTestId('win-back-years').props.children).toBe('5.1'); // 40% of 12.625
    expect(
      screen.getByText('if you reach your goal of 3.6 h a day and keep it.', { exact: true }),
    ).toBeTruthy();
    expect(screen.getByTestId('win-back-equivalent').props.children).toBe(
      "That's 37 days a year, enough to learn the basics of 4 new languages.",
    );
  });

  it('switches to days when the win is under a year', async () => {
    await show(
      <WinBackStep {...props({ age: '65_plus', screen_time: 1, commitment: 'casual' })} />,
    );
    await tick(2500);
    expect(screen.getByTestId('win-back-years').props.children).toBe('38');
    expect(screen.getByText('days')).toBeTruthy();
  });
});

describe('PlanPreviewStep', () => {
  beforeEach(() => jest.setSystemTime(new Date(2026, 11, 29, 10)));

  it('names the goal and its date, and lists the real first three days', async () => {
    await show(<PlanPreviewStep {...props({ ...answers, apps: ['instagram'], goal: 'focus' })} />);
    expect(screen.getByText(/^From 6 h to 3\.6 h a day by .*27.*$/)).toBeTruthy(); // day 30 is 27 January
    expect(screen.getByTestId('plan-per-week').props.children).toBe(
      "That's 16.8 hours back every week.",
    );
    for (const day of [1, 2, 3]) expect(screen.getByTestId(`plan-day-${day}`)).toBeTruthy();
    expect(screen.queryByTestId('plan-day-4')).toBeNull();
    expect(screen.getByText('27 more days, matched to your answers')).toBeTruthy();
    expect(screen.getByText('Focus at work or study')).toBeTruthy();
    expect(screen.getByText('Instagram')).toBeTruthy();
    expect(
      screen.getByLabelText('Your daily target, falling from 6 hours to 3.6 hours over 30 days.'),
    ).toBeTruthy();
  });

  it('wins back more hours for a more committed user', async () => {
    await show(<PlanPreviewStep {...props({ ...answers, commitment: 'all_in' })} />);
    expect(screen.getByTestId('plan-per-week').props.children).toBe(
      "That's 23.1 hours back every week.",
    );
  });
});

describe('the whole quiz, end to end', () => {
  it('walks every screen from hook to completion with real config', async () => {
    const kv = createMemoryKv();
    initOnboardingState(kv);
    await render(
      <ThemeProvider>
        <OnboardingFlow
          config={quizConfig}
          platform="android"
          experiments={createLocalExperimentProvider(kv)}
          customSteps={customSteps}
          visuals={onboardingVisuals}
        />
      </ThemeProvider>,
    );
    const pick = async (id: string) => {
      await fireEvent.press(screen.getByTestId(`option-${id}`));
      await tick(300);
    };

    const cta = () => fireEvent.press(screen.getByTestId('step-cta'));

    await cta(); // stop the feed; it moves on by itself
    await tick(1200);
    await pick('25_34');
    expect(screen.getByTestId('slider-insight').props.children).toBe("That's 35 hours a week.");
    await cta(); // slider default (5 h)
    await fireEvent.press(screen.getByTestId('option-instagram'));
    await fireEvent.press(screen.getByTestId('option-youtube'));
    await cta();
    await fireEvent.press(screen.getByTestId('option-evening'));
    await cta();

    // The story answers with the app they named.
    expect(screen.getByTestId('story-body').props.children).toMatch(/^Instagram has no last page/);
    expect(screen.queryByTestId('onboarding-progress')).toBeNull();
    await cta();

    await pick('drained');
    await pick('slipped_back');
    expect(screen.getByTestId('story-title').props.children).toBe("Slipping back isn't failing.");
    await cta();

    await fireEvent.press(screen.getByTestId('option-reading'));
    await cta();
    await pick('focus');
    await pick('serious');

    expect(screen.getByText('Building your plan…')).toBeTruthy();
    await tick(3700);

    await tick(2500);
    expect(screen.getByTestId('result-years').props.children).toBe('10.5'); // 5 h × 50.5 y / 24
    await cta();
    await tick(2500);
    expect(screen.getByTestId('win-back-years').props.children).toBe('4.2');
    await cta();
    expect(screen.getByText("That's 14 hours back every week.")).toBeTruthy();
    await cta();

    expect(screen.getByTestId('pledge-text').props.children).toBe(
      "For the next 30 days, I'm taking my time back.",
    );
    await fireEvent(screen.getByTestId('pledge-hold'), 'pressIn');
    await tick(1700);
    await tick(900);

    // Their own Day 1 task, shown as the reminder they would get.
    expect(screen.getByTestId('reminder-preview')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('permission-skip'));

    expect(onboardingState.get().done).toBe(true);
    expect(onboardingState.get().answers).toMatchObject({
      age: '25_34',
      screen_time: 5,
      scroll_windows: ['evening'],
      apps: ['instagram', 'youtube'],
      feeling: 'drained',
      time_back: ['reading'],
      goal: 'focus',
      past_attempts: 'slipped_back',
      commitment: 'serious',
    });

    const viewed = events
      .filter((e) => e.name === 'onboarding_step_viewed')
      .map((e) => e.params.step_id);
    expect(viewed).toEqual(quizConfig.flows.control);
    expect(events.some((e) => e.name === 'onboarding_completed')).toBe(true);
    expect(events.find((e) => e.name === 'pledge_made')?.params).toEqual({
      step_id: 'pledge',
      method: 'hold',
    });
    // Exact screen time is never reported.
    const screenTimeAnswer = events.find(
      (e) => e.name === 'onboarding_answer' && e.params.step_id === 'screen_time',
    );
    expect(screenTimeAnswer?.params.answer).toBe('4-6');
  });
});
