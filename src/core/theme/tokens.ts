/**
 * The single theme file: every colour, font, size and spacing value lives here.
 * Products override only what `ThemeOverrides` allows, via `product/config/brand.ts`.
 */

export const colors = {
  bg: '#0A0E1A',
  surface: '#121829',
  surfaceRaised: '#1B2338',
  border: '#27304A',
  text: '#F4F6FF',
  textMuted: '#9AA3BF',
  /** The one strong accent. */
  accent: '#35F0B5',
  accentMuted: 'rgba(53, 240, 181, 0.14)',
  textOnAccent: '#06130F',
  /** Functional colours (state only, never decoration). */
  danger: '#FF5D6C',
  warning: '#FFC857',
  overlay: 'rgba(5, 8, 16, 0.72)',
  /** Made-up content (the feed on the first screen): lines, and picture blocks. */
  placeholder: '#4A5682',
  placeholderMedia: '#303C64',
} as const;

export type ColorToken = keyof typeof colors;

export const fontFamilies = {
  regular: 'System',
  semibold: 'System',
  extrabold: 'System',
} as const;

export type FontWeightToken = keyof typeof fontFamilies;

/** Type scale. `weight` resolves to a font family (custom fonts need one family per weight). */
export const typography = {
  /** Hero numbers: years, hours, score. */
  display: { fontSize: 88, lineHeight: 92, letterSpacing: -2.5, weight: 'extrabold' },
  numeral: { fontSize: 56, lineHeight: 60, letterSpacing: -1.5, weight: 'extrabold' },
  /** Onboarding question titles: one size down from `title` so every step fits a 5.5" phone. */
  question: { fontSize: 28, lineHeight: 34, letterSpacing: -0.5, weight: 'extrabold' },
  title: { fontSize: 32, lineHeight: 38, letterSpacing: -0.6, weight: 'extrabold' },
  heading: { fontSize: 22, lineHeight: 28, letterSpacing: -0.2, weight: 'semibold' },
  body: { fontSize: 17, lineHeight: 24, letterSpacing: 0, weight: 'regular' },
  bodyStrong: { fontSize: 17, lineHeight: 24, letterSpacing: 0, weight: 'semibold' },
  button: { fontSize: 17, lineHeight: 22, letterSpacing: 0.1, weight: 'semibold' },
  caption: { fontSize: 13, lineHeight: 18, letterSpacing: 0.1, weight: 'regular' },
} as const satisfies Record<
  string,
  { fontSize: number; lineHeight: number; letterSpacing: number; weight: FontWeightToken }
>;

export type TextVariant = keyof typeof typography;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radii = { sm: 8, md: 14, lg: 20, pill: 999 } as const;

export const layout = {
  screenPaddingX: 20,
  maxContentWidth: 560,
  buttonHeight: 56,
  minTouchTarget: 48,
} as const;

export const motion = { fast: 150, base: 250, slow: 400 } as const;
