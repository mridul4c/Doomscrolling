import type { Answers } from '@/core/onboarding';
import { findOption } from '@/core/onboarding';

import { STEP } from '../config/ids';
import { quizConfig } from '../config/quiz';

const MAX_APPS = 2;

/** The user's own words back to them: goal, apps and when, as short labels from the quiz. */
export function builtForLabels(answers: Answers): string[] {
  const labels = (stepId: string, max: number): string[] => {
    const value = answers[stepId];
    const ids = Array.isArray(value) ? value : typeof value === 'string' ? [value] : [];
    return ids
      .slice(0, max)
      .map((id) => findOption(quizConfig.steps[stepId], id)?.label)
      .filter((label): label is string => !!label);
  };
  return [
    ...labels(STEP.goal, 1),
    ...labels(STEP.apps, MAX_APPS),
    ...labels(STEP.scrollWindows, 1),
  ];
}
