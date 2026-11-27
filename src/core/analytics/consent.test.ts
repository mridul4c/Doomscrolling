import { createMemoryKv } from '@/core/storage';

import { createAnalyticsConsent } from './consent';

function setup(initial: Record<string, string> = {}, defaultEnabled = true) {
  const kv = createMemoryKv(initial);
  const applied: boolean[] = [];
  const consent = createAnalyticsConsent({
    kv,
    defaultEnabled: () => defaultEnabled,
    setCollection: (enabled) => void applied.push(enabled),
  });
  return { kv, applied, consent };
}

describe('analytics consent', () => {
  it('starts from the default until the user chooses', () => {
    expect(setup({}, true).consent.store.get().enabled).toBe(true);
    expect(setup({}, false).consent.store.get().enabled).toBe(false);
  });

  it('applies the current choice to the providers at startup, once asked', () => {
    const { consent, applied } = setup({}, false);
    expect(applied).toEqual([]); // creating it does not touch the providers
    consent.apply();
    expect(applied).toEqual([false]);
  });

  it("remembers the user's choice across launches, over the default", () => {
    const first = setup({}, false);
    first.consent.set(true);
    const second = createAnalyticsConsent({
      kv: first.kv,
      defaultEnabled: () => false,
      setCollection: () => {},
    });
    expect(second.store.get().enabled).toBe(true);

    const off = setup({ 'privacy:analytics': '0' }, true);
    expect(off.consent.store.get().enabled).toBe(false);
  });

  it('applies a change at once', () => {
    const { consent, applied } = setup({}, true);
    consent.set(false);
    consent.set(true);
    expect(applied).toEqual([false, true]);
    expect(consent.store.get().enabled).toBe(true);
  });

  it('reset goes back to the default and applies it', () => {
    const { consent, applied, kv } = setup({}, false);
    consent.set(true);
    consent.reset();
    expect(kv.get('privacy:analytics')).toBeNull();
    expect(consent.store.get().enabled).toBe(false);
    expect(applied).toEqual([true, false]);
  });
});
