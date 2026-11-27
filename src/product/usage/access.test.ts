import { createMemoryKv } from '@/core/storage';

import { createTestUsage } from './testing';

describe('usage access flow', () => {
  it('starts as unsupported where the module is missing', () => {
    const { access } = createTestUsage({ available: false });
    expect(access.store.get().status).toBe('unsupported');
  });

  it('starts as granted or not_granted from the phone, without reporting an event', () => {
    expect(createTestUsage({ granted: true }).access.store.get().status).toBe('granted');
    const { access, events } = createTestUsage({ granted: false });
    expect(access.store.get().status).toBe('not_granted');
    expect(events).toEqual([]);
  });

  it('request() resolves at once when unsupported or already granted', async () => {
    expect(await createTestUsage({ available: false }).access.request('onboarding')).toBe(false);
    const granted = createTestUsage({ granted: true });
    expect(await granted.access.request('onboarding')).toBe(true);
    expect(granted.access.store.get().explainer).toBeNull();
  });

  it('explain → open settings → waiting → granted on return', async () => {
    const { access, phone, events } = createTestUsage({ granted: false });
    const result = access.request('onboarding');
    expect(access.store.get().explainer).toEqual({ phase: 'explain', source: 'onboarding' });

    access.openSettings();
    expect(phone.openedSettings).toHaveBeenCalledTimes(1);
    expect(access.store.get().explainer?.phase).toBe('waiting');

    phone.state.granted = true; // the user flips the switch in Settings and comes back
    access.refresh();

    expect(await result).toBe(true);
    expect(access.store.get()).toMatchObject({ status: 'granted', explainer: null });
    expect(events).toEqual([{ name: 'usage_access_granted', props: { source: 'onboarding' } }]);
  });

  it('coming back without turning it on reports denied and offers to try again', async () => {
    const { access, phone, events } = createTestUsage({ granted: false });
    void access.request('settings');
    access.openSettings();
    access.refresh(); // back, still off

    expect(access.store.get().explainer).toEqual({ phase: 'denied', source: 'settings' });
    expect(events).toEqual([{ name: 'usage_access_denied', props: { source: 'settings' } }]);

    access.openSettings(); // "Try again"
    expect(phone.openedSettings).toHaveBeenCalledTimes(2);
    expect(access.store.get().explainer?.phase).toBe('waiting');
  });

  it('"Not now" reports denied once, remembers it, and resolves false', async () => {
    const kv = createMemoryKv();
    const { access, events } = createTestUsage({ granted: false }, kv);
    const result = access.request('onboarding');
    access.decline();

    expect(await result).toBe(false);
    expect(access.store.get()).toMatchObject({ explainer: null, declined: true });
    expect(events).toEqual([{ name: 'usage_access_denied', props: { source: 'onboarding' } }]);
    expect(createTestUsage({ granted: false }, kv).access.store.get().declined).toBe(true);
  });

  it('does not report denied twice when the user declines after already being denied', () => {
    const { access, events } = createTestUsage({ granted: false });
    void access.request('settings');
    access.openSettings();
    access.refresh(); // denied (reported)
    access.decline();
    expect(events.filter((e) => e.name === 'usage_access_denied')).toHaveLength(1);
  });

  it('shares one explainer between repeated requests', async () => {
    const { access, phone } = createTestUsage({ granted: false });
    const a = access.request('onboarding');
    const b = access.request('settings');
    phone.state.granted = true;
    access.openSettings();
    access.refresh();
    expect(await Promise.all([a, b])).toEqual([true, true]);
  });

  it('notices access switched on from Android settings outside the flow', () => {
    const { access, phone, events } = createTestUsage({ granted: false });
    phone.state.granted = true;
    access.refresh();
    expect(access.store.get().status).toBe('granted');
    expect(events).toEqual([{ name: 'usage_access_granted', props: { source: 'settings' } }]);
  });

  it('notices access being switched off', () => {
    const { access, phone, events } = createTestUsage({ granted: true });
    phone.state.granted = false;
    access.refresh();
    expect(access.store.get().status).toBe('not_granted');
    expect(events).toEqual([]);
  });

  it('refresh with nothing changed is quiet', () => {
    const { access, events } = createTestUsage({ granted: true });
    const seen = jest.fn();
    access.store.subscribe(seen);
    access.refresh();
    expect(seen).not.toHaveBeenCalled();
    expect(events).toEqual([]);
  });

  it('reset forgets that the user said "not now", and closes the explainer', async () => {
    const kv = createMemoryKv();
    const { access } = createTestUsage({ granted: false }, kv);
    const request = access.request('settings');
    access.decline();
    await request;
    expect(access.store.get().declined).toBe(true);

    const pending = access.request('settings');
    access.reset();
    expect(await pending).toBe(false);
    expect(access.store.get()).toMatchObject({ declined: false, explainer: null });
    expect(kv.get('usage:declined')).toBeNull();
  });
});
