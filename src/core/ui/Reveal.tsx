import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

const STAGGER_MS = 60;

/**
 * Fades content up into place, one item after another (`index`). Reanimated turns this off by
 * itself when the system asks for reduced motion.
 */
export function Reveal({
  index = 0,
  delayMs = 0,
  style,
  children,
  testID,
}: {
  index?: number;
  /** Extra wait before the first item, e.g. until a number has counted up. */
  delayMs?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
  testID?: string;
}) {
  return (
    <Animated.View
      entering={FadeInDown.delay(delayMs + index * STAGGER_MS).duration(320)}
      style={style}
      testID={testID}
    >
      {children}
    </Animated.View>
  );
}
