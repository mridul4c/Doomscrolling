import { act, fireEvent, render, screen } from '@testing-library/react-native';

import {
  EntitlementProvider,
  makeEntitlementState,
  type EntitlementState,
} from '@/core/entitlement';
import { fakeNotifications } from '@/core/notifications/testing';
import { createMemoryKv } from '@/core/storage';
import { RemindersProvider } from '@/product/reminders/context';
import { createReminderService } from '@/product/reminders/service';
import { createTestApp, quizAnswers } from '@/product/testing/appTestUtils';

import { WelcomeScreen } from './WelcomeScreen';

const ENDS = new Date(2027, 0, 1, 12);

async function show(state: EntitlementState, permission: 'granted' | 'undetermined' = 'granted') {
  const app = createTestApp();
  app.data.ensurePlan(quizAnswers);
  const service = createReminderService({
    client: fakeNotifications({ status: permission }).client,
    kv: createMemoryKv(),
  });
  const source = {
    get: () => state,
    subscribe: () => () => {},
    refresh: async () => {},
    retry: async () => {},
    apply: () => {},
  };
  await render(
    app.wrap(
      <EntitlementProvider source={source}>
        <RemindersProvider service={service}>
          <WelcomeScreen />
        </RemindersProvider>
      </EntitlementProvider>,
    ),
  );
  await act(async () => {});
  return app;
}
const trial = makeEntitlementState('trial', { expiresAt: ENDS, willRenew: true });

describe('WelcomeScreen', () => {
  it('confirms the trial end date, the reminder and the first task', async () => {
    const { data } = await show(trial);
    expect(screen.getByText(/^Free until .*1.*$/)).toBeTruthy();
    expect(screen.getByText("We'll remind you the day before.")).toBeTruthy();
    expect(screen.getByText(data.store.get().plan!.days[0].title)).toBeTruthy();
  });

  it('does not promise a reminder it cannot send', async () => {
    await show(trial, 'undetermined');
    expect(screen.queryByText("We'll remind you the day before.")).toBeNull();
    expect(screen.getByText('Cancel any time in Google Play.')).toBeTruthy();
  });

  it('does not talk about a trial after a paid purchase', async () => {
    await show(makeEntitlementState('active', { expiresAt: ENDS }));
    expect(screen.queryByText(/Free until/)).toBeNull();
    expect(screen.getByText('Your plan is active')).toBeTruthy();
  });

  it('closes for good on the button', async () => {
    const { data } = await show(trial);
    await fireEvent.press(screen.getByTestId('welcome-cta'));
    expect(screen.queryByTestId('welcome-screen')).toBeNull();
    expect(data.store.get().welcomed).toBe(true);
  });
});
