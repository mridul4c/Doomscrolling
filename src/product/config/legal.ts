import type { LegalDocument } from '@/core/legal/LegalScreen';

export type LegalKind = 'terms' | 'privacy';

/**
 * Placeholders until M8 writes the real documents. The paywall already links here, as Google Play
 * requires terms and privacy links beside the subscription offer.
 */
export const legalDocuments: Record<LegalKind, LegalDocument> = {
  terms: {
    title: 'Terms of Use',
    sections: [
      { body: 'The full Terms of Use will be published here before QuitScroll is released.' },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    sections: [
      { body: 'The full Privacy Policy will be published here before QuitScroll is released.' },
    ],
  },
};

export const legalCopy = { close: 'Close' } as const;

export function isLegalKind(value: unknown): value is LegalKind {
  return value === 'terms' || value === 'privacy';
}
