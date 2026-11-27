import type { ChannelSpec, NotificationsClient, PermissionState, ScheduledReminder } from './types';

export type FakeNotifications = {
  client: NotificationsClient;
  /** What the "phone" currently has scheduled, by id. */
  scheduled: Map<string, { reminder: ScheduledReminder; signature: string }>;
  channels: ChannelSpec[];
  permission: PermissionState;
  /** What the system prompt will answer, when asked. */
  promptAnswer: PermissionState;
  calls: { schedule: jest.Mock; cancel: jest.Mock; requestPermission: jest.Mock };
};

/** A pretend notification system for tests. Test-only: never import from app code. */
export function fakeNotifications(initial: Partial<PermissionState> = {}): FakeNotifications {
  const fake: FakeNotifications = {
    scheduled: new Map(),
    channels: [],
    permission: { status: 'granted', canAskAgain: true, ...initial },
    promptAnswer: { status: 'granted', canAskAgain: true },
    calls: { schedule: jest.fn(), cancel: jest.fn(), requestPermission: jest.fn() },
    client: undefined as unknown as NotificationsClient,
  };
  fake.client = {
    getPermission: async () => ({ ...fake.permission }),
    requestPermission: async () => {
      fake.calls.requestPermission();
      fake.permission = { ...fake.promptAnswer };
      return { ...fake.permission };
    },
    ensureChannels: async (channels) => void (fake.channels = [...channels]),
    listScheduled: async () =>
      [...fake.scheduled].map(([id, { signature }]) => ({ id, signature })),
    schedule: async (reminder, signature) => {
      fake.calls.schedule(reminder.id);
      fake.scheduled.set(reminder.id, { reminder, signature });
    },
    cancel: async (ids) => {
      fake.calls.cancel([...ids]);
      for (const id of ids) fake.scheduled.delete(id);
    },
  };
  return fake;
}
