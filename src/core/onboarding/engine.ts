import { fillTemplate } from '../config/template';
import type {
  AnswerVariants,
  Option,
  OptionLayout,
  SingleSelectStep,
  MultiSelectStep,
  StepConfig,
} from '../config/onboarding';

/** What a slider needs to snap a touch position to a value. */
export type SliderRange = { min: number; max: number; step: number; maxLabel?: string };

/** What "measure it for me" returns: the value (or null) and an optional note to show under the button. */
export type MeasureResult = { value: number | null; note?: string };

/** Companion answer recording where a slider value came from, e.g. "screen_time:source". */
export const sourceKey = (stepId: string): string => `${stepId}:source`;
export const MEASURED = 'measured';

export type AnswerValue = string | string[] | number;
export type Answers = Record<string, AnswerValue>;

/** More than this many options switches to a two-column grid so the step fits without scrolling. */
export const GRID_THRESHOLD = 5;

export function resolveLayout(step: SingleSelectStep | MultiSelectStep): OptionLayout {
  return step.layout ?? (step.options.length > GRID_THRESHOLD ? 'grid' : 'list');
}

export function defaultAnswer(step: StepConfig): AnswerValue | undefined {
  return step.type === 'slider' ? step.defaultValue : undefined;
}

/** Can the user move on from this step with `value`? */
export function canContinue(step: StepConfig, value: AnswerValue | undefined): boolean {
  switch (step.type) {
    case 'single':
    case 'scale':
      return typeof value === 'string' && value.length > 0;
    case 'multi': {
      const count = Array.isArray(value) ? value.length : 0;
      const min = step.minSelect ?? 1;
      return count >= min && (step.maxSelect === undefined || count <= step.maxSelect);
    }
    case 'slider':
      return typeof value === 'number';
    default:
      return true;
  }
}

export function toggleSelection(
  current: string[],
  id: string,
  maxSelect: number | undefined,
): string[] {
  if (current.includes(id)) return current.filter((item) => item !== id);
  if (maxSelect !== undefined && current.length >= maxSelect) return current;
  return [...current, id];
}

export function nextStepId(steps: StepConfig[], id: string): string | null {
  const index = steps.findIndex((step) => step.id === id);
  return index >= 0 && index < steps.length - 1 ? steps[index + 1].id : null;
}

export type PhaseProgress = {
  /** Fill of each segment, 0–1, in flow order. */
  segments: number[];
  /** 0–1 across the whole flow, for screen readers. */
  overall: number;
};

/**
 * Segmented progress for flows that use phases. Null means "show no bar": the current step has no
 * phase while others do. Flows without any phase get a single segment.
 */
export function phaseProgress(steps: StepConfig[], index: number): PhaseProgress | null {
  const overall = steps.length > 0 ? (index + 1) / steps.length : 0;
  const phases = [...new Set(steps.flatMap((s) => (s.phase ? [s.phase] : [])))];
  if (phases.length === 0) return { segments: [overall], overall };
  if (!steps[index]?.phase) return null;
  const segments = phases.map((phase) => {
    const positions = steps.flatMap((s, i) => (s.phase === phase ? [i] : []));
    return positions.filter((i) => i <= index).length / positions.length;
  });
  return { segments, overall };
}

/** The first answer the user gave on a choice step. */
function firstAnswer(answers: Answers, stepId: string): string | undefined {
  const value = answers[stepId];
  return Array.isArray(value) ? value[0] : typeof value === 'string' ? value : undefined;
}

/**
 * Copy for a story or pledge: the variant for the user's answer if there is one, else the default,
 * with `{answer}` filled in from that answer's label.
 */
export function resolveCopy<K extends string>(
  base: Record<K, string>,
  variants: AnswerVariants<K> | undefined,
  steps: Record<string, StepConfig>,
  answers: Answers,
): Record<K, string> {
  const answerId = variants ? firstAnswer(answers, variants.by) : undefined;
  const source = variants ? steps[variants.by] : undefined;
  const label = source && answerId ? findOption(source, answerId)?.label : undefined;
  const override = variants && answerId ? variants.copy[answerId] : undefined;
  const out = { ...base };
  for (const key of Object.keys(base) as K[]) {
    out[key] = fillTemplate(override?.[key] ?? base[key], { answer: label });
  }
  return out;
}

/** "That's 42 hours a week." under a slider. */
export function sliderInsight(
  step: { insight?: { factor: number; template: string } },
  value: number,
): string | null {
  return step.insight
    ? fillTemplate(step.insight.template, {
        value: formatSliderValue(value * step.insight.factor),
      })
    : null;
}

/** Back never lands on the analysing screen (it only plays forward). */
export function previousStepId(steps: StepConfig[], id: string): string | null {
  let index = steps.findIndex((step) => step.id === id) - 1;
  while (index >= 0 && steps[index].type === 'analyzing') index -= 1;
  return index >= 0 ? steps[index].id : null;
}

/** Where to resume. Falls back to the start if the saved step no longer exists in this flow. */
export function resolveStartIndex(steps: StepConfig[], savedStepId: string | null): number {
  if (!savedStepId) return 0;
  const index = steps.findIndex((step) => step.id === savedStepId);
  return index >= 0 ? index : 0;
}

export function sliderLabel(step: SliderRange, value: number): string {
  return value >= step.max && step.maxLabel ? step.maxLabel : formatSliderValue(value);
}

export function formatSliderValue(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export function snapSliderValue(step: SliderRange, ratio: number): number {
  const clamped = Math.min(1, Math.max(0, ratio));
  const steps = Math.round((clamped * (step.max - step.min)) / step.step);
  return Math.min(step.max, Math.max(step.min, step.min + steps * step.step));
}

/**
 * Analytics string for an answer. Multi-select ids are joined; slider values are bucketed when
 * `analyticsBucketSize` is set so exact self-reported screen time is not sent.
 */
export function answerForAnalytics(step: StepConfig, value: AnswerValue): string {
  if (Array.isArray(value)) return value.join(',');
  if (step.type === 'slider' && typeof value === 'number' && step.analyticsBucketSize) {
    const size = step.analyticsBucketSize;
    const bucket = Math.floor((value - step.min) / size);
    const low = step.min + bucket * size;
    const high = Math.min(step.max, low + size - 1);
    return low === high ? String(low) : `${low}-${high}`;
  }
  return String(value);
}

export function findOption(step: StepConfig, id: string): Option | undefined {
  if (step.type === 'single' || step.type === 'multi') return step.options.find((o) => o.id === id);
  if (step.type === 'scale') return step.points.find((o) => o.id === id);
  return undefined;
}
