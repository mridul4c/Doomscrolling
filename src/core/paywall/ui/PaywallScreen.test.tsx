import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { BackHandler } from 'react-native';

import { createAnalytics, initAnalytics } from '../../analytics';
import { makeEntitlementState } from '../../entitlement/types';
import { ThemeProvider } from '../../theme/theme';
import type { PaywallCopy } from '../copy';
import { resetExitOfferSession } from '../exitSession';
import { fakeClient, offering, offerings } from '../testing/fixtures';
import type { PurchasesClient } from '../types';
import { usePaywall } from '../usePaywall';
import { PaywallScreen, type PaywallContext } from './PaywallScreen';
import { buildTimeline } from './TrialTimeline';

const copy: PaywallCopy = {
  benefits: ['One task a day', 'Real screen-time tracking', 'Streaks and a score'],
  socialProof: 'Built for people who want their time back.',
  planNames: { weekly: 'Weekly', annual: 'Yearly', other: 'Plan' },
  perPeriod: { weekly: 'week', annual: 'year', other: 'period' },
  priceLine: '{price} / {period}',
  perWeekLine: '{perWeek} / week',
  badges: { trial: '{days}-day free trial', savings: 'Save {percent}%' },
  ctaTrial: 'Start free trial',
  ctaNoTrial: 'Continue',
  disclosureTrial: '{days} days free, then {price} per {period}. Renews until you cancel.',
  disclosureNoTrial: '{price} per {period}. Renews until you cancel.',
  timeline: {
    today: 'Today',
    todayBody: 'Full access',
    reminderBody: 'Reminder',
    endBody: 'Trial ends',
    dayLabel: 'Day {day}',
  },
  restore: 'Restore purchases',
  terms: 'Terms',
  privacy: 'Privacy',
  loadingPlans: 'Loading plans…',
  loadError: 'Could not load plans',
  retry: 'Try again',
  billingIssue: { body: 'Payment problem', manage: 'Update payment method' },
  exitOffer: {
    title: 'Wait. One-time offer.',
    body: '{price} per {period}.',
    badge: 'Save {percent}%',
    was: 'Regular price {price}',
    cta: 'Claim this offer',
    decline: 'No thanks',
  },
  messages: {
    failures: {
      network: 'No connection',
      store: 'Store problem',
      not_allowed: 'Not allowed',
      unavailable: 'Unavailable',
      already_owned: 'Already owned',
      entitlement_missing: 'Could not unlock',
      unknown: 'Something went wrong',
    },
    pending: 'Payment pending',
    restoreNothing: 'Nothing to restore',
    restoreSuccess: 'Restored',
  },
};

type Handlers = { onOpenLegal: jest.Mock; onManage: jest.Mock; onEntitlement: jest.Mock };

function Harness({
  client,
  context = 'new',
  handlers,
}: {
  client: PurchasesClient;
  context?: PaywallContext;
  handlers: Handlers;
}) {
  const state = usePaywall({
    client,
    exitOfferingId: 'exit_offer',
    fallbackPlan: 'weekly',
    planOrder: ['weekly', 'annual'],
    messages: copy.messages,
    onEntitlement: handlers.onEntitlement,
  });
  return (
    <ThemeProvider>
      <PaywallScreen
        state={state}
        copy={copy}
        context={context}
        renderHeadline={(remote) => remote ?? 'Win back 16.8 hours a week'}
        onOpenLegal={handlers.onOpenLegal}
        onManageSubscription={handlers.onManage}
      />
    </ThemeProvider>
  );
}

const handlers = (): Handlers => ({
  onOpenLegal: jest.fn(),
  onManage: jest.fn(),
  onEntitlement: jest.fn(),
});

async function renderPaywall(client = fakeClient(), context: PaywallContext = 'new') {
  const h = handlers();
  await render(<Harness client={client} context={context} handlers={h} />);
  await act(async () => {});
  return h;
}

beforeEach(() => {
  resetExitOfferSession();
  initAnalytics(createAnalytics([]));
});
afterEach(() => jest.restoreAllMocks());

describe('PaywallScreen', () => {
  it('shows the personalised headline, benefits and both plans with store prices', async () => {
    await renderPaywall();
    expect(screen.getByText('Win back 16.8 hours a week')).toBeTruthy();
    expect(screen.getByText('One task a day')).toBeTruthy();
    expect(screen.getByText('$4.99 / week')).toBeTruthy();
    expect(screen.getByText('$39.99 / year')).toBeTruthy();
    expect(screen.getByText('$0.77 / week')).toBeTruthy();
    expect(screen.getByText('Built for people who want their time back.')).toBeTruthy();
  });

  it('badges the trial on the weekly plan and the saving on the annual plan', async () => {
    await renderPaywall();
    expect(screen.getByText('3-day free trial')).toBeTruthy();
    expect(screen.getByText('Save 85%')).toBeTruthy();
  });

  it('preselects the weekly plan with a trial CTA, a timeline and a full disclosure', async () => {
    await renderPaywall();
    expect(screen.getByTestId('plan-$rc_weekly').props.accessibilityState.selected).toBe(true);
    expect(screen.getByText('Start free trial')).toBeTruthy();
    expect(screen.getByTestId('trial-timeline')).toBeTruthy();
    expect(screen.getByText('Day 2')).toBeTruthy();
    expect(screen.getByText('Day 3')).toBeTruthy();
    expect(
      screen.getByText('3 days free, then $4.99 per week. Renews until you cancel.'),
    ).toBeTruthy();
  });

  it('switches to the annual plan: no trial CTA, no timeline, price and renewal disclosed', async () => {
    await renderPaywall();
    await fireEvent.press(screen.getByTestId('plan-$rc_annual'));
    expect(screen.getByText('Continue')).toBeTruthy();
    expect(screen.queryByTestId('trial-timeline')).toBeNull();
    expect(screen.getByText('$39.99 per year. Renews until you cancel.')).toBeTruthy();
  });

  it('can start with the annual plan selected, through remote metadata', async () => {
    const client = fakeClient({
      getOfferings: jest.fn(async () =>
        offerings(
          offering({
            metadata: {
              defaultPlan: 'annual',
              headline: 'Remote headline',
              ctaNoTrial: 'Subscribe',
            },
          }),
        ),
      ),
    });
    await renderPaywall(client);
    expect(screen.getByTestId('plan-$rc_annual').props.accessibilityState.selected).toBe(true);
    expect(screen.getByText('Remote headline')).toBeTruthy();
    expect(screen.getByText('Subscribe')).toBeTruthy();
  });

  it('has no close button: the only way out is the system back, which opens the exit offer', async () => {
    await renderPaywall();
    expect(screen.queryByLabelText(/close|dismiss|skip/i)).toBeNull();
    expect(screen.queryByRole('button', { name: /close|dismiss|skip/i })).toBeNull();
  });

  it('purchases the selected plan from the call to action and unlocks', async () => {
    const client = fakeClient();
    const h = await renderPaywall(client);
    await fireEvent.press(screen.getByTestId('paywall-cta'));
    await act(async () => {});
    expect(client.purchase).toHaveBeenCalledWith('default', '$rc_weekly');
    expect(h.onEntitlement).toHaveBeenCalledWith(expect.objectContaining({ status: 'trial' }));
  });

  it('shows an error message after a failed purchase and lets the user try again', async () => {
    const purchase = jest
      .fn()
      .mockResolvedValueOnce({ kind: 'failed', reason: 'network', retryable: true })
      .mockResolvedValue({ kind: 'success', entitlement: makeEntitlementState('trial') });
    const h = await renderPaywall(fakeClient({ purchase }));
    await fireEvent.press(screen.getByTestId('paywall-cta'));
    await act(async () => {});
    expect(screen.getByTestId('paywall-message').props.children).toBe('No connection');

    await fireEvent.press(screen.getByTestId('paywall-cta'));
    await act(async () => {});
    expect(h.onEntitlement).toHaveBeenCalled();
  });

  it('shows the pending message for a payment that is still processing', async () => {
    await renderPaywall(
      fakeClient({ purchase: jest.fn(async () => ({ kind: 'pending' as const })) }),
    );
    await fireEvent.press(screen.getByTestId('paywall-cta'));
    await act(async () => {});
    expect(screen.getByTestId('paywall-message').props.children).toBe('Payment pending');
  });

  it('restores purchases and reports when there is nothing to restore', async () => {
    await renderPaywall();
    await fireEvent.press(screen.getByTestId('paywall-restore'));
    await act(async () => {});
    expect(screen.getByTestId('paywall-message').props.children).toBe('Nothing to restore');
  });

  it('opens the terms and privacy pages', async () => {
    const h = await renderPaywall();
    await fireEvent.press(screen.getByTestId('paywall-terms'));
    await fireEvent.press(screen.getByTestId('paywall-privacy'));
    expect(h.onOpenLegal.mock.calls).toEqual([['terms'], ['privacy']]);
  });

  it('shows a retryable error when plans cannot load, while restore stays available', async () => {
    const getOfferings = jest
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue(offerings());
    await renderPaywall(fakeClient({ getOfferings }));
    expect(screen.getByTestId('paywall-load-error')).toBeTruthy();
    expect(screen.getByTestId('paywall-cta').props.accessibilityState.disabled).toBe(true);
    expect(screen.getByTestId('paywall-restore')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('paywall-retry'));
    await act(async () => {});
    expect(screen.getByTestId('plan-$rc_weekly')).toBeTruthy();
    expect(screen.getByTestId('paywall-cta').props.accessibilityState.disabled).toBe(false);
  });

  it('keeps the call to action disabled while plans load', async () => {
    const h = handlers();
    const client = fakeClient({ getOfferings: jest.fn(() => new Promise(() => {})) });
    await render(<Harness client={client} handlers={h} />);
    expect(screen.getByText('Loading plans…')).toBeTruthy();
    expect(screen.getByTestId('paywall-cta').props.accessibilityState.disabled).toBe(true);
  });

  it('shows a payment-problem banner for an account hold, with a way to fix it', async () => {
    const h = await renderPaywall(fakeClient(), 'billing_issue');
    expect(screen.getByTestId('billing-issue-banner')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('billing-issue-action'));
    expect(h.onManage).toHaveBeenCalled();
  });

  it('shows no banner for a new or returning user', async () => {
    await renderPaywall(fakeClient(), 'returning');
    expect(screen.queryByTestId('billing-issue-banner')).toBeNull();
  });
});

describe('exit offer on the paywall', () => {
  const pressBack = () => {
    const handlers: Parameters<typeof BackHandler.addEventListener>[1][] = [];
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_e, handler) => {
      handlers.push(handler);
      return { remove: jest.fn(() => void handlers.splice(handlers.indexOf(handler), 1)) };
    });
    return () => handlers[handlers.length - 1]({} as never);
  };

  it('shows the discounted plan with the regular price crossed out, then returns on "No thanks"', async () => {
    const press = pressBack();
    await renderPaywall();
    expect(screen.queryByTestId('exit-offer')).toBeNull();

    await act(async () => void press());
    expect(screen.getByTestId('exit-offer')).toBeTruthy();
    expect(screen.getByText('Wait. One-time offer.')).toBeTruthy();
    expect(screen.getByText('$19.99 per year.')).toBeTruthy();
    expect(screen.getByText('Regular price $39.99')).toBeTruthy();
    expect(screen.getByText('Save 50%')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('exit-offer-decline'));
    expect(screen.queryByTestId('exit-offer')).toBeNull();
    expect(screen.getByTestId('paywall-cta')).toBeTruthy(); // still the paywall, still locked
  });

  it('buys the discounted plan from the exit offering', async () => {
    const press = pressBack();
    const client = fakeClient();
    const h = await renderPaywall(client);
    await act(async () => void press());
    await fireEvent.press(screen.getByTestId('exit-offer-cta'));
    await act(async () => {});
    expect(client.purchase).toHaveBeenCalledWith('exit_offer', '$rc_annual');
    expect(h.onEntitlement).toHaveBeenCalled();
  });

  it('is not offered when the exit offering is missing', async () => {
    const press = pressBack();
    const client = fakeClient({
      getOfferings: jest.fn(async () => ({ current: offering(), byId: { default: offering() } })),
    });
    await renderPaywall(client);
    expect(press()).toBe(false);
  });
});

describe('buildTimeline', () => {
  const t = copy.timeline;

  it('is today → reminder the day before → trial ends', () => {
    expect(buildTimeline(3, t).map((s) => s.label)).toEqual(['Today', 'Day 2', 'Day 3']);
    expect(buildTimeline(7, t).map((s) => s.label)).toEqual(['Today', 'Day 6', 'Day 7']);
  });

  it('skips the reminder for a one-day trial', () => {
    expect(buildTimeline(1, t).map((s) => s.label)).toEqual(['Today', 'Day 1']);
  });
});
