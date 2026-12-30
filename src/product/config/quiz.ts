import type { OnboardingConfig } from '@/core/config';

import { SCREEN_TIME_SLIDER } from './calc';
import { STEP } from './ids';

/**
 * The quiz. Step definitions are keyed by id; `flows` are ordered lists of ids, so steps can be
 * reordered, removed or A/B tested here without touching code. Add a flow (e.g. `b`) to test it:
 * new users are split evenly between all flows listed.
 *
 * The arc, and why each part is there (docs/onboarding.md has the reasoning and sources):
 *   hook        one playful tap that stops a feed: the product idea, felt in a second
 *   you         easy facts first; the slider answers back straight away
 *   story_feed  takes the blame off the user before asking how scrolling feels
 *   habit       the problem in their own words
 *   story_plan  answers "I've tried before" with what is different here
 *   goal        what they want instead, and how far they want to go
 *   result      the cost, then immediately win_back: the same picture with their time returned
 *   plan        their own first three days and goal date, then a promise to themselves
 *   reminders   a preview of the real notification, before the system prompt
 * The paywall is the (paywall) route that follows `notifications`.
 */
const PHASE = { you: 'you', habit: 'habit', goal: 'goal' } as const;

export const quizConfig: OnboardingConfig = {
  steps: {
    [STEP.hook]: { id: STEP.hook, type: 'custom', component: 'hook' },
    [STEP.age]: {
      id: STEP.age,
      type: 'single',
      phase: PHASE.you,
      title: 'How old are you?',
      subtitle: 'So we can work out the years you have ahead.',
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
      phase: PHASE.you,
      title: 'How many hours a day are you on your phone?',
      subtitle: 'Your honest best guess.',
      ...SCREEN_TIME_SLIDER,
      unit: 'h',
      maxLabel: '12+',
      measureLabel: 'Check my real number',
      insight: { factor: 7, template: "That's {value} hours a week." },
      analyticsBucketSize: 3,
    },
    [STEP.scrollWindows]: {
      id: STEP.scrollWindows,
      type: 'multi',
      phase: PHASE.you,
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
      phase: PHASE.you,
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
      phase: PHASE.habit,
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
      phase: PHASE.goal,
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
      phase: PHASE.goal,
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
      phase: PHASE.habit,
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
      phase: PHASE.goal,
      title: 'How serious are you?',
      subtitle: 'This sets how fast your plan moves.',
      options: [
        { id: 'casual', label: "Casual: I'll give it a go", emoji: '🙂' },
        { id: 'serious', label: 'Serious: I want real change', emoji: '💪' },
        { id: 'all_in', label: 'All-in: whatever it takes', emoji: '🔥' },
      ],
    },
    [STEP.storyFeed]: {
      id: STEP.storyFeed,
      type: 'story',
      title: "It's not you. It's the feed.",
      body: '{answer} has no last page, so there is never a natural place to stop. QuitScroll gives you one.',
      cta: 'That makes sense',
      visual: 'endless_feed',
      variants: {
        by: STEP.apps,
        copy: {
          games: {
            title: "It's not you. It's one more round.",
            body: 'There is always another round, so there is never a natural place to stop. QuitScroll gives you one.',
          },
          other: {
            body: 'An endless feed has no last page, so there is never a natural place to stop. QuitScroll gives you one.',
          },
        },
      },
    },
    [STEP.storyPlan]: {
      id: STEP.storyPlan,
      type: 'story',
      title: 'This time you have a plan.',
      body: 'No bans and no guilt. Three small things, for 30 days.',
      cta: "Let's build it",
      visual: 'method',
      variants: {
        by: STEP.pastAttempts,
        copy: {
          app_limits: {
            title: 'Limits are one tap to ignore.',
            body: "So we don't lean on them. You get three small things instead, for 30 days.",
          },
          deleted_apps: {
            title: 'Deleting an app takes a minute to undo.',
            body: "So we don't ask you to. You get three small things instead, for 30 days.",
          },
          slipped_back: {
            title: "Slipping back isn't failing.",
            body: 'It means you needed a plan, not more willpower. Three small things, for 30 days.',
          },
        },
      },
    },
    [STEP.analyzing]: {
      id: STEP.analyzing,
      type: 'analyzing',
      title: 'Building your plan…',
      checklist: [
        'Reading your answers',
        'Working out your years ahead',
        'Matching tasks to your goal',
        'Setting your 30 daily targets',
      ],
      durationMs: 3600,
    },
    [STEP.result]: { id: STEP.result, type: 'custom', component: 'result', tone: 'danger' },
    [STEP.winBack]: { id: STEP.winBack, type: 'custom', component: 'win_back' },
    [STEP.planPreview]: { id: STEP.planPreview, type: 'custom', component: 'plan_preview' },
    [STEP.pledge]: {
      id: STEP.pledge,
      type: 'pledge',
      title: 'Make yourself a promise',
      pledge: "For the next 30 days, I'm taking my time back.",
      variants: {
        by: STEP.commitment,
        copy: {
          casual: { pledge: "For the next 30 days, I'll give this an honest go." },
          all_in: { pledge: "For the next 30 days, I'm all in. My time is mine." },
        },
      },
      holdLabel: 'Hold to commit',
      holdingLabel: 'Keep holding…',
      doneLabel: "You're committed",
      tapLabel: "I'd rather tap to commit",
      holdMs: 1600,
    },
    [STEP.notifications]: {
      id: STEP.notifications,
      type: 'permission',
      permission: 'notifications',
      visual: 'reminder_preview',
      title: 'Want a nudge at the right moment?',
      body: 'One task reminder and one evening check-in, two a day at most. And a heads-up before any free trial ends, so nothing catches you out.',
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
      STEP.apps,
      STEP.scrollWindows,
      STEP.storyFeed,
      STEP.feeling,
      STEP.pastAttempts,
      STEP.storyPlan,
      STEP.timeBack,
      STEP.goal,
      STEP.commitment,
      STEP.analyzing,
      STEP.result,
      STEP.winBack,
      STEP.planPreview,
      STEP.pledge,
      STEP.notifications,
    ],
  },
};
