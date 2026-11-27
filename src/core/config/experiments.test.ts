import type { KeyValueStore } from '../storage/kv';
import { createLocalExperimentProvider } from './experiments';

function memoryStore(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    get: (k) => data.get(k) ?? null,
    set: (k, v) => void data.set(k, v),
    remove: (k) => void data.delete(k),
    clear: () => data.clear(),
  };
}

describe('createLocalExperimentProvider', () => {
  it('assigns once and stays sticky', () => {
    const store = memoryStore();
    const rolls = [0.9, 0.1];
    const provider = createLocalExperimentProvider(store, () => rolls.shift() ?? 0);

    expect(provider.getVariant('onboarding', ['control', 'b'])).toBe('b');
    expect(provider.getVariant('onboarding', ['control', 'b'])).toBe('b');
    expect(store.data.get('experiment:onboarding')).toBe('b');
  });

  it('respects weights', () => {
    const provider = createLocalExperimentProvider(memoryStore(), () => 0.5);
    expect(provider.getVariant('x', ['a', 'b'], [1, 0])).toBe('a');
    expect(provider.getVariant('y', ['a', 'b'], [0, 1])).toBe('b');
  });

  it('reassigns when the saved variant was removed from config', () => {
    const store = memoryStore();
    store.set('experiment:onboarding', 'old');
    const provider = createLocalExperimentProvider(store, () => 0);
    expect(provider.getVariant('onboarding', ['control', 'b'])).toBe('control');
  });

  it('throws without variants', () => {
    expect(() => createLocalExperimentProvider(memoryStore()).getVariant('x', [])).toThrow();
  });
});
