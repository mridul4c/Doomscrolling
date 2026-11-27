import { findCopyViolations } from '../config/copyLint';
import type { PaywallMetadata } from './types';

const MAX_LINE = 160;
const MAX_BENEFITS = 5;

function text(value: unknown, max = MAX_LINE): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > max) return undefined;
  // Remote copy is held to the same no-medical-claims rule as bundled copy.
  return findCopyViolations(trimmed).length > 0 ? undefined : trimmed;
}

/**
 * Reads the optional JSON on a RevenueCat offering (snake_case keys). Anything missing, the wrong
 * type, too long, or breaking the copy rules is dropped, so the local defaults take over.
 */
export function parsePaywallMetadata(raw: unknown): PaywallMetadata {
  if (!raw || typeof raw !== 'object') return {};
  const m = raw as Record<string, unknown>;

  const benefits = Array.isArray(m.benefits)
    ? m.benefits
        .map((b) => text(b, 100))
        .filter((b): b is string => b !== undefined)
        .slice(0, MAX_BENEFITS)
    : [];

  const out: PaywallMetadata = {
    defaultPlan: text(m.default_plan, 80),
    variant: text(m.variant, 60),
    headline: text(m.headline),
    benefits: benefits.length > 0 ? benefits : undefined,
    socialProof: text(m.social_proof),
    ctaTrial: text(m.cta_trial, 40),
    ctaNoTrial: text(m.cta_no_trial, 40),
  };
  return Object.fromEntries(
    Object.entries(out).filter(([, v]) => v !== undefined),
  ) as PaywallMetadata;
}
