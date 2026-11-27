import { useEffect, useState } from 'react';

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

/** Animates 0 → target over `durationMs`. With `enabled` false the final value is returned at once. */
export function useCountUp(target: number, durationMs = 1200, enabled = true): number {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!enabled || durationMs <= 0) return;
    const start = Date.now();
    let frame = 0;
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / durationMs);
      setValue(target * easeOutCubic(t));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, durationMs, enabled]);

  return enabled && durationMs > 0 ? value : target;
}
