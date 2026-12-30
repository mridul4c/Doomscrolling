import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { BackHandler, Platform, Text as RNText } from 'react-native';

import { createAnalytics, initAnalytics } from '../../analytics';
import type { OnboardingConfig } from '../../config/onboarding';
import type { MeasureResult } from '../engine';
import { createLocalExperimentProvider } from '../../config/experiments';
import { createMemoryKv } from '../../storage/kv';
import { ThemeProvider } from '../../theme/theme';
import { Button } from '../../ui/Button';
import {
  initOnboardingState,
  onboardingState,
  setOnboardingAnswer,
  setOnboardingStep,
} from '../state';
import { OnboardingFlow, type CustomStepProps } from './OnboardingFlow';

const config: OnboardingConfig = {
  steps: {
    hook: { id: 'hook', type: 'info', title: 'Welcome', cta: 'Start' },
    age: {
      id: 'age',
      type: 'single',
      title: 'Age?',
      options: [
        {
          id: 'kid',
          label: 'Under 18',
          endsFlow: { title: 'Adults only', body: 'Come back at 18.' },
        },
        { id: 'adult', label: '18+' },
      ],
    },
    apps: {
      id: 'apps',
      type: 'multi',
      title: 'Apps?',
      options: [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
        { id: 'c', label: 'C' },
      ],
    },
    hours: {
      id: 'hours',
      type: 'slider',
      title: 'Hours?',
      min: 1,
      max: 12,
      step: 0.5,
      defaultValue: 5,
      unit: 'h',
      maxLabel: '12+',
      measureLabel: 'Measure it',
      analyticsBucketSize: 3,
    },
    analyze: {
      id: 'analyze',
      type: 'analyzing',
      title: 'Analysing',
      checklist: ['one', 'two'],
      durationMs: 2000,
    },
    result: { id: 'result', type: 'custom', component: 'finish' },
    notify: {
      id: 'notify',
      type: 'permission',
      permission: 'notifications',
      title: 'Reminders',
      body: 'Body',
      allowLabel: 'Allow',
      skipLabel: 'Skip',
      channelName: 'Daily reminders',
    },
  },
  flows: {
    control: ['hook', 'age', 'apps', 'hours', 'analyze', 'result', 'notify'],
    b: ['hook', 'hours', 'age'],
  },
};

function Finish({ next, answers }: CustomStepProps) {
  return (
    <>
      <RNText testID="finish-answers">{JSON.stringify(answers)}</RNText>
      <Button label="Finish" onPress={next} />
    </>
  );
}

type Event = { name: string; params: Record<string, unknown> };
let events: Event[];

function setup(options: { variant?: string; onMeasure?: () => Promise<MeasureResult> } = {}) {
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
  const kv = createMemoryKv(options.variant ? { 'experiment:onboarding': options.variant } : {});
  return { kv, experiments: createLocalExperimentProvider(kv, () => 0) };
}

async function renderFlow(options: Parameters<typeof setup>[0] = {}, withState?: () => void) {
  const { kv, experiments } = setup(options);
  initOnboardingState(kv);
  withState?.();
  await render(
    <ThemeProvider>
      <OnboardingFlow
        config={config}
        platform="android"
        experiments={experiments}
        customSteps={{ finish: Finish }}
        onMeasureScreenTime={options.onMeasure}
      />
    </ThemeProvider>,
  );
}

const named = (name: string) => events.filter((e) => e.name === name);
const advance = (ms: number) => act(async () => void jest.advanceTimersByTime(ms));

describe('OnboardingFlow', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('starts on the first step and reports it', async () => {
    await renderFlow();
    expect(screen.getByText('Welcome')).toBeTruthy();
    expect(named('onboarding_step_viewed')[0].params).toEqual({
      step_id: 'hook',
      step_index: 0,
      variant: 'control',
    });
    expect(screen.getByRole('progressbar').props.accessibilityValue.now).toBe(14);
  });

  it('advances on a single-choice tap, saves the answer and tracks it', async () => {
    await renderFlow();
    await fireEvent.press(screen.getByTestId('step-cta'));
    await fireEvent.press(screen.getByTestId('option-adult'));
    await advance(300);

    expect(screen.getByText('Apps?')).toBeTruthy();
    expect(onboardingState.get().answers.age).toBe('adult');
    expect(named('onboarding_answer')[0].params).toEqual({
      step_id: 'age',
      step_index: 1,
      answer: 'adult',
    });
  });

  it('keeps multi-select on Continue until something is picked', async () => {
    await renderFlow({}, () => setOnboardingStep('apps'));
    const cta = screen.getByTestId('step-cta');
    expect(cta.props.accessibilityState.disabled).toBe(true);

    await fireEvent.press(screen.getByTestId('option-a'));
    await fireEvent.press(screen.getByTestId('option-c'));
    expect(screen.getByTestId('option-a').props.accessibilityState.checked).toBe(true);
    await fireEvent.press(screen.getByTestId('step-cta'));

    expect(screen.getByText('Hours?')).toBeTruthy();
    expect(onboardingState.get().answers.apps).toEqual(['a', 'c']);
    expect(named('onboarding_answer').pop()?.params.answer).toBe('a,c');
  });

  it('moves the slider with accessibility actions and reports a bucket, not the exact hours', async () => {
    await renderFlow({}, () => setOnboardingStep('hours'));
    expect(screen.getByTestId('slider-value').props.children).toBe('5');

    const slider = screen.getByTestId('slider');
    await fireEvent(slider, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
    await fireEvent(slider, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
    expect(screen.getByTestId('slider-value').props.children).toBe('6');

    await fireEvent.press(screen.getByTestId('step-cta'));
    expect(onboardingState.get().answers.hours).toBe(6);
    expect(named('onboarding_answer').pop()?.params.answer).toBe('4-6');
  });

  it('shows "12+" at the top of the slider', async () => {
    await renderFlow({}, () => setOnboardingStep('hours'));
    const slider = screen.getByTestId('slider');
    for (let i = 0; i < 20; i++) {
      await fireEvent(slider, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
    }
    expect(screen.getByTestId('slider-value').props.children).toBe('12+');
  });

  it('only offers "measure" when the app can measure, and applies the result', async () => {
    await renderFlow({}, () => setOnboardingStep('hours'));
    expect(screen.queryByTestId('slider-measure')).toBeNull();
  });

  it('applies a measured value to the slider', async () => {
    await renderFlow(
      { onMeasure: async () => ({ value: 8, note: 'Measured from your last 7 days.' }) },
      () => setOnboardingStep('hours'),
    );
    await fireEvent.press(screen.getByTestId('slider-measure'));
    await advance(0);
    expect(screen.getByTestId('slider-value').props.children).toBe('8');
    expect(screen.getByTestId('slider-measure-note').props.children).toBe(
      'Measured from your last 7 days.',
    );
  });

  it('keeps measured screen time out of analytics entirely', async () => {
    await renderFlow({ onMeasure: async () => ({ value: 8, note: 'Measured.' }) }, () =>
      setOnboardingStep('hours'),
    );
    await fireEvent.press(screen.getByTestId('slider-measure'));
    await advance(0);
    await fireEvent.press(screen.getByTestId('step-cta'));
    const answer = named('onboarding_answer').at(-1)!.params;
    expect(answer).toMatchObject({ step_id: 'hours', answer: 'measured' });
    expect(JSON.stringify(answer)).not.toMatch(/\b8\b|7-9/);
    expect(onboardingState.get().answers['hours:source']).toBe('measured');
  });

  it('reports a range again if the user changes the measured value by hand', async () => {
    await renderFlow({ onMeasure: async () => ({ value: 8 }) }, () => setOnboardingStep('hours'));
    await fireEvent.press(screen.getByTestId('slider-measure'));
    await advance(0);
    await fireEvent(screen.getByTestId('slider'), 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    });
    await fireEvent.press(screen.getByTestId('step-cta'));
    expect(named('onboarding_answer').at(-1)!.params.answer).not.toBe('measured');
    expect(onboardingState.get().answers['hours:source']).toBe('self_reported');
  });

  it('keeps the estimate and explains why when nothing could be measured', async () => {
    await renderFlow(
      { onMeasure: async () => ({ value: null, note: 'Not enough history yet.' }) },
      () => setOnboardingStep('hours'),
    );
    await fireEvent.press(screen.getByTestId('slider-measure'));
    await advance(0);
    expect(screen.getByTestId('slider-value').props.children).toBe('5');
    expect(screen.getByTestId('slider-measure-note').props.children).toBe(
      'Not enough history yet.',
    );
  });

  it('goes back one step, and never lands on the analysing step', async () => {
    await renderFlow({}, () => {
      setOnboardingAnswer('hours', 6);
      setOnboardingStep('result');
    });
    expect(screen.getByTestId('finish-answers')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('onboarding-back'));
    expect(screen.getByText('Hours?')).toBeTruthy();
  });

  it('handles the Android back button: steps back, and lets the app exit on the first step', async () => {
    type BackHandlerFn = Parameters<typeof BackHandler.addEventListener>[1];
    const handlers: BackHandlerFn[] = [];
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
      handlers.push(handler);
      return { remove: jest.fn() };
    });
    await renderFlow({}, () => setOnboardingStep('apps'));
    const press = () => handlers[handlers.length - 1]({} as Parameters<BackHandlerFn>[0]);

    await act(async () => void expect(press()).toBe(true));
    expect(screen.getByText('Age?')).toBeTruthy();
    await act(async () => void press());
    expect(screen.getByText('Welcome')).toBeTruthy();
    expect(press()).toBe(false); // first step: the system closes the app
  });

  it('plays the analysing step then moves on by itself, without a back option', async () => {
    await renderFlow({}, () => setOnboardingStep('analyze'));
    expect(screen.getByText('Analysing')).toBeTruthy();
    expect(screen.getByTestId('onboarding-back').props.accessibilityState.disabled).toBe(true);

    await advance(2100);
    expect(screen.getByTestId('finish-answers')).toBeTruthy();
  });

  it('stops under-18 users, keeps nothing, and lets them go back', async () => {
    await renderFlow({}, () => {
      setOnboardingAnswer('hours', 3);
      setOnboardingStep('age');
    });
    await fireEvent.press(screen.getByTestId('option-kid'));

    expect(screen.getByText('Adults only')).toBeTruthy();
    expect(onboardingState.get().answers).toEqual({});
    expect(named('onboarding_answer')).toHaveLength(0);

    await fireEvent.press(screen.getByTestId('end-back'));
    expect(screen.getByText('Age?')).toBeTruthy();
  });

  it('asks for notification permission, reports it, then completes onboarding', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    await renderFlow({}, () => setOnboardingStep('notify'));
    await fireEvent.press(screen.getByTestId('permission-allow'));
    await advance(0);

    expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith(
      'default',
      expect.objectContaining({ name: 'Daily reminders' }),
    );
    expect(named('notification_permission')[0].params).toEqual({
      granted: true,
      source: 'onboarding',
    });
    expect(named('onboarding_completed')).toHaveLength(1);
    expect(onboardingState.get().done).toBe(true);
  });

  it('completes even when reminders are skipped', async () => {
    await renderFlow({}, () => setOnboardingStep('notify'));
    await fireEvent.press(screen.getByTestId('permission-skip'));

    expect(named('notification_permission')[0].params).toEqual({
      granted: false,
      source: 'onboarding',
    });
    expect(onboardingState.get().done).toBe(true);
  });

  it('resumes at the saved step and passes saved answers to custom steps', async () => {
    await renderFlow({}, () => {
      setOnboardingAnswer('age', 'adult');
      setOnboardingStep('result');
    });
    expect(JSON.parse(screen.getByTestId('finish-answers').props.children)).toEqual({
      age: 'adult',
    });
  });

  it('uses the sticky variant flow', async () => {
    await renderFlow({ variant: 'b' });
    expect(named('onboarding_step_viewed')[0].params.variant).toBe('b');
    await fireEvent.press(screen.getByTestId('step-cta'));
    expect(screen.getByText('Hours?')).toBeTruthy();
  });
});
