import { act, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import { createAnalytics, initAnalytics } from '@/core/analytics';
import { createLocalExperimentProvider } from '@/core/config';
import { ErrorScreen } from '@/core/ui';
import { LegalScreen } from '@/core/legal/LegalScreen';
import { initOnboardingState, OnboardingFlow, setOnboardingAnswer } from '@/core/onboarding';
import { setOnboardingStep } from '@/core/onboarding/state';
import { PaywallScreen, usePaywall } from '@/core/paywall';
import { fakeClient } from '@/core/paywall/testing/fixtures';
import { createMemoryKv } from '@/core/storage';
import { ThemeProvider } from '@/core/theme';
import { errorCopy } from '@/product/config/errorCopy';
import { legalCopy, legalDocuments } from '@/product/config/legal';
import { paywallCopy, paywallHeadlines } from '@/product/config/paywallCopy';
import { quizConfig } from '@/product/config/quiz';
import { STEP } from '@/product/config/ids';
import { CheckinScreen } from '@/product/features/checkin/CheckinScreen';
import { customSteps } from '@/product/features/onboarding/customSteps';
import { onboardingVisuals } from '@/product/features/onboarding/visuals';
import { PlanScreen } from '@/product/features/plan/PlanScreen';
import { ProgressScreen } from '@/product/features/progress/ProgressScreen';
import { SettingsScreen } from '@/product/features/settings/SettingsScreen';
import { TodayScreen } from '@/product/features/today/TodayScreen';
import { UrgeScreen } from '@/product/features/urge/UrgeScreen';
import { WelcomeScreen } from '@/product/features/welcome/WelcomeScreen';
import { createTestApp, quizAnswers } from '@/product/testing/appTestUtils';

import { collectUnnamed } from './a11yAudit';

/**
 * Every control a screen reader can reach must have a name, and every screen needs a heading.
 * Runs over each screen so a new unlabeled button fails here, not in a Play review.
 */

beforeEach(() => initAnalytics(createAnalytics([])));
afterEach(() => jest.useRealTimers());

/** Screens with animations or clocks run on fake timers; the paywall's store client does not. */
const withFakeTimers = () =>
  beforeEach(() => jest.useFakeTimers({ now: new Date(2026, 10, 29, 9, 0) }));

const noop = () => {};

async function audit(node: ReactElement, settle = 0) {
  await render(node);
  await act(async () => void jest.advanceTimersByTime(settle));
  return collectUnnamed(screen);
}

function appScreens() {
  const app = createTestApp();
  jest.setSystemTime(new Date(2026, 10, 27, 9, 0));
  app.data.ensurePlan(quizAnswers);
  jest.setSystemTime(new Date(2026, 10, 29, 9, 0));
  app.data.completeTask(1);
  app.data.saveCheckin('2026-11-28', 4.5);
  app.data.logUrge({ resisted: true, durationS: 60 });
  return app;
}

describe('accessibility audit: app screens', () => {
  withFakeTimers();

  it('Today', async () => {
    const app = appScreens();
    const report = await audit(
      app.wrap(
        <TodayScreen
          onUrge={noop}
          onCheckin={noop}
          onMilestone={noop}
          devTools={{
            nextDay: noop,
            resetClock: noop,
            lock: noop,
            milestone: noop,
            testError: noop,
            testCrash: noop,
          }}
        />,
      ),
    );
    expect(report).toEqual({ unnamed: [], headings: expect.any(Number) });
    expect(report.headings).toBeGreaterThanOrEqual(1);
  });

  it('Plan', async () => {
    const report = await audit(appScreens().wrap(<PlanScreen />));
    expect(report.unnamed).toEqual([]);
    expect(report.headings).toBeGreaterThanOrEqual(1);
  });

  it('Progress', async () => {
    const report = await audit(appScreens().wrap(<ProgressScreen />));
    expect(report.unnamed).toEqual([]);
    expect(report.headings).toBeGreaterThanOrEqual(1);
  });

  it('Settings', async () => {
    const report = await audit(
      appScreens().wrap(
        <SettingsScreen
          version="1.0.0"
          analyticsEnabled
          onAnalyticsChange={noop}
          onOpenLegal={noop}
          onContact={noop}
          onManageSubscription={noop}
          onRestore={async () => 'nothing'}
          onDeleteAll={async () => {}}
        />,
      ),
    );
    expect(report.unnamed).toEqual([]);
    expect(report.headings).toBeGreaterThanOrEqual(1);
  });

  it('Check-in', async () => {
    const report = await audit(appScreens().wrap(<CheckinScreen onClose={noop} />));
    expect(report.unnamed).toEqual([]);
    expect(report.headings).toBeGreaterThanOrEqual(1);
  });

  it('Urge exercise', async () => {
    const report = await audit(
      appScreens().wrap(<UrgeScreen redirectStep="a 10-minute walk" onClose={noop} />),
      500,
    );
    expect(report.unnamed).toEqual([]);
    expect(report.headings).toBeGreaterThanOrEqual(1);
  });

  it('Welcome', async () => {
    const report = await audit(appScreens().wrap(<WelcomeScreen />));
    expect(report.unnamed).toEqual([]);
    expect(report.headings).toBe(1);
  });

  it.each(['privacy', 'terms'] as const)('%s page', async (kind) => {
    const report = await audit(
      <ThemeProvider>
        <LegalScreen
          document={legalDocuments[kind]}
          updatedLabel="Last updated"
          closeLabel={legalCopy.close}
          onClose={noop}
        />
      </ThemeProvider>,
    );
    expect(report.unnamed).toEqual([]);
    expect(report.headings).toBeGreaterThanOrEqual(1);
  });

  it('error screen', async () => {
    const report = await audit(
      <ThemeProvider>
        <ErrorScreen
          title={errorCopy.title}
          body={errorCopy.body}
          retryLabel={errorCopy.retry}
          onRetry={noop}
        />
      </ThemeProvider>,
    );
    expect(report.unnamed).toEqual([]);
    expect(report.headings).toBe(1);
  });
});

describe('accessibility audit: paywall', () => {
  const client = fakeClient(); // created once: a new client every render would reload forever

  function Host() {
    const state = usePaywall({
      client,
      exitOfferingId: 'exit_offer',
      fallbackPlan: 'weekly',
      planOrder: ['weekly', 'annual'],
      messages: paywallCopy.messages,
      onEntitlement: noop,
    });
    return (
      <ThemeProvider>
        <PaywallScreen
          state={state}
          copy={paywallCopy}
          context="new"
          renderHeadline={(remote) =>
            remote ?? paywallHeadlines.new.replace('{hours}', '16.8 hours')
          }
          onOpenLegal={noop}
          onManageSubscription={noop}
        />
      </ThemeProvider>
    );
  }

  it('names every plan, button and link', async () => {
    await render(<Host />);
    await act(async () => {});
    const report = collectUnnamed(screen);
    expect(report.unnamed).toEqual([]);
    expect(report.headings).toBeGreaterThanOrEqual(1);
  });
});

describe('accessibility audit: every onboarding step', () => {
  withFakeTimers();

  const steps = Object.values(STEP);

  it.each(steps)('step "%s"', async (stepId) => {
    const kv = createMemoryKv();
    initOnboardingState(kv);
    for (const [id, value] of Object.entries(quizAnswers)) {
      setOnboardingAnswer(id, value as string | number | string[]);
    }
    setOnboardingStep(stepId);
    const report = await audit(
      <ThemeProvider>
        <OnboardingFlow
          config={quizConfig}
          platform="android"
          experiments={createLocalExperimentProvider(kv, () => 0)}
          customSteps={customSteps}
          visuals={onboardingVisuals}
          labels={{ back: 'Back', continue: 'Continue' }}
        />
      </ThemeProvider>,
      300,
    );
    expect(report.unnamed).toEqual([]);
    expect(report.headings).toBeGreaterThanOrEqual(1);
  });
});
