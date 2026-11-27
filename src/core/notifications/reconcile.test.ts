import { reconcileReminders, reminderSignature } from './reconcile';
import { fakeNotifications } from './testing';
import type { ScheduledReminder } from './types';

const reminder = (
  id: string,
  hour: number,
  extra: Partial<ScheduledReminder> = {},
): ScheduledReminder => ({
  id,
  at: new Date(2026, 10, 28, hour, 0),
  channelId: 'default',
  title: `Title ${id}`,
  body: 'Body',
  ...extra,
});

describe('reconcileReminders', () => {
  it('schedules everything on an empty phone', async () => {
    const phone = fakeNotifications();
    const result = await reconcileReminders(phone.client, [reminder('a', 8), reminder('b', 20)]);
    expect(result).toEqual({ scheduled: 2, cancelled: 0, failed: 0 });
    expect([...phone.scheduled.keys()]).toEqual(['a', 'b']);
  });

  it('leaves unchanged notifications alone', async () => {
    const phone = fakeNotifications();
    const items = [reminder('a', 8), reminder('b', 20)];
    await reconcileReminders(phone.client, items);
    phone.calls.schedule.mockClear();

    const result = await reconcileReminders(phone.client, items);
    expect(result).toEqual({ scheduled: 0, cancelled: 0, failed: 0 });
    expect(phone.calls.schedule).not.toHaveBeenCalled();
    expect(phone.calls.cancel).not.toHaveBeenCalled();
  });

  it('replaces a notification whose time or text changed', async () => {
    const phone = fakeNotifications();
    await reconcileReminders(phone.client, [reminder('a', 8), reminder('b', 20)]);
    const result = await reconcileReminders(phone.client, [
      reminder('a', 9), // moved
      reminder('b', 20, { title: 'New title' }), // reworded
    ]);
    expect(result).toEqual({ scheduled: 2, cancelled: 2, failed: 0 });
    expect(phone.scheduled.get('a')!.reminder.at.getHours()).toBe(9);
    expect(phone.scheduled.get('b')!.reminder.title).toBe('New title');
  });

  it('cancels notifications that are no longer wanted', async () => {
    const phone = fakeNotifications();
    await reconcileReminders(phone.client, [reminder('a', 8), reminder('b', 20)]);
    const result = await reconcileReminders(phone.client, [reminder('b', 20)]);
    expect(result).toEqual({ scheduled: 0, cancelled: 1, failed: 0 });
    expect([...phone.scheduled.keys()]).toEqual(['b']);
  });

  it('cancels everything when nothing is wanted', async () => {
    const phone = fakeNotifications();
    await reconcileReminders(phone.client, [reminder('a', 8)]);
    await reconcileReminders(phone.client, []);
    expect(phone.scheduled.size).toBe(0);
  });

  it('never touches notifications it does not own', async () => {
    const phone = fakeNotifications();
    await phone.client.schedule(reminder('other:1', 8), 'x');
    await reconcileReminders(phone.client, [], (id) => id.startsWith('mine:'));
    expect(phone.scheduled.has('other:1')).toBe(true);
  });

  it('replaces an owned notification that has no signature (scheduled by an older version)', async () => {
    const phone = fakeNotifications();
    phone.scheduled.set('a', { reminder: reminder('a', 8), signature: undefined as never });
    phone.client.listScheduled = async () => [{ id: 'a', signature: null }];
    await reconcileReminders(phone.client, [reminder('a', 8)]);
    expect(phone.calls.cancel).toHaveBeenCalledWith(['a']);
    expect(phone.calls.schedule).toHaveBeenCalledWith('a');
  });

  it('carries on when one notification fails to schedule', async () => {
    const phone = fakeNotifications();
    const real = phone.client.schedule;
    phone.client.schedule = async (r, s) => {
      if (r.id === 'bad') throw new Error('nope');
      return real(r, s);
    };
    const result = await reconcileReminders(phone.client, [
      reminder('a', 8),
      reminder('bad', 9),
      reminder('c', 10),
    ]);
    expect(result).toEqual({ scheduled: 2, cancelled: 0, failed: 1 });
    expect([...phone.scheduled.keys()]).toEqual(['a', 'c']);
  });
});

describe('reminderSignature', () => {
  it('differs when anything the user would notice differs', () => {
    const base = reminder('a', 8);
    const sigs = new Set([
      reminderSignature(base),
      reminderSignature({ ...base, at: new Date(2026, 10, 28, 9, 0) }),
      reminderSignature({ ...base, title: 'x' }),
      reminderSignature({ ...base, body: 'x' }),
      reminderSignature({ ...base, channelId: 'subscription' }),
      reminderSignature({ ...base, data: { kind: 'daily' } }),
    ]);
    expect(sigs.size).toBe(6);
  });
});
