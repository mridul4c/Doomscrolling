import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type AccessibilityActionEvent } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { haptics } from '../haptics';
import { useTheme } from '../theme/theme';
import { Text } from './Text';

const DEFAULT_SIZE = 168;
const TICK_MS = 300;

export type HoldButtonProps = {
  /** "Hold to commit" / shown while holding / shown when done. */
  label: string;
  holdingLabel: string;
  doneLabel: string;
  holdMs: number;
  done: boolean;
  onComplete: () => void;
  /** Diameter of the ring. */
  size?: number;
  testID?: string;
};

/**
 * A big round button that fills while it is held and completes at the end. Letting go early
 * empties it. Screen readers complete it with a normal activation, because press-and-hold is not
 * a gesture they can rely on.
 */
export function HoldButton({
  label,
  holdingLabel,
  doneLabel,
  holdMs,
  done,
  onComplete,
  size = DEFAULT_SIZE,
  testID,
}: HoldButtonProps) {
  const { colors } = useTheme();
  const round = { width: size, height: size, borderRadius: size / 2 };
  const [holding, setHolding] = useState(false);
  const fill = useSharedValue(done ? 1 : 0);
  const timers = useRef<{
    done?: ReturnType<typeof setTimeout>;
    tick?: ReturnType<typeof setInterval>;
  }>({});

  const clear = useCallback(() => {
    clearTimeout(timers.current.done);
    clearInterval(timers.current.tick);
    timers.current = {};
  }, []);
  useEffect(() => clear, [clear]);

  const complete = useCallback(() => {
    clear();
    setHolding(false);
    fill.set(withTiming(1, { duration: 120 }));
    haptics.success();
    onComplete();
  }, [clear, fill, onComplete]);

  const start = () => {
    if (done) return;
    clear();
    setHolding(true);
    haptics.light();
    fill.set(withTiming(1, { duration: holdMs, easing: Easing.linear }));
    timers.current.tick = setInterval(() => haptics.select(), TICK_MS);
    timers.current.done = setTimeout(complete, holdMs);
  };

  const release = () => {
    if (!timers.current.done) return; // already completed
    clear();
    setHolding(false);
    fill.set(withTiming(0, { duration: 220 }));
  };

  const fillStyle = useAnimatedStyle(() => ({ transform: [{ scale: fill.get() }] }));
  const text = done ? doneLabel : holding ? holdingLabel : label;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={done ? doneLabel : label}
      accessibilityState={{ disabled: done }}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={(event: AccessibilityActionEvent) => {
        if (event.nativeEvent.actionName === 'activate' && !done) complete();
      }}
      disabled={done}
      onPressIn={start}
      onPressOut={release}
      testID={testID}
      style={styles.wrap}
    >
      <View
        style={[
          styles.ring,
          round,
          { borderColor: colors.accent, backgroundColor: colors.accentMuted },
        ]}
      >
        <Animated.View
          style={[styles.fill, round, { backgroundColor: colors.accent }, fillStyle]}
        />
        {done ? (
          <Text color="textOnAccent" style={styles.check} accessibilityElementsHidden>
            ✓
          </Text>
        ) : (
          <View style={[styles.dot, { backgroundColor: colors.accent }]} />
        )}
      </View>
      <Text variant="bodyStrong" color={done ? 'accent' : 'text'}>
        {text}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ring: {
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  fill: { position: 'absolute' },
  wrap: { alignItems: 'center', gap: 16 },
  dot: { width: 28, height: 28, borderRadius: 14 },
  check: { fontSize: 64, lineHeight: 76 },
});
