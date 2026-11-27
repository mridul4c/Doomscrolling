import * as Sharing from 'expo-sharing';
import type { ComponentRef, RefObject } from 'react';
import { PixelRatio, type View } from 'react-native';
import { captureRef, releaseCapture } from 'react-native-view-shot';

import { captureSizeFor, type CardFormat } from './sizes';

/** Time the share target gets to read the file before we delete it. */
export const RELEASE_DELAY_MS = 120_000;

let lastCapture: string | null = null;

/** Deletes a temp capture (view-shot only deletes files inside the app cache). */
export function releaseCardImage(uri: string): void {
  try {
    releaseCapture(uri);
  } catch {
    // A leftover cache file is harmless; the OS clears the cache.
  }
}

/**
 * Renders the card to a PNG in the app cache at exactly 1080 px wide. The previous capture is
 * deleted first, so at most one file lingers.
 */
export async function captureCardImage(
  target: CardViewRef,
  format: CardFormat,
  fileName: string,
): Promise<string> {
  if (lastCapture) releaseCardImage(lastCapture);
  lastCapture = null;
  const { width, height } = captureSizeFor(format, PixelRatio.get());
  const uri = await captureRef(target, {
    format: 'png',
    quality: 1,
    result: 'tmpfile',
    fileName,
    width,
    height,
  });
  lastCapture = uri;
  return uri;
}

/** The host element behind a `View` ref. */
export type CardViewRef = RefObject<ComponentRef<typeof View> | null>;

export type ShareOutcome = 'opened' | 'unavailable' | 'failed';

/**
 * Opens the system share sheet. Android does not report which app was chosen or whether the user
 * finished, so `opened` means "the sheet was shown". The file is deleted after a delay, not at
 * once, because the target app reads it after the user picks it.
 */
export async function shareCardImage(uri: string, dialogTitle: string): Promise<ShareOutcome> {
  if (!(await Sharing.isAvailableAsync())) return 'unavailable';
  await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle });
  setTimeout(() => {
    releaseCardImage(uri);
    if (lastCapture === uri) lastCapture = null;
  }, RELEASE_DELAY_MS);
  return 'opened';
}
