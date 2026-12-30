/** Stable ids for every quiz answer. Labels live in quiz.ts; logic keys off these ids. */
export const AGE_RANGES = [
  'under_18',
  '18_24',
  '25_34',
  '35_44',
  '45_54',
  '55_64',
  '65_plus',
] as const;
export type AgeRangeId = (typeof AGE_RANGES)[number];
export type AdultAgeRangeId = Exclude<AgeRangeId, 'under_18'>;

export const SCROLL_WINDOWS = ['morning_bed', 'work_breaks', 'evening', 'late_night'] as const;
export type ScrollWindowId = (typeof SCROLL_WINDOWS)[number];

export const APPS = [
  'instagram',
  'youtube',
  'tiktok_reels',
  'x',
  'reddit',
  'games',
  'other',
] as const;
export type AppId = (typeof APPS)[number];

export const FEELINGS = ['good', 'okay', 'flat', 'drained', 'regretful'] as const;
export type FeelingId = (typeof FEELINGS)[number];

export const TIME_BACK = [
  'fitness',
  'learning',
  'family',
  'side_project',
  'sleep',
  'reading',
] as const;
export type TimeBackId = (typeof TIME_BACK)[number];

export const GOALS = ['cut_scrolling', 'sleep_better', 'focus', 'be_present'] as const;
export type GoalId = (typeof GOALS)[number];

export const PAST_ATTEMPTS = ['never', 'app_limits', 'deleted_apps', 'slipped_back'] as const;
export type PastAttemptId = (typeof PAST_ATTEMPTS)[number];

export const COMMITMENTS = ['casual', 'serious', 'all_in'] as const;
export type CommitmentId = (typeof COMMITMENTS)[number];

/** Step ids in quiz.ts. */
export const STEP = {
  hook: 'hook',
  age: 'age',
  screenTime: 'screen_time',
  scrollWindows: 'scroll_windows',
  apps: 'apps',
  feeling: 'feeling',
  timeBack: 'time_back',
  goal: 'goal',
  pastAttempts: 'past_attempts',
  commitment: 'commitment',
  storyFeed: 'story_feed',
  storyPlan: 'story_plan',
  analyzing: 'analyzing',
  result: 'result',
  winBack: 'win_back',
  planPreview: 'plan_preview',
  pledge: 'pledge',
  notifications: 'notifications',
} as const;
