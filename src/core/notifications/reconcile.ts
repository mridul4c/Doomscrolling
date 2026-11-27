import type { NotificationsClient, ScheduledReminder } from './types';

/** Changes whenever anything the user would see (or when it appears) changes. */
export function reminderSignature(reminder: ScheduledReminder): string {
  return [
    reminder.at.getTime(),
    reminder.channelId,
    reminder.title,
    reminder.body,
    JSON.stringify(reminder.data ?? {}),
  ].join('|');
}

export type ReconcileResult = { scheduled: number; cancelled: number; failed: number };

/**
 * Makes the system's scheduled notifications match `desired`: leaves unchanged ones alone,
 * replaces changed ones, schedules new ones and cancels the rest. `owns` limits it to our ids.
 * One failing notification never stops the others.
 */
export async function reconcileReminders(
  client: NotificationsClient,
  desired: readonly ScheduledReminder[],
  owns: (id: string) => boolean = () => true,
): Promise<ReconcileResult> {
  const existing = (await client.listScheduled()).filter((n) => owns(n.id));
  const existingSignature = new Map(existing.map((n) => [n.id, n.signature]));
  const wanted = new Map(desired.map((r) => [r.id, reminderSignature(r)]));

  const toCancel = existing
    .filter((n) => wanted.get(n.id) !== n.signature) // gone, or changed
    .map((n) => n.id);
  const toSchedule = desired.filter((r) => existingSignature.get(r.id) !== wanted.get(r.id));

  if (toCancel.length > 0) await client.cancel(toCancel);

  let failed = 0;
  for (const reminder of toSchedule) {
    try {
      await client.schedule(reminder, wanted.get(reminder.id)!);
    } catch {
      failed += 1;
    }
  }
  return { scheduled: toSchedule.length - failed, cancelled: toCancel.length, failed };
}
