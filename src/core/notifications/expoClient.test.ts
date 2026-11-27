import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { createExpoNotificationsClient, installForegroundPolicy } from './expoClient';

const mocked = Notifications as unknown as Record<string, jest.Mock>;

beforeEach(() => {
  for (const key of [
    'setNotificationChannelAsync',
    'scheduleNotificationAsync',
    'cancelScheduledNotificationAsync',
    'getPermissionsAsync',
    'requestPermissionsAsync',
    'getAllScheduledNotificationsAsync',
    'setNotificationHandler',
  ]) {
    mocked[key].mockClear();
  }
});

describe('expo notifications client', () => {
  it('maps permission answers', async () => {
    const client = createExpoNotificationsClient();
    mocked.getPermissionsAsync.mockResolvedValueOnce({
      granted: true,
      status: 'granted',
      canAskAgain: true,
    });
    expect(await client.getPermission()).toEqual({ status: 'granted', canAskAgain: true });

    mocked.getPermissionsAsync.mockResolvedValueOnce({
      granted: false,
      status: 'denied',
      canAskAgain: false,
    });
    expect(await client.getPermission()).toEqual({ status: 'denied', canAskAgain: false });

    mocked.getPermissionsAsync.mockResolvedValueOnce({ granted: false, status: 'undetermined' });
    expect(await client.getPermission()).toEqual({ status: 'undetermined', canAskAgain: true });
  });

  it('creates the channels before showing the system prompt (Android 13+ needs one)', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const order: string[] = [];
    mocked.setNotificationChannelAsync.mockImplementation(async () => void order.push('channel'));
    mocked.requestPermissionsAsync.mockImplementationOnce(async () => {
      order.push('prompt');
      return { granted: true, status: 'granted' };
    });
    const client = createExpoNotificationsClient([{ id: 'default', name: 'Daily reminders' }]);
    expect(await client.requestPermission()).toEqual({ status: 'granted', canAskAgain: true });
    expect(order).toEqual(['channel', 'prompt']);
    mocked.setNotificationChannelAsync.mockReset();
    mocked.setNotificationChannelAsync.mockImplementation(() => Promise.resolve(null));
  });

  it('only creates channels on Android', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    await createExpoNotificationsClient().ensureChannels([{ id: 'default', name: 'x' }]);
    expect(mocked.setNotificationChannelAsync).not.toHaveBeenCalled();
  });

  it('schedules a one-off notification at a date on its channel, silently, tagged with its signature', async () => {
    const client = createExpoNotificationsClient();
    const at = new Date(2026, 10, 28, 8, 0);
    await client.schedule(
      {
        id: 'daily:2026-11-28',
        at,
        channelId: 'default',
        title: 'T',
        body: 'B',
        data: { kind: 'daily', day: 2 },
      },
      'sig-1',
    );
    expect(mocked.scheduleNotificationAsync).toHaveBeenCalledWith({
      identifier: 'daily:2026-11-28',
      content: {
        title: 'T',
        body: 'B',
        sound: false,
        data: { kind: 'daily', day: 2, sig: 'sig-1' },
      },
      trigger: { type: 'date', date: at, channelId: 'default' },
    });
  });

  it('lists scheduled notifications with their signatures', async () => {
    mocked.getAllScheduledNotificationsAsync.mockResolvedValueOnce([
      { identifier: 'a', content: { data: { sig: 's1' } } },
      { identifier: 'b', content: { data: {} } },
      { identifier: 'c', content: {} },
    ]);
    expect(await createExpoNotificationsClient().listScheduled()).toEqual([
      { id: 'a', signature: 's1' },
      { id: 'b', signature: null },
      { id: 'c', signature: null },
    ]);
  });

  it('cancels by id', async () => {
    await createExpoNotificationsClient().cancel(['a', 'b']);
    expect(mocked.cancelScheduledNotificationAsync.mock.calls).toEqual([['a'], ['b']]);
  });
});

describe('installForegroundPolicy', () => {
  it('shows only the notifications the policy allows while the app is open', async () => {
    installForegroundPolicy((data) => data.kind === 'trial');
    const { handleNotification } = mocked.setNotificationHandler.mock.calls[0][0] as {
      handleNotification: (n: unknown) => Promise<Record<string, boolean>>;
    };
    const of = (data?: Record<string, unknown>) => ({ request: { content: { data } } });
    expect(await handleNotification(of({ kind: 'trial' }))).toEqual({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    });
    expect((await handleNotification(of({ kind: 'daily' }))).shouldShowBanner).toBe(false);
    expect((await handleNotification(of(undefined))).shouldShowBanner).toBe(false);
  });
});
