import {
  resolveFlow,
  validateOnboardingConfig,
  type OnboardingConfig,
  type StepConfig,
} from './onboarding';

const hook: StepConfig = { id: 'hook', type: 'info', title: 'Hi', cta: 'Start' };
const age: StepConfig = {
  id: 'age',
  type: 'single',
  title: 'Age?',
  options: [
    { id: 'a', label: 'A' },
    { id: 'b', label: 'B' },
  ],
};
const usage: StepConfig = {
  id: 'usage',
  type: 'permission',
  permission: 'usage_access',
  title: 'Usage',
  body: 'Body',
  allowLabel: 'Allow',
  skipLabel: 'Skip',
  platforms: ['android'],
};

function config(overrides: Partial<OnboardingConfig> = {}): OnboardingConfig {
  return {
    steps: { hook, age, usage },
    flows: { control: ['hook', 'age', 'usage'], b: ['age', 'hook'] },
    ...overrides,
  };
}

describe('validateOnboardingConfig', () => {
  it('accepts a sound config', () => {
    expect(validateOnboardingConfig(config())).toEqual([]);
  });

  it('flags missing control flow, unknown ids and duplicates', () => {
    const errors = validateOnboardingConfig(config({ flows: { b: ['hook', 'hook', 'ghost'] } }));
    expect(errors).toEqual(
      expect.arrayContaining([
        'missing "control" flow',
        'flow "b" lists step "hook" twice',
        'flow "b" references unknown step "ghost"',
      ]),
    );
  });

  it('flags mismatched ids and duplicate or missing options', () => {
    const errors = validateOnboardingConfig(
      config({
        steps: {
          hook,
          age: {
            ...age,
            id: 'other',
            type: 'single',
            options: [
              { id: 'a', label: 'A' },
              { id: 'a', label: '' },
            ],
          } as StepConfig,
        },
      }),
    );
    expect(errors).toEqual(
      expect.arrayContaining([
        'step "age" has mismatched id "other"',
        'step "age" has duplicate option id "a"',
        'step "age" option "a" has no label',
      ]),
    );
  });

  it('flags a slider default outside its range', () => {
    const errors = validateOnboardingConfig(
      config({
        steps: {
          s: {
            id: 's',
            type: 'slider',
            title: 'T',
            min: 1,
            max: 12,
            step: 1,
            defaultValue: 20,
            unit: 'h',
          },
        },
        flows: { control: ['s'] },
      }),
    );
    expect(errors).toContain('step "s" slider default is outside its range');
  });
});

describe('resolveFlow', () => {
  it('orders steps by the chosen flow', () => {
    expect(resolveFlow(config(), 'b', { platform: 'android' }).map((s) => s.id)).toEqual([
      'age',
      'hook',
    ]);
  });

  it('falls back to control for unknown variants', () => {
    expect(resolveFlow(config(), 'nope', { platform: 'android' }).map((s) => s.id)).toEqual([
      'hook',
      'age',
      'usage',
    ]);
  });

  it('hides steps that are not for this platform', () => {
    expect(resolveFlow(config(), 'control', { platform: 'ios' }).map((s) => s.id)).toEqual([
      'hook',
      'age',
    ]);
  });
});

describe('story and pledge validation', () => {
  const choice = {
    id: 'q',
    type: 'single' as const,
    title: 'Q',
    options: [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B' },
    ],
  };
  const story = { id: 's', type: 'story' as const, title: 'T', body: 'B', cta: 'Go' };
  const check = (variants: { by: string; copy: Record<string, object> }) =>
    validateOnboardingConfig({
      steps: { q: choice, s: { ...story, variants } },
      flows: { control: ['q', 's'] },
    });

  it('accepts copy keyed by real answers', () => {
    expect(check({ by: 'q', copy: { a: { title: 'For A' } } })).toEqual([]);
  });

  it('catches copy for an answer that does not exist, or a step that is not a question', () => {
    expect(check({ by: 'q', copy: { typo: {} } })[0]).toMatch(/unknown answer "typo"/);
    expect(check({ by: 'nope', copy: {} })[0]).toMatch(/not a choice step/);
  });
});
