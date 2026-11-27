export type KeyValueStore = {
  get: (key: string) => string | null;
  set: (key: string, value: string) => void;
};

export type ExperimentProvider = {
  /** Sticky: a user keeps the variant they were first assigned. */
  getVariant: (experiment: string, variants: string[], weights?: number[]) => string;
};

/**
 * Local, persisted assignment. Swap for a remote provider (e.g. Firebase Remote Config)
 * by implementing `ExperimentProvider`; callers don't change.
 */
export function createLocalExperimentProvider(
  store: KeyValueStore,
  random: () => number = Math.random,
): ExperimentProvider {
  return {
    getVariant: (experiment, variants, weights) => {
      if (variants.length === 0) throw new Error(`experiment "${experiment}" has no variants`);
      const key = `experiment:${experiment}`;
      const saved = store.get(key);
      if (saved !== null && variants.includes(saved)) return saved;

      const w = weights && weights.length === variants.length ? weights : variants.map(() => 1);
      const total = w.reduce((sum, n) => sum + n, 0);
      let roll = random() * total;
      let picked = variants[variants.length - 1];
      for (let i = 0; i < variants.length; i++) {
        roll -= w[i];
        if (roll < 0) {
          picked = variants[i];
          break;
        }
      }
      store.set(key, picked);
      return picked;
    },
  };
}
