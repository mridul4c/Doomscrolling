import { findCopyViolations } from '@/core/config';

import { brand } from './brand';
import { AGE_MIDPOINTS, GOAL_EQUIVALENTS } from './calc';
import { copy } from './copy';
import { APP_NAMES, planSlots, TIME_BACK_STEPS } from './planTasks';
import { quizConfig } from './quiz';
import { planPreviewCopy, resultCopy } from './resultCopy';

// Add every product config module here as it lands (paywall copy, notifications, store text).
const copySources = {
  brand,
  copy,
  quizConfig,
  resultCopy,
  planPreviewCopy,
  planSlots,
  APP_NAMES,
  TIME_BACK_STEPS,
  GOAL_EQUIVALENTS,
  AGE_MIDPOINTS,
};

describe('product copy', () => {
  it('contains no medical or diagnostic language', () => {
    expect(findCopyViolations(copySources)).toEqual([]);
  });
});
