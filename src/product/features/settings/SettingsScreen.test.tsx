import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { createAnalytics, initAnalytics, track } from '@/core/analytics';
import {
  EntitlementProvider,
  makeEntitlementState,
  type EntitlementSource,
} from '@/core/entitlement';
import { fakeNotifications } from '@/core/notifications/testing';
import { createStore } from '@/core/state/store';
import { createMemoryKv } from '@/core/storage';
import { createReminderService } from '@/product/reminders/service';
import { RemindersProvider } from '@/product/reminders/context';
import { createTestApp } from '@/product/testing/appTestUtils';
import { createTestUsage } from '@/product/usage/testing';

import { SettingsScreen, type SettingsScreenProps } from './SettingsScreen';

jest.mock('@/product/reminders/clock', () => ({ uses24HourClock: () => false }));

beforeEach(() => jest.useFakeTimers({ now: new Date(2026, 10, 27, 9, 0) }));
afterEach(() => jest.useRealTimers());

const events: { name: string; params: Record<string, unknown> }[] = [];
beforeEach(() => {
  events.length = 0;
  initAnalytics(
    createAnalytics([
      {
        name: 'test',
        logEvent: (name, params) => events.push({ name, params }),
        setUserProperty: jest.fn(),
        setCollectionEnabled: jest.fn(),
        reset: jest.fn(),
      },
    ]),
  );
});

function source(state = makeEntitlementState('active')): EntitlementSource {
  const store = createStore(state);
  return {
    get: store.get,
    subscribe: (l) => store.subscribe(() => l(store.get())),
    refresh: async () => {},
    retry: async () => {},
    apply: store.set,
  };
}

type Options = {
  notifications?: Parameters<typeof fakeNotifications>[0] | 'unsupported';
  usage?: Parameters<typeof createTestUsage>[0] | 'none';
  entitlement?: ReturnType<typeof makeEntitlementState>;
  props?: Partial<SettingsScreenProps>;
};

async function renderSettings({
  notifications = {},
  usage = { granted: false },
  entitlement,
  props,
}: Options = {}) {
  const app = createTestApp();
  app.data.ensurePlan({ age: '25_34', screen_time: 6, commitment: 'serious', apps: ['instagram'] });
  const phone = notifications === 'unsupported' ? null : fakeNotifications(notifications);
  const service = createReminderService({
    client: phone?.client ?? null,
    kv: createMemoryKv(),
    track,
  });
  const usageApp = usage === 'none' ? null : createTestUsage(usage);

  const handlers = {
    onOpenLegal: jest.fn(),
    onContact: jest.fn(),
    onManageSubscription: jest.fn(),
    onRestore: jest.fn(async () => 'restored' as const),
    onDeleteAll: jest.fn(async () => {}),
    onAnalyticsChange: jest.fn(),
  };
  const screenNode: ReactNode = (
    <SettingsScreen version="0.8.0" analyticsEnabled {...handlers} {...props} />
  );
  const withReminders = (
    <EntitlementProvider source={source(entitlement)}>
      <RemindersProvider service={service}>{screenNode}</RemindersProvider>
    </EntitlementProvider>
  );
  await render(app.wrap(usageApp ? usageApp.wrap(withReminders) : withReminders));
  await act(async () => {});
  return { ...app, phone, service, usage: usageApp, handlers };
}

const press = (id: string) => fireEvent.press(screen.getByTestId(id));
const absent = (id: string) => expect(screen.queryByTestId(id)).toBeNull();
const text = (id: string) => screen.getByTestId(id).props.children;

describe('SettingsScreen: reminders', () => {
  it('shows the toggle on, with both times, when notifications are allowed', async () => {
    await renderSettings();
    expect(screen.getByTestId('reminders-switch').props.value).toBe(true);
    expect(text('reminder-morning-value')).toBe('8:00 AM');
    expect(text('reminder-evening-value')).toBe('8:30 PM');
  });

  it('changes the times with the steppers and reports it', async () => {
    const { service } = await renderSettings();
    await press('reminder-morning-later');
    await press('reminder-evening-earlier');
    expect(text('reminder-morning-value')).toBe('8:30 AM');
    expect(text('reminder-evening-value')).toBe('8:00 PM');
    expect(service.store.get().prefs.morning).toEqual({ hour: 8, minute: 30 });
    expect(
      events.filter((e) => e.name === 'reminder_time_changed').map((e) => e.params.which),
    ).toEqual(['morning', 'evening']);
  });

  it('turning the switch off hides the times and stops the reminders', async () => {
    const { service } = await renderSettings();
    await fireEvent(screen.getByTestId('reminders-switch'), 'valueChange', false);
    await act(async () => {});
    expect(service.store.get().prefs.enabled).toBe(false);
    expect(screen.getByTestId('reminders-switch').props.value).toBe(false);
    absent('reminder-morning');
  });

  it('turning it on asks for permission when the user has not been asked', async () => {
    const { phone } = await renderSettings({ notifications: { status: 'undetermined' } });
    expect(screen.getByTestId('reminders-switch').props.value).toBe(false);
    await fireEvent(screen.getByTestId('reminders-switch'), 'valueChange', true);
    await act(async () => {});
    expect(phone!.calls.requestPermission).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('reminders-switch').props.value).toBe(true);
  });

  it('points to system settings when Android will not ask again', async () => {
    await renderSettings({ notifications: { status: 'denied', canAskAgain: false } });
    expect(screen.getByTestId('reminders-blocked')).toBeTruthy();
    expect(screen.getByTestId('reminders-switch').props.value).toBe(false);
  });

  it('has no blocked notice when permission can still be asked', async () => {
    await renderSettings({ notifications: { status: 'undetermined' } });
    absent('reminders-blocked');
  });

  it('hides the reminders card where notifications are not supported', async () => {
    await renderSettings({ notifications: 'unsupported' });
    absent('reminders-switch');
  });

  it('mentions the trial heads-up that is sent regardless', async () => {
    await renderSettings();
    expect(screen.getByText(/day before a free trial ends/i)).toBeTruthy();
  });
});

describe('SettingsScreen: screen time', () => {
  it('offers to turn tracking on, through the explainer', async () => {
    const { usage } = await renderSettings({ usage: { granted: false } });
    expect(text('screen-time-status')).toMatch(/off/);
    await press('screen-time-turn-on');
    expect(usage!.access.store.get().explainer).toEqual({ phase: 'explain', source: 'settings' });
  });

  it('when on, says so and points to Android settings to turn it off', async () => {
    const { usage } = await renderSettings({ usage: { granted: true } });
    expect(text('screen-time-status')).toMatch(/on/);
    absent('screen-time-turn-on');
    await press('screen-time-open-android');
    expect(usage!.phone.openedSettings).toHaveBeenCalled();
  });

  it('is hidden where tracking is not supported', async () => {
    await renderSettings({ usage: { available: false } });
    absent('screen-time-status');
    await renderSettings({ usage: 'none' });
  });
});

describe('SettingsScreen: subscription', () => {
  it('shows what the user has', async () => {
    const ends = new Date(2026, 11, 20, 12);
    await renderSettings({
      entitlement: makeEntitlementState('trial', { expiresAt: ends, willRenew: true }),
    });
    expect(text('subscription-status')).toMatch(/^Free trial · ends .*2026/);
  });

  it('opens Google Play subscription management and reports it', async () => {
    const { handlers } = await renderSettings();
    await press('manage-subscription');
    expect(handlers.onManageSubscription).toHaveBeenCalledTimes(1);
    expect(events.map((e) => e.name)).toContain('manage_subscription_tapped');
  });

  it.each([
    ['restored', 'Purchases restored.'],
    ['nothing', 'No purchases found for this Google account.'],
    ['failed', 'We couldn’t reach Google Play. Try again.'],
  ] as const)('restore: %s', async (outcome, message) => {
    await renderSettings({ props: { onRestore: async () => outcome } });
    await press('restore-purchases');
    await act(async () => {});
    expect(text('restore-message')).toBe(message);
  });

  it('restore shows progress and blocks a second tap', async () => {
    let finish!: (v: 'restored') => void;
    const onRestore = jest.fn(() => new Promise<'restored'>((r) => (finish = r)));
    await renderSettings({ props: { onRestore } });
    await press('restore-purchases');
    expect(screen.getByText('Checking…')).toBeTruthy();
    await press('restore-purchases');
    expect(onRestore).toHaveBeenCalledTimes(1);
    await act(async () => finish('restored'));
    expect(text('restore-message')).toBe('Purchases restored.');
  });

  it('restore treats a thrown error as a failure', async () => {
    await renderSettings({
      props: {
        onRestore: async () => {
          throw new Error('x');
        },
      },
    });
    await press('restore-purchases');
    await act(async () => {});
    expect(text('restore-message')).toMatch(/couldn’t reach/);
  });
});

describe('SettingsScreen: reset plan', () => {
  it('asks first, and cancelling changes nothing', async () => {
    const { data } = await renderSettings();
    data.completeTask(1);
    await press('reset-plan');
    expect(screen.getByTestId('reset-confirm')).toBeTruthy();
    expect(screen.getByText(/quiz answers and subscription stay/i)).toBeTruthy();
    await press('reset-confirm-no');
    absent('reset-confirm');
    expect(data.store.get().plan).not.toBeNull();
    expect(data.store.get().completions).toHaveLength(1);
  });

  it('clears the plan and its history, and reports it', async () => {
    const { data } = await renderSettings();
    data.completeTask(1);
    data.saveCheckin('2026-11-27', 5);
    await press('reset-plan');
    await press('reset-confirm-yes');
    expect(data.store.get().plan).toBeNull();
    expect(data.store.get().completions).toEqual([]);
    expect(data.store.get().usage).toEqual([]);
    expect(events.map((e) => e.name)).toContain('plan_reset');
    absent('reset-confirm');
  });
});

describe('SettingsScreen: privacy', () => {
  it('shows the analytics choice and lets the user change it', async () => {
    const { handlers } = await renderSettings({ props: { analyticsEnabled: true } });
    expect(screen.getByTestId('analytics-switch').props.value).toBe(true);
    await fireEvent(screen.getByTestId('analytics-switch'), 'valueChange', false);
    expect(handlers.onAnalyticsChange).toHaveBeenCalledWith(false);
  });

  it('shows it off when the user (or their region) has not opted in', async () => {
    await renderSettings({ props: { analyticsEnabled: false } });
    expect(screen.getByTestId('analytics-switch').props.value).toBe(false);
  });

  it('says what it does and does not include', async () => {
    await renderSettings();
    expect(screen.getByText(/never includes your screen time/i)).toBeTruthy();
  });
});

describe('SettingsScreen: about and data', () => {
  it('opens the legal pages and the contact link', async () => {
    const { handlers } = await renderSettings();
    await press('open-privacy');
    await press('open-terms');
    await press('contact-us');
    expect(handlers.onOpenLegal.mock.calls).toEqual([['privacy'], ['terms']]);
    expect(handlers.onContact).toHaveBeenCalled();
  });

  it('says what to do when the phone has no email app', async () => {
    await renderSettings({ props: { onContact: async () => false } });
    absent('contact-failed');
    await press('contact-us');
    await act(async () => {});
    expect(text('contact-failed')).toBe(
      'No email app found. You can write to contact@uppercrustlabs.com.',
    );
  });

  it('shows the app version', async () => {
    await renderSettings();
    expect(text('app-version')).toBe('Version 0.8.0');
  });

  it('delete asks first, says it does not cancel the subscription, and can be cancelled', async () => {
    const { handlers } = await renderSettings();
    await press('delete-data');
    expect(screen.getByText(/does not cancel your subscription/i)).toBeTruthy();
    await press('delete-confirm-no');
    absent('delete-confirm');
    expect(handlers.onDeleteAll).not.toHaveBeenCalled();
  });

  it('delete runs once and shows progress', async () => {
    let finish!: () => void;
    const onDeleteAll = jest.fn(() => new Promise<void>((r) => (finish = r)));
    await renderSettings({ props: { onDeleteAll } });
    await press('delete-data');
    await press('delete-confirm-yes');
    expect(screen.getByText('Deleting…')).toBeTruthy();
    await press('delete-confirm-yes');
    expect(onDeleteAll).toHaveBeenCalledTimes(1);
    await act(async () => finish());
  });

  it('delete can be retried if it fails', async () => {
    const onDeleteAll = jest.fn(async () => {
      throw new Error('disk');
    });
    await renderSettings({ props: { onDeleteAll } });
    await press('delete-data');
    await press('delete-confirm-yes');
    await act(async () => {});
    expect(screen.queryByText('Deleting…')).toBeNull();
    await press('delete-confirm-yes');
    expect(onDeleteAll).toHaveBeenCalledTimes(2);
  });
});
