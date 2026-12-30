import type { ComponentType } from 'react';

import type { CustomStepProps } from '@/core/onboarding';

import { HookStep } from './HookStep';
import { PlanPreviewStep } from './PlanPreviewStep';
import { ResultStep } from './ResultStep';
import { WinBackStep } from './WinBackStep';

/** Keys match `component` in the quiz config. */
export const customSteps: Record<string, ComponentType<CustomStepProps>> = {
  hook: HookStep,
  result: ResultStep,
  win_back: WinBackStep,
  plan_preview: PlanPreviewStep,
};
