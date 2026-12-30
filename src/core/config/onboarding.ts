/**
 * Config-driven onboarding. Step *definitions* are keyed by id; *flows* are ordered lists of
 * ids, so steps can be reordered, removed or A/B tested by editing config only.
 */

export type Platform = 'android' | 'ios';

type StepBase = {
  id: string;
  /** Only show on these platforms (e.g. usage-stats steps are Android-only). */
  platforms?: Platform[];
  /**
   * Progress segment this step belongs to. Steps with the same phase fill one segment; a step with
   * no phase in a flow that uses phases is a "moment" (a story, the result) and hides the bar.
   */
  phase?: string;
  /** Background mood. `danger` is for showing a loss, `accent` (default) for everything else. */
  tone?: 'accent' | 'danger';
};

/** Swaps copy depending on what the user answered on step `by`. Unlisted answers use the default. */
export type AnswerVariants<K extends string> = {
  by: string;
  copy: Record<string, Partial<Record<K, string>>>;
};

export type Option = {
  id: string;
  label: string;
  emoji?: string;
  /** Choosing this option stops the flow and shows a message (e.g. an age gate). */
  endsFlow?: { title: string; body: string };
};

/** `grid` shows two columns (used automatically for more than 5 options so a step fits a 5.5" phone). */
export type OptionLayout = 'list' | 'grid';

export type InfoStep = StepBase & { type: 'info'; title: string; body?: string; cta: string };
export type SingleSelectStep = StepBase & {
  type: 'single';
  title: string;
  subtitle?: string;
  options: Option[];
  layout?: OptionLayout;
};
export type MultiSelectStep = StepBase & {
  type: 'multi';
  title: string;
  subtitle?: string;
  options: Option[];
  layout?: OptionLayout;
  minSelect?: number;
  maxSelect?: number;
};
export type SliderStep = StepBase & {
  type: 'slider';
  title: string;
  subtitle?: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  unit: string;
  /** Label shown at the top of the range, e.g. "12+". */
  maxLabel?: string;
  /** Shows a "measure it for me" button when the app provides a measuring handler. */
  measureLabel?: string;
  /** Live feedback under the slider: `template` with `{value}` = the current value × `factor`. */
  insight?: { factor: number; template: string };
  /** Analytics only: report the answer as a range of this width instead of the exact value. */
  analyticsBucketSize?: number;
};
export type ScaleStep = StepBase & {
  type: 'scale';
  title: string;
  subtitle?: string;
  points: Option[];
};
export type AnalyzingStep = StepBase & {
  type: 'analyzing';
  title: string;
  checklist: string[];
  durationMs: number;
};
export type PermissionStep = StepBase & {
  type: 'permission';
  permission: 'notifications' | 'usage_access';
  title: string;
  body: string;
  allowLabel: string;
  skipLabel: string;
  /** Android notification channel name (needed before the Android 13+ permission prompt). */
  channelName?: string;
  /** Key into the flow's `visuals` registry, shown instead of the default bell. */
  visual?: string;
};
/** A short message between questions. `{answer}` is the label of the user's (first) answer to `variants.by`. */
export type StoryStep = StepBase & {
  type: 'story';
  title: string;
  body: string;
  cta: string;
  /** Key into the flow's `visuals` registry. */
  visual?: string;
  variants?: AnswerVariants<'title' | 'body'>;
};
/** Press and hold to make a promise to yourself. A tap alternative is always available. */
export type PledgeStep = StepBase & {
  type: 'pledge';
  title: string;
  pledge: string;
  variants?: AnswerVariants<'title' | 'pledge'>;
  holdLabel: string;
  holdingLabel: string;
  doneLabel: string;
  /** For anyone who cannot press and hold. */
  tapLabel: string;
  holdMs: number;
};
/** Product-specific screen, looked up in the step registry by `component`. */
export type CustomStep = StepBase & { type: 'custom'; component: string };

export type StepConfig =
  | InfoStep
  | SingleSelectStep
  | MultiSelectStep
  | SliderStep
  | ScaleStep
  | AnalyzingStep
  | PermissionStep
  | StoryStep
  | PledgeStep
  | CustomStep;

export type OnboardingConfig = {
  steps: Record<string, StepConfig>;
  /** Must include a `control` flow. */
  flows: Record<string, string[]>;
};

export const CONTROL_FLOW = 'control';

/** Ordered steps for a variant (falls back to control), minus steps hidden on this platform. */
export function resolveFlow(
  config: OnboardingConfig,
  variant: string,
  context: { platform: Platform },
): StepConfig[] {
  const ids = config.flows[variant] ?? config.flows[CONTROL_FLOW] ?? [];
  const steps: StepConfig[] = [];
  for (const id of ids) {
    const step = config.steps[id];
    if (!step) continue;
    if (step.platforms && !step.platforms.includes(context.platform)) continue;
    steps.push(step);
  }
  return steps;
}

/** Returns a list of human-readable problems; empty means the config is sound. */
export function validateOnboardingConfig(config: OnboardingConfig): string[] {
  const errors: string[] = [];
  const err = (message: string) => errors.push(message);

  for (const [key, step] of Object.entries(config.steps)) {
    if (step.id !== key) err(`step "${key}" has mismatched id "${step.id}"`);
    if ('title' in step && !step.title.trim()) err(`step "${key}" has an empty title`);

    const checkOptions = (options: Option[], min: number) => {
      if (options.length < min) err(`step "${key}" needs at least ${min} options`);
      const ids = new Set<string>();
      for (const option of options) {
        if (!option.label.trim()) err(`step "${key}" option "${option.id}" has no label`);
        if (ids.has(option.id)) err(`step "${key}" has duplicate option id "${option.id}"`);
        ids.add(option.id);
      }
    };

    switch (step.type) {
      case 'single':
        checkOptions(step.options, 2);
        break;
      case 'multi':
        checkOptions(step.options, 2);
        if (
          step.minSelect !== undefined &&
          step.maxSelect !== undefined &&
          step.minSelect > step.maxSelect
        )
          err(`step "${key}" has minSelect > maxSelect`);
        break;
      case 'scale':
        checkOptions(step.points, 2);
        break;
      case 'slider':
        if (!(step.min < step.max)) err(`step "${key}" slider needs min < max`);
        if (step.step <= 0) err(`step "${key}" slider step must be positive`);
        if (step.defaultValue < step.min || step.defaultValue > step.max)
          err(`step "${key}" slider default is outside its range`);
        break;
      case 'analyzing':
        if (step.checklist.length === 0) err(`step "${key}" has an empty checklist`);
        if (step.durationMs <= 0) err(`step "${key}" needs a positive duration`);
        break;
      case 'custom':
        if (!step.component.trim()) err(`step "${key}" has no component`);
        break;
      case 'story':
      case 'pledge': {
        if (step.type === 'pledge' && step.holdMs <= 0)
          err(`step "${key}" needs a positive hold time`);
        if (!step.variants) break;
        const source = config.steps[step.variants.by];
        const options =
          source?.type === 'single' || source?.type === 'multi'
            ? source.options
            : source?.type === 'scale'
              ? source.points
              : null;
        if (!options) {
          err(`step "${key}" varies by "${step.variants.by}", which is not a choice step`);
          break;
        }
        for (const id of Object.keys(step.variants.copy)) {
          if (!options.some((o) => o.id === id))
            err(`step "${key}" has copy for unknown answer "${id}"`);
        }
        break;
      }
      default:
        break;
    }
  }

  if (!config.flows[CONTROL_FLOW]) err(`missing "${CONTROL_FLOW}" flow`);
  for (const [flow, ids] of Object.entries(config.flows)) {
    const seen = new Set<string>();
    for (const id of ids) {
      if (!config.steps[id]) err(`flow "${flow}" references unknown step "${id}"`);
      if (seen.has(id)) err(`flow "${flow}" lists step "${id}" twice`);
      seen.add(id);
    }
  }
  return errors;
}
