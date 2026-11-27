import { useCallback, useRef, useState, type ComponentRef } from 'react';
import type { View } from 'react-native';

import { recordError } from '../analytics';
import { captureCardImage, shareCardImage, type ShareOutcome } from './capture';
import type { CardFormat } from './sizes';

export type UseCardShareOptions = {
  /** Base name for the temp file, e.g. "quitscroll-result". The format is appended. */
  fileName: string;
  dialogTitle: string;
};

/**
 * Capture + share for a card rendered off-screen. `ready` turns true once the off-screen card of
 * the current format has been laid out, so a capture can never see a half-built card.
 */
export function useCardShare({ fileName, dialogTitle }: UseCardShareOptions) {
  const cardRef = useRef<ComponentRef<typeof View>>(null);
  const [laidOutFormat, setLaidOutFormat] = useState<CardFormat | null>(null);
  const [busy, setBusy] = useState(false);

  const onCardLayout = useCallback((format: CardFormat) => setLaidOutFormat(format), []);

  const share = useCallback(
    async (format: CardFormat): Promise<ShareOutcome> => {
      if (busy || laidOutFormat !== format) return 'failed';
      setBusy(true);
      try {
        const uri = await captureCardImage(cardRef, format, `${fileName}-${format}`);
        return await shareCardImage(uri, dialogTitle);
      } catch (error) {
        recordError(error, 'share card');
        return 'failed';
      } finally {
        setBusy(false);
      }
    },
    [busy, laidOutFormat, fileName, dialogTitle],
  );

  return {
    cardRef,
    busy,
    isReady: (format: CardFormat) => laidOutFormat === format,
    onCardLayout,
    share,
  };
}
