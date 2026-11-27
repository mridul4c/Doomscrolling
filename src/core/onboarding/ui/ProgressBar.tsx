import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useTheme } from '../../theme/theme';

export function ProgressBar({ progress }: { progress: number }) {
  const { colors, radii, motion } = useTheme();
  const clamped = Math.min(1, Math.max(0, progress));
  const value = useSharedValue(clamped);

  useEffect(() => {
    value.set(withTiming(clamped, { duration: motion.base }));
  }, [clamped, motion.base, value]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${value.get() * 100}%` }));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={[styles.track, { backgroundColor: colors.surfaceRaised, borderRadius: radii.pill }]}
    >
      <Animated.View
        style={[
          styles.fill,
          { backgroundColor: colors.accent, borderRadius: radii.pill },
          fillStyle,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 6, overflow: 'hidden', flex: 1 },
  fill: { height: '100%' },
});
