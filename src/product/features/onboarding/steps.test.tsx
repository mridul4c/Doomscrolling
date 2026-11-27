import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { createAnalytics, initAnalytics } from '@/core/analytics';
import { createLocalExperimentProvider } from '@/core/config';
import type { CustomStepProps } from '@/core/onboarding';
import { initOnboardingState, onboardingState, OnboardingFlow } from '@/core/onboarding';
import { createMemoryKv } from '@/core/storage';
import { ThemeProvider } from '@/core/theme';
import { quizConfig } from '@/product/config/quiz';

import { PlanPreviewStep } from './PlanPreviewStep';
import { ResultStep } from './ResultStep';
import { customSteps } from './customSteps';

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

describe('ResultStep', () => {
  it('shows the years figure, per-year days and the goal line', async () => {
    await render(
      <ThemeProvider>
        <ResultStep {...props(answers)} />
      </ThemeProvider>,
    );
    await act(async () => void jest.advanceTimersByTime(2000));

    expect(screen.getByTestId('result-years').props.children).toBe('12.6');
    expect(screen.getByText('years')).toBeTruthy();
    expect(screen.getByText("That's 91 days every year.")).toBeTruthy();
    expect(
      screen.getByText("That's enough time every year to learn the basics of 10 new languages."),
    ).toBeTruthy();
    expect(screen.getByLabelText('12.6 years')).toBeTruthy();
  });

  it('reports only a bucketed years value, never the exact figure', async () => {
    await render(
      <ThemeProvider>
        <ResultStep {...props(answers)} />
      </ThemeProvider>,
    );
    const viewed = events.filter((e) => e.name === 'result_viewed');
    expect(viewed).toHaveLength(1);
    expect(viewed[0].params).toEqual({ source: 'self_reported', years_bucket: 12 });
  });

  it('calls next from the call to action', async () => {
    const p = props(answers);
    await render(
      <ThemeProvider>
        <ResultStep {...p} />
      </ThemeProvider>,
    );
    await fireEvent.press(screen.getByTestId('step-cta'));
    expect(p.next).toHaveBeenCalled();
  });

  it('survives missing answers by falling back to defaults', async () => {
    await render(
      <ThemeProvider>
        <ResultStep {...props({})} />
      </ThemeProvider>,
    );
    await act(async () => void jest.advanceTimersByTime(2000));
    expect(screen.getByTestId('result-years').props.children).toBe('10.5');
  });
});

describe('PlanPreviewStep', () => {
  it('headlines the hours won per week and lists the first three days', async () => {
    await render(
      <ThemeProvider>
        <PlanPreviewStep {...props(answers)} />
      </ThemeProvider>,
    );
    expect(screen.getByText('Your 30-day plan to win back 16.8 hours a week')).toBeTruthy();
    expect(screen.getByTestId('plan-day-1')).toBeTruthy();
    expect(screen.getByTestId('plan-day-2')).toBeTruthy();
    expect(screen.getByTestId('plan-day-3')).toBeTruthy();
    expect(screen.queryByTestId('plan-day-4')).toBeNull();
    expect(screen.getByText('Today · 6h')).toBeTruthy();
    expect(screen.getByText('Day 30 · 3.6h')).toBeTruthy();
    expect(
      screen.getByLabelText(
        'Projected daily screen time, falling from 6 hours to 3.6 hours over 30 days.',
      ),
    ).toBeTruthy();
  });

  it('wins back more hours for a more committed user', async () => {
    await render(
      <ThemeProvider>
        <PlanPreviewStep {...props({ ...answers, commitment: 'all_in' })} />
      </ThemeProvider>,
    );
    expect(screen.getByText('Your 30-day plan to win back 23.1 hours a week')).toBeTruthy();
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
        />
      </ThemeProvider>,
    );
    const tick = (ms: number) => act(async () => void jest.advanceTimersByTime(ms));
    const pick = async (id: string) => {
      await fireEvent.press(screen.getByTestId(`option-${id}`));
      await tick(300);
    };

    await fireEvent.press(screen.getByTestId('step-cta')); // hook → age
    await pick('25_34');
    await fireEvent.press(screen.getByTestId('step-cta')); // slider default (5 h)
    await fireEvent.press(screen.getByTestId('option-evening'));
    await fireEvent.press(screen.getByTestId('step-cta'));
    await fireEvent.press(screen.getByTestId('option-instagram'));
    await fireEvent.press(screen.getByTestId('option-youtube'));
    await fireEvent.press(screen.getByTestId('step-cta'));
    await pick('drained');
    await fireEvent.press(screen.getByTestId('option-reading'));
    await fireEvent.press(screen.getByTestId('step-cta'));
    await pick('focus');
    await pick('slipped_back');
    await pick('serious');

    expect(screen.getByText('Analysing your answers…')).toBeTruthy();
    await tick(4100);

    expect(screen.getByText("At this rate, you'll spend")).toBeTruthy();
    await tick(2000);
    expect(screen.getByTestId('result-years').props.children).toBe('10.5'); // 5 h × 50.5 y / 24
    await fireEvent.press(screen.getByTestId('step-cta'));

    // Sharing is optional: skip straight through.
    expect(screen.getByText('Share your number')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('step-cta'));

    expect(screen.getByText(/Your 30-day plan to win back 14 hours a week/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('step-cta'));

    expect(screen.getByText('Stay on track with gentle reminders')).toBeTruthy();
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
    // Exact screen time is never reported.
    const screenTimeAnswer = events.find(
      (e) => e.name === 'onboarding_answer' && e.params.step_id === 'screen_time',
    );
    expect(screenTimeAnswer?.params.answer).toBe('4-6');
  });
});
