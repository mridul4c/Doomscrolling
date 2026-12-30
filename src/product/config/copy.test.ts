import { findCopyViolations } from '@/core/config';

import { brand } from './brand';
import { AGE_MIDPOINTS, GOAL_EQUIVALENTS } from './calc';
import { copy } from './copy';
import { appCopy } from './appCopy';
import { APP_NAMES, planSlots, TIME_BACK_STEPS } from './planTasks';
import { quizConfig } from './quiz';
import { planPreviewCopy, resultCopy, winBackCopy } from './resultCopy';
import { shareCopy } from './shareCopy';
import { errorCopy } from './errorCopy';
import { legalDocuments } from './legal';
import { hookCopy, methodCopy, reminderPreviewCopy } from './onboardingCopy';
import { paywallCopy, paywallHeadlines, paywallRecap } from './paywallCopy';
import { REMINDER_CHANNELS } from './reminders';
import { reminderCopy } from './reminderCopy';
import { settingsCopy } from './settingsCopy';
import { usageCopy } from './usageCopy';
import { welcomeCopy } from './welcomeCopy';

// Add every product config module here as it lands (paywall copy, notifications, store text).
const copySources = {
  brand,
  copy,
  quizConfig,
  resultCopy,
  winBackCopy,
  hookCopy,
  methodCopy,
  reminderPreviewCopy,
  paywallCopy,
  paywallHeadlines,
  paywallRecap,
  welcomeCopy,
  errorCopy,
  planPreviewCopy,
  shareCopy,
  appCopy,
  usageCopy,
  reminderCopy,
  REMINDER_CHANNELS,
  settingsCopy,
  legalDocuments,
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
