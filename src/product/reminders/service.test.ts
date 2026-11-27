import { createMemoryKv } from '@/core/storage';
import { fakeNotifications } from '@/core/notifications/testing';

import { REMINDER_CHANNELS, REMINDER_DEFAULTS } from '../config/reminders';
import { createPlanState } from '../domain/planState';
import { parseQuizProfile } from '../domain/answers';
import { quizAnswers } from '../testing/appTestUtils';
import { createReminderService, type ReminderInputs } from './service';

const NOW = new Date(2026, 10, 27, 6, 0);
const plan = createPlanState(parseQuizProfile(quizAnswers), '2026-11-27');
const inputs = (over: Partial<ReminderInputs> = {}): ReminderInputs => ({
  today: '2026-11-27',
  plan,
  taskDoneToday: false,
  usageKnownToday: false,
  trial: { status: 'none', expiresAt: null, willRenew: null },
  ...over,
});

function setup(permission: Parameters<typeof fakeNotifications>[0] = {}) {
  const phone = fakeNotifications(permission);
  const kv = createMemoryKv();
  const events: unknown[][] = [];
  const errors: string[] = [];
  const service = createReminderService({
    client: phone.client,
    kv,
    now: () => NOW,
    track: ((...args: unknown[]) => void events.push(args)) as never,
    onError: (_e, context) => void errors.push(context),
  });
  return { phone, kv, service, events, errors };
}

describe('reminder service: sync', () => {
  it('creates the channels and schedules the plan when permission is granted', async () => {
    const { phone, service } = setup();
    await service.sync(inputs());
    expect(phone.channels.map((c) => c.id)).toEqual(
      expect.arrayContaining([REMINDER_CHANNELS.daily.id, REMINDER_CHANNELS.subscription.id]),
    );
    expect(phone.scheduled.size).toBe(14);
    expect(service.store.get().permission).toEqual({ status: 'granted', canAskAgain: true });
  });

  it('schedules nothing, and clears old ones, without permission', async () => {
    const { phone, service } = setup();
    await service.sync(inputs());
    phone.permission = { status: 'denied', canAskAgain: false };
    await service.sync(inputs());
    expect(phone.scheduled.size).toBe(0);
    expect(service.store.get().permission?.status).toBe('denied');
  });

  it('is quiet when nothing changed', async () => {
    const { phone, service } = setup();
    await service.sync(inputs());
    phone.calls.schedule.mockClear();
    phone.calls.cancel.mockClear();
    await service.sync(inputs());
    expect(phone.calls.schedule).not.toHaveBeenCalled();
    expect(phone.calls.cancel).not.toHaveBeenCalled();
  });

  it("cancels today's morning reminder when the task is done", async () => {
    const { phone, service } = setup();
    await service.sync(inputs());
    expect(phone.scheduled.has('daily:2026-11-27')).toBe(true);
    await service.sync(inputs({ taskDoneToday: true }));
    expect(phone.scheduled.has('daily:2026-11-27')).toBe(false);
    expect(phone.scheduled.has('daily:2026-11-28')).toBe(true);
  });

  it('uses the latest preferences', async () => {
    const { phone, service } = setup();
    await service.sync(inputs());
    service.setTime('morning', { hour: 7, minute: 0 });
    await service.sync(inputs());
    expect(phone.scheduled.get('daily:2026-11-28')!.reminder.at.getHours()).toBe(7);
  });

  it('never runs two syncs at once, and ends on the latest request', async () => {
    const { phone, service } = setup();
    let concurrent = 0;
    let peak = 0;
    const real = phone.client.listScheduled;
    phone.client.listScheduled = async () => {
      concurrent += 1;
      peak = Math.max(peak, concurrent);
      await Promise.resolve();
      const result = await real();
      concurrent -= 1;
      return result;
    };
    await Promise.all([
      service.sync(inputs()),
      service.sync(inputs({ taskDoneToday: true })),
      service.sync(inputs({ taskDoneToday: true, usageKnownToday: true })),
    ]);
    expect(peak).toBe(1);
    expect(phone.scheduled.has('evening:2026-11-27')).toBe(false); // the last request won
  });

  it('reports an error and keeps working afterwards', async () => {
    const { phone, service, errors } = setup();
    const real = phone.client.listScheduled;
    phone.client.listScheduled = async () => {
      throw new Error('system unavailable');
    };
    await service.sync(inputs());
    expect(errors).toEqual(['reminders.sync']);
    phone.client.listScheduled = real;
    await service.sync(inputs());
    expect(phone.scheduled.size).toBe(14);
  });

  it('does nothing where notifications are not supported', async () => {
    const service = createReminderService({ client: null, kv: createMemoryKv(), now: () => NOW });
    expect(service.store.get().supported).toBe(false);
    await expect(service.sync(inputs())).resolves.toBeUndefined();
    expect(await service.setEnabled(true)).toBe(false);
  });
});

describe('reminder service: turning reminders on and off', () => {
  it('turning off saves the choice and reports it', async () => {
    const { service, events, kv } = setup();
    expect(await service.setEnabled(false)).toBe(false);
    expect(service.store.get().prefs.enabled).toBe(false);
    expect(kv.get('reminders:prefs')).toContain('"enabled":false');
    expect(events).toEqual([['reminders_changed', { enabled: false }]]);
  });

  it('turning on with permission already granted does not prompt', async () => {
    const { service, phone, events } = setup({ status: 'granted' });
    await service.setEnabled(false);
    expect(await service.setEnabled(true)).toBe(true);
    expect(phone.calls.requestPermission).not.toHaveBeenCalled();
    expect(events.at(-1)).toEqual(['reminders_changed', { enabled: true }]);
  });

  it('turning on asks for permission, and reports the answer', async () => {
    const { service, phone, events } = setup({ status: 'undetermined' });
    await service.setEnabled(false);
    expect(await service.setEnabled(true)).toBe(true);
    expect(phone.calls.requestPermission).toHaveBeenCalledTimes(1);
    expect(events).toContainEqual([
      'notification_permission',
      { granted: true, source: 'settings' },
    ]);
    expect(service.store.get().prefs.enabled).toBe(true);
  });

  it('turning on when the user refuses leaves reminders off', async () => {
    const { service, phone, events } = setup({ status: 'undetermined' });
    await service.setEnabled(false);
    phone.promptAnswer = { status: 'denied', canAskAgain: false };
    expect(await service.setEnabled(true)).toBe(false);
    expect(service.store.get().prefs.enabled).toBe(false);
    expect(service.store.get().permission).toEqual({ status: 'denied', canAskAgain: false });
    expect(events).toContainEqual([
      'notification_permission',
      { granted: false, source: 'settings' },
    ]);
    expect(events.filter((e) => e[0] === 'reminders_changed')).toEqual([
      ['reminders_changed', { enabled: false }],
    ]);
  });

  it('does not show the prompt again once Android will not allow it', async () => {
    const { service, phone } = setup({ status: 'denied', canAskAgain: false });
    expect(await service.setEnabled(true)).toBe(false);
    expect(phone.calls.requestPermission).not.toHaveBeenCalled();
  });

  it('survives the system failing', async () => {
    const { service, phone } = setup({ status: 'undetermined' });
    phone.client.getPermission = async () => {
      throw new Error('boom');
    };
    await expect(service.setEnabled(true)).resolves.toBe(false);
  });
});

describe('reminder service: times and permission', () => {
  it('setTime clamps, saves and reports once per real change', () => {
    const { service, events, kv } = setup();
    service.setTime('morning', { hour: 9, minute: 30 });
    service.setTime('morning', { hour: 9, minute: 30 }); // same: ignored
    service.setTime('evening', { hour: 12, minute: 0 }); // clamped up to 17:00
    expect(service.store.get().prefs.morning).toEqual({ hour: 9, minute: 30 });
    expect(service.store.get().prefs.evening).toEqual({ hour: 17, minute: 0 });
    expect(events).toEqual([
      ['reminder_time_changed', { which: 'morning' }],
      ['reminder_time_changed', { which: 'evening' }],
    ]);
    expect(kv.get('reminders:prefs')).toContain('"hour":9');
  });

  it('refreshPermission reads the system and does not notify when nothing changed', async () => {
    const { service, phone } = setup({ status: 'denied', canAskAgain: true });
    const seen = jest.fn();
    await service.refreshPermission();
    service.store.subscribe(seen);
    await service.refreshPermission();
    expect(seen).not.toHaveBeenCalled();
    phone.permission = { status: 'granted', canAskAgain: true };
    await service.refreshPermission();
    expect(seen).toHaveBeenCalledTimes(1);
    expect(service.store.get().permission?.status).toBe('granted');
  });

  it('reset forgets preferences and cancels everything', async () => {
    const { service, phone, kv } = setup();
    service.setTime('morning', { hour: 7, minute: 0 });
    await service.sync(inputs());
    expect(phone.scheduled.size).toBeGreaterThan(0);

    await service.reset();
    expect(phone.scheduled.size).toBe(0);
    expect(kv.get('reminders:prefs')).toBeNull();
    expect(service.store.get().prefs).toEqual(REMINDER_DEFAULTS);
  });

  it('reset leaves notifications it does not own', async () => {
    const { service, phone } = setup();
    await phone.client.schedule(
      { id: 'other', at: NOW, channelId: 'x', title: 't', body: 'b' },
      's',
    );
    await service.reset();
    expect(phone.scheduled.has('other')).toBe(true);
  });
});

describe('reminder service: free-trial reminder offer', () => {
  it('asks the system and reports granted, tagged as the trial offer', async () => {
    const { service, phone, events } = setup({ status: 'undetermined' });
    expect(await service.requestPermission()).toBe('granted');
    expect(phone.calls.requestPermission).toHaveBeenCalledTimes(1);
    expect(events).toContainEqual(['notification_permission', { granted: true, source: 'trial' }]);
    expect(service.store.get().permission?.status).toBe('granted');
  });

  it('does not change the daily reminder choice', async () => {
    const { service } = setup({ status: 'undetermined' });
    await service.setEnabled(false);
    await service.requestPermission();
    expect(service.store.get().prefs.enabled).toBe(false);
  });

  it('is granted at once, without a prompt, when permission already exists', async () => {
    const { service, phone } = setup({ status: 'granted' });
    expect(await service.requestPermission()).toBe('granted');
    expect(phone.calls.requestPermission).not.toHaveBeenCalled();
  });

  it('says "blocked" when Android will not ask again, without prompting', async () => {
    const { service, phone } = setup({ status: 'denied', canAskAgain: false });
    expect(await service.requestPermission()).toBe('blocked');
    expect(phone.calls.requestPermission).not.toHaveBeenCalled();
  });

  it('says "denied" when the user refuses and can be asked again, "blocked" when they cannot', async () => {
    const first = setup({ status: 'undetermined' });
    first.phone.promptAnswer = { status: 'denied', canAskAgain: true };
    expect(await first.service.requestPermission()).toBe('denied');

    const second = setup({ status: 'undetermined' });
    second.phone.promptAnswer = { status: 'denied', canAskAgain: false };
    expect(await second.service.requestPermission()).toBe('blocked');
  });

  it('is "denied" where notifications are not supported', async () => {
    const service = createReminderService({ client: null, kv: createMemoryKv() });
    expect(await service.requestPermission()).toBe('denied');
  });

  it('remembers "No thanks", across launches, until everything is deleted', async () => {
    const { service, kv } = setup();
    expect(service.store.get().trialPromptDismissed).toBe(false);
    service.dismissTrialPrompt();
    expect(service.store.get().trialPromptDismissed).toBe(true);

    const next = createReminderService({ client: null, kv });
    expect(next.store.get().trialPromptDismissed).toBe(true);

    await service.reset();
    expect(service.store.get().trialPromptDismissed).toBe(false);
    expect(kv.get('reminders:trial-prompt')).toBeNull();
  });
});
