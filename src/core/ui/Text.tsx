import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

import { useTheme } from '../theme/theme';
import type { ColorToken, TextVariant } from '../theme/tokens';

export type TextProps = RNTextProps & {
  variant?: TextVariant;
  color?: ColorToken;
};

export function Text({ variant = 'body', color = 'text', style, ...rest }: TextProps) {
  const theme = useTheme();
  return <RNText {...rest} style={[theme.text[variant], { color: theme.colors[color] }, style]} />;
}
