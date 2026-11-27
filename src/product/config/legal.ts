import type { LegalDocument } from '@/core/legal/LegalScreen';

import { generatedLegal } from '../legal/generated';

export type LegalKind = 'terms' | 'privacy';

/**
 * Generated from legal/privacy.md and legal/terms.md (`npm run build:legal`), which also produce the
 * hosted pages in site/. The paywall links here, as Google Play requires terms and privacy links
 * beside the subscription offer.
 */
export const legalDocuments: Record<LegalKind, LegalDocument> = generatedLegal;

export const legalCopy = { close: 'Close', updated: 'Last updated: {date}' } as const;

export function isLegalKind(value: unknown): value is LegalKind {
  return value === 'terms' || value === 'privacy';
}
