import { PROFILE_DEFAULTS, parseQuizProfile } from './answers';

describe('parseQuizProfile', () => {
  it('reads valid answers', () => {
    expect(
      parseQuizProfile({
        age: '35_44',
        screen_time: 7.5,
        scroll_windows: ['evening', 'late_night'],
        apps: ['x', 'reddit'],
        feeling: 'drained',
        time_back: ['sleep'],
        goal: 'sleep_better',
        past_attempts: 'slipped_back',
        commitment: 'all_in',
      }),
    ).toEqual({
      ageRange: '35_44',
      dailyHours: 7.5,
      scrollWindows: ['evening', 'late_night'],
      apps: ['x', 'reddit'],
      feeling: 'drained',
      timeBack: ['sleep'],
      goal: 'sleep_better',
      pastAttempt: 'slipped_back',
      commitment: 'all_in',
    });
  });

  it('falls back to defaults for missing answers', () => {
    expect(parseQuizProfile({})).toEqual(PROFILE_DEFAULTS);
  });

  it('drops unknown ids, rejects under_18 as an age, and ignores wrong types', () => {
    const profile = parseQuizProfile({
      age: 'under_18',
      apps: ['x', 'myspace'],
      goal: 42,
      screen_time: 'lots',
    });
    expect(profile.ageRange).toBe(PROFILE_DEFAULTS.ageRange);
    expect(profile.apps).toEqual(['x']);
    expect(profile.goal).toBe(PROFILE_DEFAULTS.goal);
    expect(profile.dailyHours).toBe(PROFILE_DEFAULTS.dailyHours);
  });

  it('clamps hours into the slider range', () => {
    expect(parseQuizProfile({ screen_time: 99 }).dailyHours).toBe(12);
    expect(parseQuizProfile({ screen_time: 0 }).dailyHours).toBe(1);
  });
});
