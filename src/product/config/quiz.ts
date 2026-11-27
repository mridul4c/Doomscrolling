import type { OnboardingConfig } from '@/core/config';

import { SCREEN_TIME_SLIDER } from './calc';
import { STEP } from './ids';

/**
 * The quiz. Step definitions are keyed by id; `flows` are ordered lists of ids, so steps can be
 * reordered, removed or A/B tested here without touching code. Add a flow (e.g. `b`) to test it.
 *
 * Funnel order (the paywall is the (paywall) route that follows `notifications`).
 */
export const quizConfig: OnboardingConfig = {
  steps: {
    [STEP.hook]: {
      id: STEP.hook,
      type: 'info',
      title: 'Your phone is taking more than you think.',
      body: 'Answer a few quick questions. See what it really costs you, then take it back.',
      cta: 'Start',
    },
    [STEP.age]: {
      id: STEP.age,
      type: 'single',
      title: 'How old are you?',
      subtitle: 'We use this to estimate your remaining years.',
      options: [
        {
          id: 'under_18',
          label: 'Under 18',
          endsFlow: {
            title: 'QuitScroll is for adults',
            body: 'You need to be 18 or older to use QuitScroll. We keep nothing from this screen.',
          },
        },
        { id: '18_24', label: '18–24' },
        { id: '25_34', label: '25–34' },
        { id: '35_44', label: '35–44' },
        { id: '45_54', label: '45–54' },
        { id: '55_64', label: '55–64' },
        { id: '65_plus', label: '65+' },
      ],
    },
    [STEP.screenTime]: {
      id: STEP.screenTime,
      type: 'slider',
      title: 'How many hours a day are you on your phone?',
      subtitle: 'Your honest best guess.',
      ...SCREEN_TIME_SLIDER,
      unit: 'h',
      maxLabel: '12+',
      measureLabel: 'Check my real number',
      analyticsBucketSize: 3,
    },
    [STEP.scrollWindows]: {
      id: STEP.scrollWindows,
      type: 'multi',
      title: 'When do you scroll the most?',
      subtitle: 'Pick all that apply.',
      options: [
        { id: 'morning_bed', label: 'Morning, in bed', emoji: '🛏️' },
        { id: 'work_breaks', label: 'Work or study breaks', emoji: '💼' },
        { id: 'evening', label: 'Evenings', emoji: '🌆' },
        { id: 'late_night', label: 'Late at night', emoji: '🌙' },
      ],
    },
    [STEP.apps]: {
      id: STEP.apps,
      type: 'multi',
      title: 'Which apps pull you in?',
      subtitle: 'Pick all that apply.',
      options: [
        { id: 'instagram', label: 'Instagram', emoji: '📸' },
        { id: 'youtube', label: 'YouTube', emoji: '▶️' },
        { id: 'tiktok_reels', label: 'TikTok / Reels', emoji: '🎬' },
        { id: 'x', label: 'X', emoji: '🐦' },
        { id: 'reddit', label: 'Reddit', emoji: '👽' },
        { id: 'games', label: 'Games', emoji: '🎮' },
        { id: 'other', label: 'Something else', emoji: '📱' },
      ],
    },
    [STEP.feeling]: {
      id: STEP.feeling,
      type: 'scale',
      title: 'How do you feel after a long scroll?',
      points: [
        { id: 'good', label: 'Good', emoji: '😄' },
        { id: 'okay', label: 'Okay', emoji: '🙂' },
        { id: 'flat', label: 'Flat', emoji: '😐' },
        { id: 'drained', label: 'Drained', emoji: '😩' },
        { id: 'regretful', label: 'Regret it', emoji: '😞' },
      ],
    },
    [STEP.timeBack]: {
      id: STEP.timeBack,
      type: 'multi',
      title: 'What would you do with the time back?',
      subtitle: 'Pick all that apply.',
      options: [
        { id: 'fitness', label: 'Get fitter', emoji: '🏃' },
        { id: 'learning', label: 'Learn something', emoji: '🧠' },
        { id: 'family', label: 'Be with family', emoji: '👨‍👩‍👧' },
        { id: 'side_project', label: 'Build a side project', emoji: '🛠️' },
        { id: 'sleep', label: 'Sleep more', emoji: '😴' },
        { id: 'reading', label: 'Read', emoji: '📚' },
      ],
    },
    [STEP.goal]: {
      id: STEP.goal,
      type: 'single',
      title: "What's your main goal?",
      options: [
        { id: 'cut_scrolling', label: 'Scroll less', emoji: '✂️' },
        { id: 'sleep_better', label: 'Sleep better', emoji: '🌙' },
        { id: 'focus', label: 'Focus at work or study', emoji: '🎯' },
        { id: 'be_present', label: 'Be present with people', emoji: '🤝' },
      ],
    },
    [STEP.pastAttempts]: {
      id: STEP.pastAttempts,
      type: 'single',
      title: 'Have you tried cutting back before?',
      options: [
        { id: 'never', label: 'Never tried' },
        { id: 'app_limits', label: 'Tried app limits' },
        { id: 'deleted_apps', label: 'Deleted the apps' },
        { id: 'slipped_back', label: 'Tried, then slipped back' },
      ],
    },
    [STEP.commitment]: {
      id: STEP.commitment,
      type: 'single',
      title: 'How serious are you?',
      options: [
        { id: 'casual', label: "Casual: I'll give it a go", emoji: '🙂' },
        { id: 'serious', label: 'Serious: I want real change', emoji: '💪' },
        { id: 'all_in', label: 'All-in: whatever it takes', emoji: '🔥' },
      ],
    },
    [STEP.analyzing]: {
      id: STEP.analyzing,
      type: 'analyzing',
      title: 'Analysing your answers…',
      checklist: [
        'Reading your answers',
        'Estimating your daily hours',
        'Calculating your remaining years',
        'Matching tasks to your goal',
        'Building your 30-day plan',
      ],
      durationMs: 4000,
    },
    [STEP.result]: { id: STEP.result, type: 'custom', component: 'result' },
    [STEP.shareResult]: { id: STEP.shareResult, type: 'custom', component: 'share_result' },
    [STEP.planPreview]: { id: STEP.planPreview, type: 'custom', component: 'plan_preview' },
    [STEP.notifications]: {
      id: STEP.notifications,
      type: 'permission',
      permission: 'notifications',
      title: 'Stay on track with gentle reminders',
      body: 'One nudge for your daily task and one evening check-in. Two a day at most. You can change this any time.',
      allowLabel: 'Turn on reminders',
      skipLabel: 'Not now',
      channelName: 'Daily reminders',
    },
  },
  flows: {
    control: [
      STEP.hook,
      STEP.age,
      STEP.screenTime,
      STEP.scrollWindows,
      STEP.apps,
      STEP.feeling,
      STEP.timeBack,
      STEP.goal,
      STEP.pastAttempts,
      STEP.commitment,
      STEP.analyzing,
      STEP.result,
      STEP.shareResult,
      STEP.planPreview,
      STEP.notifications,
    ],
  },
};
