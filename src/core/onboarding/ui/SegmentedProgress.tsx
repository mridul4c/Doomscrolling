import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useTheme } from '../../theme/theme';
import type { PhaseProgress } from '../engine';

function Segment({ fill }: { fill: number }) {
  const { colors, motion, radii } = useTheme();
  const value = useSharedValue(fill);

  useEffect(() => {
    value.set(withTiming(fill, { duration: motion.slow }));
  }, [fill, motion.slow, value]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${value.get() * 100}%` }));

  return (
    <View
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

/** One bar per phase, so a long quiz reads as a few short parts. */
export function SegmentedProgress({ progress }: { progress: PhaseProgress }) {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(progress.overall * 100) }}
      style={styles.row}
      testID="onboarding-progress"
    >
      {progress.segments.map((fill, index) => (
        <Segment key={index} fill={fill} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row', gap: 6 },
  track: { flex: 1, height: 6, overflow: 'hidden' },
  fill: { height: '100%' },
});
