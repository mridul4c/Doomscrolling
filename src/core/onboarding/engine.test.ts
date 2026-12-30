import type { SliderStep, StepConfig } from '../config/onboarding';
import {
  answerForAnalytics,
  canContinue,
  defaultAnswer,
  formatSliderValue,
  nextStepId,
  phaseProgress,
  previousStepId,
  resolveCopy,
  resolveLayout,
  resolveStartIndex,
  sliderInsight,
  sliderLabel,
  snapSliderValue,
  toggleSelection,
} from './engine';

const opts = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `o${i}`, label: `O${i}` }));

const slider: SliderStep = {
  id: 's',
  type: 'slider',
  title: 'T',
  min: 1,
  max: 12,
  step: 0.5,
  defaultValue: 5,
  unit: 'h',
  maxLabel: '12+',
  analyticsBucketSize: 3,
};

const steps: StepConfig[] = [
  { id: 'a', type: 'info', title: 'A', cta: 'Go' },
  { id: 'b', type: 'single', title: 'B', options: opts(2) },
  { id: 'c', type: 'analyzing', title: 'C', checklist: ['x'], durationMs: 1000 },
  { id: 'd', type: 'custom', component: 'd' },
];

describe('canContinue', () => {
  it('needs a chosen option for single and scale', () => {
    const single = steps[1];
    expect(canContinue(single, undefined)).toBe(false);
    expect(canContinue(single, 'o1')).toBe(true);
  });

  it('enforces multi-select bounds (default minimum 1)', () => {
    const multi: StepConfig = {
      id: 'm',
      type: 'multi',
      title: 'M',
      options: opts(3),
      maxSelect: 2,
    };
    expect(canContinue(multi, [])).toBe(false);
    expect(canContinue(multi, ['o0'])).toBe(true);
    expect(canContinue(multi, ['o0', 'o1', 'o2'])).toBe(false);
  });

  it('always allows sliders with a value and non-question steps', () => {
    expect(canContinue(slider, 5)).toBe(true);
    expect(canContinue(slider, undefined)).toBe(false);
    expect(canContinue(steps[0], undefined)).toBe(true);
  });
});

describe('toggleSelection', () => {
  it('adds, removes and respects maxSelect', () => {
    expect(toggleSelection([], 'a', 2)).toEqual(['a']);
    expect(toggleSelection(['a'], 'a', 2)).toEqual([]);
    expect(toggleSelection(['a', 'b'], 'c', 2)).toEqual(['a', 'b']);
    expect(toggleSelection(['a', 'b'], 'c', undefined)).toEqual(['a', 'b', 'c']);
  });
});

describe('navigation', () => {
  it('finds next and previous, skipping the analysing step going back', () => {
    expect(nextStepId(steps, 'a')).toBe('b');
    expect(nextStepId(steps, 'd')).toBeNull();
    expect(nextStepId(steps, 'ghost')).toBeNull();
    expect(previousStepId(steps, 'd')).toBe('b');
    expect(previousStepId(steps, 'a')).toBeNull();
  });

  it('resumes at a saved step or falls back to the start', () => {
    expect(resolveStartIndex(steps, 'b')).toBe(1);
    expect(resolveStartIndex(steps, 'removed')).toBe(0);
    expect(resolveStartIndex(steps, null)).toBe(0);
  });
});

describe('layout', () => {
  it('uses a grid above 5 options unless configured', () => {
    const base = { id: 'x', type: 'single', title: 'X' } as const;
    expect(resolveLayout({ ...base, options: opts(5) })).toBe('list');
    expect(resolveLayout({ ...base, options: opts(6) })).toBe('grid');
    expect(resolveLayout({ ...base, options: opts(6), layout: 'list' })).toBe('list');
  });
});

describe('slider helpers', () => {
  it('defaults to the configured value', () => {
    expect(defaultAnswer(slider)).toBe(5);
    expect(defaultAnswer(steps[1])).toBeUndefined();
  });

  it('snaps a 0..1 ratio to the step grid and clamps', () => {
    expect(snapSliderValue(slider, 0)).toBe(1);
    expect(snapSliderValue(slider, 1)).toBe(12);
    expect(snapSliderValue(slider, -3)).toBe(1);
    expect(snapSliderValue(slider, 9)).toBe(12);
    expect(snapSliderValue(slider, 0.5)).toBe(6.5);
  });

  it('labels the top of the range with maxLabel and formats halves', () => {
    expect(sliderLabel(slider, 12)).toBe('12+');
    expect(sliderLabel(slider, 7)).toBe('7');
    expect(formatSliderValue(7.5)).toBe('7.5');
  });
});

describe('answerForAnalytics', () => {
  it('joins multi-select ids', () => {
    expect(answerForAnalytics(steps[1], ['a', 'b'])).toBe('a,b');
  });

  it('buckets slider answers so exact screen time is never sent', () => {
    expect(answerForAnalytics(slider, 1)).toBe('1-3');
    expect(answerForAnalytics(slider, 3.5)).toBe('1-3');
    expect(answerForAnalytics(slider, 4)).toBe('4-6');
    expect(answerForAnalytics(slider, 12)).toBe('10-12');
  });

  it('passes plain values through', () => {
    expect(answerForAnalytics(steps[1], 'o1')).toBe('o1');
    expect(answerForAnalytics({ ...slider, analyticsBucketSize: undefined }, 6.5)).toBe('6.5');
  });
});

describe('phaseProgress', () => {
  const q = (id: string, phase?: string): StepConfig => ({
    id,
    type: 'info',
    title: id,
    cta: 'Go',
    phase,
  });
  const steps = [q('hook'), q('a1', 'a'), q('a2', 'a'), q('story'), q('b1', 'b'), q('end')];

  it('fills one segment per phase as its steps go by', () => {
    expect(phaseProgress(steps, 1)?.segments).toEqual([0.5, 0]);
    expect(phaseProgress(steps, 2)?.segments).toEqual([1, 0]);
    expect(phaseProgress(steps, 4)?.segments).toEqual([1, 1]);
  });

  it('hides the bar on steps without a phase', () => {
    for (const index of [0, 3, 5]) expect(phaseProgress(steps, index)).toBeNull();
  });

  it('is a single bar in a flow that uses no phases', () => {
    const plain = [q('x'), q('y')];
    expect(phaseProgress(plain, 0)).toEqual({ segments: [0.5], overall: 0.5 });
    expect(phaseProgress(plain, 1)).toEqual({ segments: [1], overall: 1 });
  });
});

describe('resolveCopy', () => {
  const steps: Record<string, StepConfig> = {
    apps: {
      id: 'apps',
      type: 'multi',
      title: 'Apps',
      options: [
        { id: 'one', label: 'App One' },
        { id: 'two', label: 'App Two' },
      ],
    },
  };
  const base = { title: 'Default', body: '{answer} never ends.' };
  const variants = { by: 'apps', copy: { two: { title: 'Two!' } } };

  it('fills in the label of the first answer', () => {
    expect(resolveCopy(base, variants, steps, { apps: ['one', 'two'] })).toEqual({
      title: 'Default',
      body: 'App One never ends.',
    });
  });

  it('overrides only the parts the variant gives', () => {
    expect(resolveCopy(base, variants, steps, { apps: ['two'] })).toEqual({
      title: 'Two!',
      body: 'App Two never ends.',
    });
  });

  it('uses the default when there are no variants', () => {
    expect(resolveCopy({ title: 'T' }, undefined, steps, {})).toEqual({ title: 'T' });
  });
});

describe('sliderInsight', () => {
  it('answers back with the value scaled up', () => {
    expect(sliderInsight({ insight: { factor: 7, template: '{value} a week' } }, 5.5)).toBe(
      '38.5 a week',
    );
    expect(sliderInsight({}, 5)).toBeNull();
  });
});
