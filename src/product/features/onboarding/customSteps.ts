import type { ComponentType } from 'react';

import type { CustomStepProps } from '@/core/onboarding';

import { PlanPreviewStep } from './PlanPreviewStep';
import { ResultStep } from './ResultStep';
import { ShareResultStep } from './ShareResultStep';

/** Keys match `component` in the quiz config. */
export const customSteps: Record<string, ComponentType<CustomStepProps>> = {
  result: ResultStep,
  share_result: ShareResultStep,
  plan_preview: PlanPreviewStep,
};
