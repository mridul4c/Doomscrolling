import { createContext, useContext } from 'react';
import { Text as RNText, type TextProps } from 'react-native';

import { useTheme } from '../theme/theme';
import type { ColorToken, TextVariant } from '../theme/tokens';
import { CARD_DESIGN_WIDTH, type CardFormat } from './sizes';

type CardContextValue = { unit: number; format: CardFormat };

export const CardContext = createContext<CardContextValue>({ unit: 1, format: 'story' });

/** Scale from design units (a 360-wide card) to the size the card is actually drawn at. */
export function useCardUnit(): number {
  return useContext(CardContext).unit;
}

export function useCardFormat(): CardFormat {
  return useContext(CardContext).format;
}

export function unitFor(width: number): number {
  return width / CARD_DESIGN_WIDTH;
}

export type CardTextProps = TextProps & {
  variant?: TextVariant;
  color?: ColorToken;
  /** Overrides the variant's font size, in design units. */
  size?: number;
  /** Line height as a multiple of `size` (default 1.15). Use ~0.95 for big numerals. */
  leading?: number;
};

/**
 * Text that scales with the card, and ignores the system font scale: the exported image must
 * look the same on every phone.
 */
export function CardText({
  variant = 'body',
  color = 'text',
  size,
  leading = 1.15,
  style,
  ...rest
}: CardTextProps) {
  const u = useCardUnit();
  const { text, colors } = useTheme();
  const base = text[variant];
  const fontSize = (size ?? (base.fontSize as number)) * u;
  const lineHeight = (size ? size * leading : (base.lineHeight as number)) * u;
  return (
    <RNText
      {...rest}
      allowFontScaling={false}
      style={[
        base,
        {
          color: colors[color],
          fontSize,
          lineHeight,
          letterSpacing: (base.letterSpacing ?? 0) * u,
        },
        style,
      ]}
    />
  );
}
