import { createAnalytics } from './analytics';

// Compile-time checks: `tsc` fails this file if the event typing regresses.
describe('event typing', () => {
  const analytics = createAnalytics([]);

  it('rejects wrong params at compile time', () => {
    analytics.track('paywall_viewed', { variant: 'weekly' });
    // @ts-expect-error missing required `variant`
    analytics.track('paywall_viewed', {});
    // @ts-expect-error unknown event
    analytics.track('not_an_event', {});
    // @ts-expect-error measured results must not carry a years value
    analytics.track('result_viewed', { source: 'measured', years_bucket: 12 });
    expect(true).toBe(true);
  });
});
