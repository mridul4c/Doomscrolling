import type { AppId, GoalId, ScrollWindowId, TimeBackId } from './ids';

/**
 * The 30-day plan. Each day has a default task and optional variants. A variant with `match`
 * tags is only chosen when the user's quiz answers match (see domain/plan.ts); put the untagged
 * default first. Placeholders:
 *   {app}           first app the user picked (or "your most-used app")
 *   {timeBackStep}  a small action from what they'd do with the time back
 */

export type TaskMatch = {
  goals?: GoalId[];
  scrollWindows?: ScrollWindowId[];
  apps?: AppId[];
};

export type TaskTemplate = {
  id: string;
  title: string;
  detail: string;
  minutes?: number;
  /** 1 gentle, 2 steady, 3 stretch. Casual users lean 1, all-in users lean 3 when answers tie. */
  difficulty: 1 | 2 | 3;
  match?: TaskMatch;
};

export type DaySlot = { day: number; options: TaskTemplate[] };

export const APP_NAMES: Record<AppId, string> = {
  instagram: 'Instagram',
  youtube: 'YouTube',
  tiktok_reels: 'TikTok / Reels',
  x: 'X',
  reddit: 'Reddit',
  games: 'your most-played game',
  other: 'your most-used app',
};
export const FALLBACK_APP_NAME = 'your most-used app';

/** What "a step from your goal" means for each thing they'd do with the time back. */
export const TIME_BACK_STEPS: Record<TimeBackId, string> = {
  fitness: 'a 10-minute walk or workout',
  learning: '10 minutes of learning something new',
  family: '10 minutes of real time with someone you care about',
  side_project: '20 minutes on your side project',
  sleep: 'a wind-down routine for an earlier night',
  reading: '10 pages of a book',
};
export const FALLBACK_TIME_BACK_STEP = 'a 10-minute walk';

const social: AppId[] = ['instagram', 'youtube', 'tiktok_reels', 'x', 'reddit'];

export const planSlots: DaySlot[] = [
  {
    day: 1,
    options: [
      {
        id: 'd1_notifications_app',
        title: 'Turn off notifications for {app}',
        detail: 'Fewer pings, fewer reasons to pick your phone up.',
        minutes: 2,
        difficulty: 1,
      },
      {
        id: 'd1_notifications_all',
        title: 'Turn off all non-essential notifications',
        detail: 'Keep only calls and messages from real people.',
        minutes: 5,
        difficulty: 2,
        match: { goals: ['focus'] },
      },
    ],
  },
  {
    day: 2,
    options: [
      {
        id: 'd2_wake_15',
        title: 'No phone for the first 15 minutes after waking',
        detail: 'Start the day on your terms, not your feed’s.',
        difficulty: 1,
      },
      {
        id: 'd2_charge_across_room',
        title: 'Charge your phone across the room tonight',
        detail: 'No more scrolling in bed. A cheap alarm clock does the waking up.',
        difficulty: 2,
        match: { scrollWindows: ['morning_bed'] },
      },
    ],
  },
  {
    day: 3,
    options: [
      {
        id: 'd3_home_screen',
        title: 'Move {app} off your home screen',
        detail: 'Make it take effort to open. Tuck it in a folder on the last page.',
        minutes: 2,
        difficulty: 1,
      },
    ],
  },
  {
    day: 4,
    options: [
      {
        id: 'd4_swap_session',
        title: 'Swap one scroll session for {timeBackStep}',
        detail: 'Do it at the time you would normally scroll.',
        difficulty: 1,
      },
    ],
  },
  {
    day: 5,
    options: [
      {
        id: 'd5_meal',
        title: 'Keep your phone out of reach for one meal',
        detail: 'Eat without a screen and notice how the meal feels.',
        difficulty: 1,
      },
    ],
  },
  {
    day: 6,
    options: [
      {
        id: 'd6_grayscale',
        title: 'Turn on grayscale after 9 pm',
        detail: 'Colour is bait. Grey makes the feed less tempting.',
        minutes: 3,
        difficulty: 1,
        match: { scrollWindows: ['evening', 'late_night'] },
      },
    ],
  },
  {
    day: 7,
    options: [
      {
        id: 'd7_checkin',
        title: 'Week-one check-in',
        detail: 'Write three lines: what pulled you in, when, and what helped.',
        minutes: 5,
        difficulty: 1,
      },
    ],
  },
  {
    day: 8,
    options: [
      {
        id: 'd8_wake_30',
        title: 'No phone for the first 30 minutes after waking',
        detail: 'Double yesterday’s head start.',
        difficulty: 2,
      },
    ],
  },
  {
    day: 9,
    options: [
      {
        id: 'd9_logout',
        title: 'Log out of {app}',
        detail: 'Make yourself type your password to get back in.',
        minutes: 2,
        difficulty: 2,
      },
      {
        id: 'd9_screens_off',
        title: 'Screens off one hour before bed',
        detail: 'Read, stretch or talk instead. Set a reminder so you remember.',
        difficulty: 2,
        match: { goals: ['sleep_better'] },
      },
    ],
  },
  {
    day: 10,
    options: [
      {
        id: 'd10_walk',
        title: 'Take a 20-minute walk without your phone',
        detail: 'Leave it at home or in a drawer.',
        minutes: 20,
        difficulty: 2,
      },
    ],
  },
  {
    day: 11,
    options: [
      {
        id: 'd11_timer',
        title: 'Set an app timer on {app}',
        detail: 'Use your phone’s built-in app timer. Pick a limit you can beat.',
        minutes: 3,
        difficulty: 1,
      },
    ],
  },
  {
    day: 12,
    options: [
      {
        id: 'd12_swap_session',
        title: 'Swap one scroll session for {timeBackStep}',
        detail: 'Pick the session you’d miss least.',
        difficulty: 1,
      },
      {
        id: 'd12_work_break',
        title: 'Swap one work-break scroll for a 5-minute reset',
        detail: 'Stretch, drink water or step outside instead.',
        minutes: 5,
        difficulty: 1,
        match: { scrollWindows: ['work_breaks'], goals: ['focus'] },
      },
    ],
  },
  {
    day: 13,
    options: [
      {
        id: 'd13_phone_free_hour',
        title: 'Pick one phone-free hour tonight',
        detail: 'Tell the people around you so you stick to it.',
        minutes: 60,
        difficulty: 2,
      },
    ],
  },
  {
    day: 14,
    options: [
      {
        id: 'd14_halfway',
        title: 'Halfway check',
        detail: 'Compare today’s screen time with your day-1 number. Write down what changed.',
        minutes: 5,
        difficulty: 1,
      },
    ],
  },
  {
    day: 15,
    options: [
      {
        id: 'd15_uninstall',
        title: 'Uninstall one app you open on autopilot',
        detail: 'Try a week without it. You can always reinstall.',
        minutes: 2,
        difficulty: 3,
        match: { apps: social },
      },
      {
        id: 'd15_folder',
        title: 'Hide {app} in a folder on the last page',
        detail: 'If you still reach for it, log out too.',
        minutes: 2,
        difficulty: 2,
      },
    ],
  },
  {
    day: 16,
    options: [
      {
        id: 'd16_bedroom',
        title: 'Charge your phone outside the bedroom tonight',
        detail: 'Let your bed be for sleep.',
        difficulty: 2,
      },
    ],
  },
  {
    day: 17,
    options: [
      {
        id: 'd17_boredom',
        title: 'Sit through a 10-minute boredom break',
        detail: 'No phone, no music. Let your mind wander.',
        minutes: 10,
        difficulty: 2,
      },
    ],
  },
  {
    day: 18,
    options: [
      {
        id: 'd18_before_scroll',
        title: 'Do {timeBackStep} before your first scroll of the day',
        detail: 'Earn the scroll, if you still want it.',
        difficulty: 2,
      },
    ],
  },
  {
    day: 19,
    options: [
      {
        id: 'd19_people_only',
        title: 'Allow notifications only from people',
        detail: 'Calls and messages in. Everything else out.',
        minutes: 5,
        difficulty: 2,
      },
    ],
  },
  {
    day: 20,
    options: [
      {
        id: 'd20_plan_window',
        title: 'Plan tomorrow’s phone-free window',
        detail: 'Pick a start and an end time. Tell someone.',
        minutes: 3,
        difficulty: 1,
      },
    ],
  },
  {
    day: 21,
    options: [
      {
        id: 'd21_two_hours',
        title: 'Go 2 hours phone-free this afternoon',
        detail: 'Airplane mode or another room. Your call.',
        minutes: 120,
        difficulty: 3,
      },
      {
        id: 'd21_one_hour',
        title: 'Go 1 hour phone-free this afternoon',
        detail: 'Airplane mode or another room. Your call.',
        minutes: 60,
        difficulty: 2,
      },
    ],
  },
  {
    day: 22,
    options: [
      {
        id: 'd22_two_slots',
        title: 'Check social apps at two set times only',
        detail: 'Pick two slots of 15 minutes each.',
        difficulty: 2,
        match: { apps: social },
      },
    ],
  },
  {
    day: 23,
    options: [
      {
        id: 'd23_unfollow',
        title: 'Unfollow 10 accounts that add nothing',
        detail: 'Keep what teaches you, helps you or makes you laugh.',
        minutes: 10,
        difficulty: 1,
      },
    ],
  },
  {
    day: 24,
    options: [
      {
        id: 'd24_errand_behind',
        title: 'Leave your phone behind on a short errand',
        detail: 'Notice the urge to check, then let it pass.',
        difficulty: 3,
      },
      {
        id: 'd24_errand_bag',
        title: 'Keep your phone in your bag on your next trip out',
        detail: 'Notice the urge to check, then let it pass.',
        difficulty: 2,
      },
    ],
  },
  {
    day: 25,
    options: [
      {
        id: 'd25_swap_session',
        title: 'Replace one scroll session with {timeBackStep}, for 30 minutes',
        detail: 'Same time as usual.',
        minutes: 30,
        difficulty: 2,
      },
      {
        id: 'd25_evening',
        title: 'Replace your evening scroll with {timeBackStep}',
        detail: 'Thirty minutes, same time as usual.',
        minutes: 30,
        difficulty: 2,
        match: { scrollWindows: ['evening', 'late_night'] },
      },
    ],
  },
  {
    day: 26,
    options: [
      {
        id: 'd26_triggers',
        title: 'Write your top 3 triggers and a swap for each',
        detail: 'Bored? Stressed? Waiting? Decide your swap in advance.',
        minutes: 10,
        difficulty: 1,
      },
    ],
  },
  {
    day: 27,
    options: [
      {
        id: 'd27_first_hour',
        title: 'Keep the first hour of the day phone-free',
        detail: 'Nothing before breakfast.',
        difficulty: 3,
      },
      {
        id: 'd27_first_45',
        title: 'No phone for the first 45 minutes after waking',
        detail: 'Nothing before breakfast.',
        difficulty: 2,
      },
    ],
  },
  {
    day: 28,
    options: [
      {
        id: 'd28_conversation',
        title: 'Have a full conversation with your phone out of sight',
        detail: 'Face-down on the table is not out of sight. Put it away.',
        difficulty: 2,
        match: { goals: ['be_present'] },
      },
    ],
  },
  {
    day: 29,
    options: [
      {
        id: 'd29_rules',
        title: 'Choose the 3 rules you’ll keep after day 30',
        detail: 'Keep what worked. Drop what didn’t.',
        minutes: 10,
        difficulty: 1,
      },
    ],
  },
  {
    day: 30,
    options: [
      {
        id: 'd30_celebrate',
        title: 'Compare day 1 with today, then share your win',
        detail: 'Look at how far you’ve come. Share it if you like.',
        minutes: 5,
        difficulty: 1,
      },
    ],
  },
];
