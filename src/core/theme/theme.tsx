import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { TextStyle } from 'react-native';

import {
  colors as defaultColors,
  fontFamilies as defaultFontFamilies,
  layout,
  motion,
  radii,
  spacing,
  typography,
  type FontWeightToken,
  type TextVariant,
} from './tokens';

/** The only things a product may change. */
export type ThemeOverrides = {
  colors?: Partial<Record<'accent' | 'accentMuted' | 'textOnAccent', string>>;
  fontFamilies?: Partial<Record<FontWeightToken, string>>;
};

export type Theme = {
  colors: Record<keyof typeof defaultColors, string>;
  text: Record<TextVariant, TextStyle>;
  spacing: typeof spacing;
  radii: typeof radii;
  layout: typeof layout;
  motion: typeof motion;
};

export function createTheme(overrides: ThemeOverrides = {}): Theme {
  const colors = { ...defaultColors, ...overrides.colors };
  const families = { ...defaultFontFamilies, ...overrides.fontFamilies };

  const text = {} as Record<TextVariant, TextStyle>;
  for (const variant of Object.keys(typography) as TextVariant[]) {
    const { weight, ...style } = typography[variant];
    text[variant] = { ...style, fontFamily: families[weight] };
  }

  return { colors, text, spacing, radii, layout, motion };
}

const ThemeContext = createContext<Theme>(createTheme());

export function ThemeProvider({
  overrides,
  children,
}: {
  overrides?: ThemeOverrides;
  children: ReactNode;
}) {
  const theme = useMemo(() => createTheme(overrides), [overrides]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}
