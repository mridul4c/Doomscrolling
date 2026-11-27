export type CardFormat = 'story' | 'square';

/** Cards are laid out at this width (dp) and every size scales from it. */
export const CARD_DESIGN_WIDTH = 360;

/** Exported image size in physical pixels. Story suits Stories/Status, square suits feeds. */
export const CARD_FORMATS: Record<CardFormat, { widthPx: number; heightPx: number }> = {
  story: { widthPx: 1080, heightPx: 1920 },
  square: { widthPx: 1080, heightPx: 1080 },
};

export function cardHeightFor(format: CardFormat, width: number): number {
  const { widthPx, heightPx } = CARD_FORMATS[format];
  return (width * heightPx) / widthPx;
}

/** Largest card of `format` that fits the box, preserving aspect ratio. */
export function fitCard(
  format: CardFormat,
  availableWidth: number,
  availableHeight: number,
): { width: number; height: number } {
  if (availableWidth <= 0 || availableHeight <= 0) return { width: 0, height: 0 };
  const { widthPx, heightPx } = CARD_FORMATS[format];
  const scale = Math.min(availableWidth / widthPx, availableHeight / heightPx);
  return { width: Math.floor(widthPx * scale), height: Math.floor(heightPx * scale) };
}

/**
 * `captureRef` sizes are in logical pixels (Expo docs): divide the target by the device pixel
 * ratio so the exported file is exactly 1080 px wide on every device.
 */
export function captureSizeFor(
  format: CardFormat,
  pixelRatio: number,
): { width: number; height: number } {
  const { widthPx, heightPx } = CARD_FORMATS[format];
  const ratio = pixelRatio > 0 ? pixelRatio : 1;
  return { width: widthPx / ratio, height: heightPx / ratio };
}
