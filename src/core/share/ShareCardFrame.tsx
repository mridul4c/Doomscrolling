import { useId, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '../theme/theme';
import { CardContext, CardText, unitFor } from './cardUnit';
import { CardLogo } from './CardLogo';
import { cardHeightFor, type CardFormat } from './sizes';

export type ShareCardFrameProps = {
  /** Drawn width in dp. Everything inside scales from a 360-wide design. */
  width: number;
  format: CardFormat;
  brandName: string;
  /** Small line at the bottom (a call to action, or the store URL once there is one). */
  footer?: string;
  children: ReactNode;
};

/**
 * The branded shell shared by every share card: dark gradient with an accent glow, wordmark on
 * top, footer line at the bottom, content in between.
 */
export function ShareCardFrame({
  width,
  format,
  brandName,
  footer,
  children,
}: ShareCardFrameProps) {
  const { colors } = useTheme();
  const u = unitFor(width);
  const height = cardHeightFor(format, width);
  const gradientId = useId().replace(/[^A-Za-z0-9]/g, '');
  const bg = `bg${gradientId}`;
  const glow = `glow${gradientId}`;
  const compact = format === 'square';

  return (
    <CardContext.Provider value={{ unit: u, format }}>
      <View style={{ width, height, backgroundColor: colors.bg, overflow: 'hidden' }}>
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id={bg} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.surface} />
              <Stop offset="1" stopColor={colors.bg} />
            </LinearGradient>
            <RadialGradient id={glow}>
              <Stop offset="0" stopColor={colors.accent} stopOpacity={0.34} />
              <Stop offset="1" stopColor={colors.accent} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width={width} height={height} fill={`url(#${bg})`} />
          <Circle cx={width * 0.86} cy={height * 0.1} r={width * 0.95} fill={`url(#${glow})`} />
        </Svg>

        <View style={{ flex: 1, padding: 28 * u, paddingTop: (compact ? 24 : 36) * u }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 * u }}>
            <CardLogo size={30 * u} color={colors.accent} />
            <CardText variant="bodyStrong" size={17} style={{ letterSpacing: 0.2 * u }}>
              {brandName}
            </CardText>
          </View>

          <View style={{ flex: 1, justifyContent: 'center' }}>{children}</View>

          {footer ? (
            <CardText variant="caption" color="textMuted" size={13}>
              {footer}
            </CardText>
          ) : null}
        </View>
      </View>
    </CardContext.Provider>
  );
}
