import { useCallback, useEffect, useMemo, useState, type ComponentType } from 'react';
import { BackHandler, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  FadeInLeft,
  FadeInRight,
  FadeOutLeft,
  FadeOutRight,
} from 'react-native-reanimated';

import { setUserProperty, track } from '../../analytics';
import {
  resolveFlow,
  type CustomStep,
  type OnboardingConfig,
  type Platform,
  type StepConfig,
} from '../../config/onboarding';
import type { ExperimentProvider } from '../../config/experiments';
import { haptics } from '../../haptics';
import { requestNotificationPermission } from '../../permissions/notifications';
import { useTheme } from '../../theme/theme';
import { Glow } from '../../ui/Glow';
import { Screen } from '../../ui/Screen';
import { Text } from '../../ui/Text';
import {
  answerForAnalytics,
  defaultAnswer,
  findOption,
  MEASURED,
  nextStepId,
  phaseProgress,
  previousStepId,
  resolveCopy,
  resolveStartIndex,
  sourceKey,
  type AnswerValue,
  type Answers,
  type MeasureResult,
} from '../engine';
import {
  completeOnboarding,
  resetOnboarding,
  setOnboardingAnswer,
  setOnboardingStep,
  setOnboardingVariant,
  useOnboardingState,
} from '../state';
import { SegmentedProgress } from './SegmentedProgress';
import { AnalyzingStepView } from './steps/AnalyzingStepView';
import { EndStepView } from './steps/EndStepView';
import { InfoStepView } from './steps/InfoStepView';
import { PermissionStepView } from './steps/PermissionStepView';
import { PledgeStepView } from './steps/PledgeStepView';
import { ScaleStepView } from './steps/ScaleStepView';
import { MultiSelectView, SingleSelectView } from './steps/SelectStepView';
import { SliderStepView } from './steps/SliderStepView';
import { StoryStepView, type VisualProps } from './steps/StoryStepView';

/** Props every product-supplied (`custom`) step receives. */
export type CustomStepProps = {
  step: CustomStep;
  answers: Answers;
  variant: string;
  next: () => void;
  back: () => void;
};

export type OnboardingFlowProps = {
  config: OnboardingConfig;
  platform: Platform;
  experiments: ExperimentProvider;
  /** Registry for `custom` steps, keyed by `step.component`. */
  customSteps: Record<string, ComponentType<CustomStepProps>>;
  /** Pictures for `story` and `permission` steps, keyed by `step.visual`. */
  visuals?: Record<string, ComponentType<VisualProps>>;
  /** Name of the experiment that picks the flow variant. */
  experimentName?: string;
  labels?: { back: string; continue: string };
  /** Measures the user's real daily screen time (hours). Omit it where that is not possible. */
  onMeasureScreenTime?: () => Promise<MeasureResult>;
};

const NO_VISUALS: Record<string, ComponentType<VisualProps>> = {};
const DEFAULT_LABELS = { back: 'Back', continue: 'Continue' };
const SELECT_ADVANCE_DELAY_MS = 180;

export function OnboardingFlow({
  config,
  platform,
  experiments,
  customSteps,
  visuals = NO_VISUALS,
  experimentName = 'onboarding',
  labels = DEFAULT_LABELS,
  onMeasureScreenTime,
}: OnboardingFlowProps) {
  const { motion, spacing } = useTheme();
  const state = useOnboardingState();

  // Sticky variant: assigned once, then read back from storage.
  const [variant] = useState(
    () => state.variant ?? experiments.getVariant(experimentName, Object.keys(config.flows)),
  );
  const steps = useMemo(
    () => resolveFlow(config, variant, { platform }),
    [config, variant, platform],
  );

  const [index, setIndex] = useState(() => resolveStartIndex(steps, state.stepId));
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const [ended, setEnded] = useState<{ title: string; body: string } | null>(null);
  const [drafts, setDrafts] = useState<Answers>({});
  /** Slider values that came from the phone, by step. */
  const [measured, setMeasured] = useState<Record<string, number>>({});

  const step: StepConfig | undefined = steps[index];

  /** What the user is looking at: unsaved edits, else the saved answer, else the step default. */
  const draft: AnswerValue | undefined = step
    ? (drafts[step.id] ?? state.answers[step.id] ?? defaultAnswer(step))
    : undefined;
  const setDraft = useCallback(
    (value: AnswerValue) => {
      if (step) setDrafts((prev) => ({ ...prev, [step.id]: value }));
    },
    [step],
  );

  useEffect(() => {
    if (state.variant !== variant) setOnboardingVariant(variant);
    setUserProperty('onboarding_variant', variant);
    // Only on mount: the variant is sticky.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!step) return;
    track('onboarding_step_viewed', { step_id: step.id, step_index: index, variant });
    setOnboardingStep(step.id);
    // Re-run only when the visible step changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step?.id]);

  const goTo = useCallback(
    (id: string, dir: 'forward' | 'back') => {
      const target = steps.findIndex((s) => s.id === id);
      if (target < 0) return;
      setDirection(dir);
      setIndex(target);
    },
    [steps],
  );

  const finish = useCallback(() => {
    const { startedAt } = state;
    track('onboarding_completed', {
      variant,
      ...(startedAt ? { duration_s: Math.round((Date.now() - startedAt) / 1000) } : {}),
    });
    completeOnboarding();
  }, [state, variant]);

  const next = useCallback(() => {
    if (!step) return;
    const id = nextStepId(steps, step.id);
    if (id) goTo(id, 'forward');
    else finish();
  }, [step, steps, goTo, finish]);

  const back = useCallback(() => {
    if (ended) {
      setEnded(null);
      return true;
    }
    if (!step || step.type === 'analyzing') return step?.type === 'analyzing';
    const id = previousStepId(steps, step.id);
    if (!id) return false;
    haptics.light();
    goTo(id, 'back');
    return true;
  }, [ended, step, steps, goTo]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', back);
    return () => subscription.remove();
  }, [back]);

  const commit = useCallback(
    (value: AnswerValue) => {
      if (!step) return;
      setOnboardingAnswer(step.id, value);
      // Real screen time stays on the phone: analytics only learns that it was measured.
      const isMeasured = step.type === 'slider' && measured[step.id] === value;
      if (step.type === 'slider') {
        setOnboardingAnswer(sourceKey(step.id), isMeasured ? MEASURED : 'self_reported');
      }
      track('onboarding_answer', {
        step_id: step.id,
        step_index: index,
        answer: isMeasured ? MEASURED : answerForAnalytics(step, value),
      });
    },
    [step, index, measured],
  );

  /** Single-choice answers advance on tap; an `endsFlow` option stops the flow instead. */
  const choose = useCallback(
    (optionId: string) => {
      if (!step) return;
      haptics.select();
      const option = findOption(step, optionId);
      if (option?.endsFlow) {
        resetOnboarding(); // nothing about this user is kept
        setDrafts({});
        setEnded(option.endsFlow);
        return;
      }
      setDraft(optionId);
      commit(optionId);
      setTimeout(next, SELECT_ADVANCE_DELAY_MS);
    },
    [step, commit, next, setDraft],
  );

  const continueFromDraft = useCallback(() => {
    if (draft === undefined) return;
    haptics.light();
    commit(draft);
    next();
  }, [draft, commit, next]);

  const allowNotifications = useCallback(
    async (channelName: string) => {
      const granted = await requestNotificationPermission(channelName).catch(() => false);
      track('notification_permission', { granted, source: 'onboarding' });
      next();
    },
    [next],
  );

  if (!step) return null;

  const enter = direction === 'forward' ? FadeInRight : FadeInLeft;
  const exit = direction === 'forward' ? FadeOutLeft : FadeOutRight;
  const canGoBack = !ended && step.type !== 'analyzing' && previousStepId(steps, step.id) !== null;
  const progress = ended ? null : phaseProgress(steps, index);

  const renderStep = () => {
    if (ended) {
      return (
        <EndStepView
          title={ended.title}
          body={ended.body}
          backLabel={labels.back}
          onBack={() => setEnded(null)}
        />
      );
    }
    switch (step.type) {
      case 'info':
        return (
          <InfoStepView
            step={step}
            onContinue={() => {
              haptics.light();
              next();
            }}
          />
        );
      case 'single':
        return (
          <SingleSelectView
            step={step}
            value={typeof draft === 'string' ? draft : undefined}
            onSelect={choose}
          />
        );
      case 'scale':
        return (
          <ScaleStepView
            step={step}
            value={typeof draft === 'string' ? draft : undefined}
            onSelect={choose}
          />
        );
      case 'multi':
        return (
          <MultiSelectView
            step={step}
            value={Array.isArray(draft) ? draft : []}
            onChange={(value) => {
              haptics.select();
              setDraft(value);
            }}
            onContinue={continueFromDraft}
            continueLabel={labels.continue}
          />
        );
      case 'slider':
        return (
          <SliderStepView
            step={step}
            value={typeof draft === 'number' ? draft : step.defaultValue}
            onChange={setDraft}
            onContinue={continueFromDraft}
            continueLabel={labels.continue}
            onMeasure={onMeasureScreenTime}
            onMeasured={(value) => setMeasured((prev) => ({ ...prev, [step.id]: value }))}
          />
        );
      case 'analyzing':
        return <AnalyzingStepView step={step} onDone={next} />;
      case 'permission':
        return (
          <PermissionStepView
            step={step}
            Visual={step.visual ? visuals[step.visual] : undefined}
            answers={state.answers}
            onAllow={() => allowNotifications(step.channelName ?? step.title)}
            onSkip={() => {
              track('notification_permission', { granted: false, source: 'onboarding' });
              next();
            }}
          />
        );
      case 'story': {
        const text = resolveCopy(
          { title: step.title, body: step.body },
          step.variants,
          config.steps,
          state.answers,
        );
        return (
          <StoryStepView
            title={text.title}
            body={text.body}
            cta={step.cta}
            Visual={step.visual ? visuals[step.visual] : undefined}
            answers={state.answers}
            onContinue={() => {
              haptics.light();
              next();
            }}
          />
        );
      }
      case 'pledge': {
        const text = resolveCopy(
          { title: step.title, pledge: step.pledge },
          step.variants,
          config.steps,
          state.answers,
        );
        return (
          <PledgeStepView
            step={step}
            title={text.title}
            pledge={text.pledge}
            onDone={(method) => {
              track('pledge_made', { step_id: step.id, method });
              next();
            }}
          />
        );
      }
      case 'custom': {
        const Custom = customSteps[step.component];
        if (!Custom) {
          return <Text color="danger">{`No renderer for custom step "${step.component}"`}</Text>;
        }
        return (
          <Custom step={step} answers={state.answers} variant={variant} next={next} back={back} />
        );
      }
    }
  };

  return (
    <Screen background={<Glow tone={step.tone} />}>
      <View style={[styles.header, { gap: spacing.md }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={labels.back}
          accessibilityState={{ disabled: !canGoBack }}
          disabled={!canGoBack}
          onPress={() => back()}
          hitSlop={8}
          testID="onboarding-back"
          style={[styles.back, { opacity: canGoBack ? 1 : 0 }]}
        >
          <Text variant="heading">‹</Text>
        </Pressable>
        {progress ? <SegmentedProgress progress={progress} /> : <View style={styles.body} />}
        <View style={styles.back} />
      </View>
      <View style={styles.body}>
        <Animated.View
          key={`${step.id}:${ended ? 'end' : 'step'}`}
          entering={enter.duration(motion.base)}
          exiting={exit.duration(motion.fast)}
          style={StyleSheet.absoluteFill}
        >
          {renderStep()}
        </Animated.View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', height: 56 },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1 },
});
