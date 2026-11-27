import type {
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
