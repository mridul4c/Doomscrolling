import type { ThemeOverrides } from '@/core/theme';

/** App-specific branding. The only way product code influences the core theme. */
export const brand = {
  name: 'QuitScroll',
  androidPackage: 'com.uppercrustlabs.quitscroll',
  theme: {
    fontFamilies: {
      regular: 'Manrope_400Regular',
      semibold: 'Manrope_600SemiBold',
      extrabold: 'Manrope_800ExtraBold',
    },
  } satisfies ThemeOverrides,
} as const;
