import { createAnalytics } from './analytics';
import type { AnalyticsProvider, CrashReporter } from './types';

function fakeProvider(name = 'fake'): jest.Mocked<AnalyticsProvider> {
  return {
    name,
    logEvent: jest.fn(),
    setUserProperty: jest.fn(),
    setCollectionEnabled: jest.fn(),
    reset: jest.fn(),
  };
}

function fakeCrash(): jest.Mocked<CrashReporter> {
  return {
    name: 'crash',
    recordError: jest.fn(),
    log: jest.fn(),
    setCollectionEnabled: jest.fn(),
  };
}

describe('createAnalytics', () => {
  it('fans typed events out to every provider with sanitised params', () => {
    const a = fakeProvider('a');
    const b = fakeProvider('b');
    const analytics = createAnalytics([a, b]);

    analytics.track('onboarding_step_viewed', { step_id: 'age', step_index: 1 });

    for (const p of [a, b]) {
      expect(p.logEvent).toHaveBeenCalledWith('onboarding_step_viewed', {
        step_id: 'age',
        step_index: 1,
      });
    }
  });

  it('allows events with only optional params to be tracked bare', () => {
    const p = fakeProvider();
    createAnalytics([p]).track('restore_tapped');
    expect(p.logEvent).toHaveBeenCalledWith('restore_tapped', {});
  });

  it('keeps going when one provider throws', () => {
    const bad = fakeProvider('bad');
    bad.logEvent.mockImplementation(() => {
      throw new Error('boom');
    });
    const good = fakeProvider('good');
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    createAnalytics([bad, good]).track('result_shared', { format: 'story' });

    expect(good.logEvent).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it('forwards consent changes to providers and crash reporters', () => {
    const p = fakeProvider();
    const c = fakeCrash();
    createAnalytics([p], [c]).setCollectionEnabled(false);
    expect(p.setCollectionEnabled).toHaveBeenCalledWith(false);
    expect(c.setCollectionEnabled).toHaveBeenCalledWith(false);
  });

  it('records errors through crash reporters only', () => {
    const p = fakeProvider();
    const c = fakeCrash();
    const error = new Error('x');
    createAnalytics([p], [c]).recordError(error, 'ctx');
    expect(c.recordError).toHaveBeenCalledWith(error, 'ctx');
    expect(p.logEvent).not.toHaveBeenCalled();
  });

  it('resets provider data', () => {
    const p = fakeProvider();
    createAnalytics([p]).reset();
    expect(p.reset).toHaveBeenCalled();
  });
});
