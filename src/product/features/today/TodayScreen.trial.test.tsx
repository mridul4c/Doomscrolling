import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Linking } from 'react-native';

import {
  EntitlementProvider,
  makeEntitlementState,
  type EntitlementSource,
  type EntitlementState,
} from '@/core/entitlement';
import { fakeNotifications } from '@/core/notifications/testing';
import { createStore } from '@/core/state/store';
import { createMemoryKv } from '@/core/storage';
import { reminderCopy } from '@/product/config/reminderCopy';
import { RemindersProvider } from '@/product/reminders/context';
import { createReminderService } from '@/product/reminders/service';
import { createTestApp } from '@/product/testing/appTestUtils';

import { TodayScreen } from './TodayScreen';

beforeEach(() => jest.useFakeTimers({ now: new Date(2026, 10, 27, 9, 0, 0) }));
afterEach(() => jest.useRealTimers());

const ENDS = new Date(2026, 11, 1, 12);
const trial = (willRenew = true) => makeEntitlementState('trial', { expiresAt: ENDS, willRenew });

function source(state: EntitlementState): EntitlementSource {
  const store = createStore(state);
  return {
    get: store.get,
    subscribe: (l) => store.subscribe(() => l(store.get())),
    refresh: async () => {},
    retry: async () => {},
    apply: store.set,
  };
}

async function renderToday(options: {
  entitlement?: EntitlementState;
  permission?: Parameters<typeof fakeNotifications>[0];
  supported?: boolean;
  kv?: ReturnType<typeof createMemoryKv>;
}) {
  const app = createTestApp();
  const phone = fakeNotifications(options.permission ?? { status: 'undetermined' });
  const service = createReminderService({
    client: options.supported === false ? null : phone.client,
    kv: options.kv ?? createMemoryKv(),
  });
  const node: ReactNode = (
    <EntitlementProvider source={source(options.entitlement ?? trial())}>
      <RemindersProvider service={service}>
        <TodayScreen onUrge={jest.fn()} onCheckin={jest.fn()} onMilestone={jest.fn()} />
      </RemindersProvider>
    </EntitlementProvider>
  );
  await render(app.wrap(node));
  await act(async () => {});
  return { phone, service };
}

const absent = (id: string) => expect(screen.queryByTestId(id)).toBeNull();

describe('TodayScreen: free-trial reminder offer', () => {
  it('is offered during a trial when notifications are off', async () => {
    await renderToday({});
    expect(screen.getByTestId('trial-prompt')).toBeTruthy();
    expect(screen.getByText(reminderCopy.trialPrompt.title)).toBeTruthy();
  });

  it.each([
    ['notifications are already on', { permission: { status: 'granted' as const } }],
    ['the trial was cancelled', { entitlement: trial(false) }],
    ['the plan is paid', { entitlement: makeEntitlementState('active', { expiresAt: ENDS }) }],
    ['there is no subscription state yet', { entitlement: makeEntitlementState('loading') }],
    ['notifications are not supported', { supported: false }],
  ])('is not offered when %s', async (_name, options) => {
    await renderToday(options);
    absent('trial-prompt');
  });

  it('"Remind me" shows the system prompt, schedules nothing itself, and the card goes away', async () => {
    const { phone } = await renderToday({});
    await fireEvent.press(screen.getByTestId('trial-prompt-allow'));
    await act(async () => {});
    expect(phone.calls.requestPermission).toHaveBeenCalledTimes(1);
    absent('trial-prompt');
  });

  it('stays if the user refuses but can still be asked later', async () => {
    const { phone } = await renderToday({});
    phone.promptAnswer = { status: 'denied', canAskAgain: true };
    await fireEvent.press(screen.getByTestId('trial-prompt-allow'));
    await act(async () => {});
    expect(screen.getByTestId('trial-prompt')).toBeTruthy();
  });

  it('opens Android settings when the prompt can no longer be shown', async () => {
    const open = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
    try {
      await renderToday({ permission: { status: 'denied', canAskAgain: false } });
      await fireEvent.press(screen.getByTestId('trial-prompt-allow'));
      await act(async () => {});
      expect(open).toHaveBeenCalledTimes(1);
    } finally {
      open.mockRestore();
    }
  });

  it('"No thanks" hides it for good', async () => {
    const kv = createMemoryKv();
    await renderToday({ kv });
    await fireEvent.press(screen.getByTestId('trial-prompt-dismiss'));
    absent('trial-prompt');
    expect(kv.get('reminders:trial-prompt')).toBe('1');
  });

  it('stays hidden on the next launch after "No thanks"', async () => {
    await renderToday({ kv: createMemoryKv({ 'reminders:trial-prompt': '1' }) });
    absent('trial-prompt');
  });
});
