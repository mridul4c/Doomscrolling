import { createMemoryKv } from '@/core/storage';

import { REMINDER_DEFAULTS } from '../config/reminders';
import { clampReminderTime, loadReminderPrefs, saveReminderPrefs } from './prefs';

describe('reminder preferences', () => {
  it('start with the defaults', () => {
    expect(loadReminderPrefs(createMemoryKv())).toEqual(REMINDER_DEFAULTS);
  });

  it('round-trip', () => {
    const kv = createMemoryKv();
    const prefs = {
      enabled: false,
      morning: { hour: 7, minute: 30 },
      evening: { hour: 21, minute: 0 },
    };
    saveReminderPrefs(kv, prefs);
    expect(loadReminderPrefs(kv)).toEqual(prefs);
  });

  it('fall back field by field when saved data is wrong', () => {
    for (const raw of [
      'not json',
      '{}',
      'null',
      '[]',
      '{"enabled":"yes","morning":5,"evening":{"hour":99,"minute":0}}',
    ]) {
      expect(loadReminderPrefs(createMemoryKv({ 'reminders:prefs': raw }))).toEqual(
        REMINDER_DEFAULTS,
      );
    }
    expect(loadReminderPrefs(createMemoryKv({ 'reminders:prefs': '{"enabled":false}' }))).toEqual({
      ...REMINDER_DEFAULTS,
      enabled: false,
    });
  });

  it('pull saved times back into the allowed ranges', () => {
    const kv = createMemoryKv({
      'reminders:prefs': JSON.stringify({
        enabled: true,
        morning: { hour: 3, minute: 0 },
        evening: { hour: 23, minute: 30 },
      }),
    });
    const prefs = loadReminderPrefs(kv);
    expect(prefs.morning).toEqual({ hour: 5, minute: 0 });
    expect(prefs.evening).toEqual({ hour: 22, minute: 30 });
  });

  it('clamp to the ranges', () => {
    expect(clampReminderTime('morning', { hour: 14, minute: 0 })).toEqual({ hour: 11, minute: 30 });
    expect(clampReminderTime('evening', { hour: 9, minute: 0 })).toEqual({ hour: 17, minute: 0 });
    expect(clampReminderTime('evening', { hour: 20, minute: 15 })).toEqual({
      hour: 20,
      minute: 15,
    });
  });
});
