import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/core/theme';

/** Made-up posts: picture height and whether it is a video. No real app's design is copied. */
const POSTS = [
  { height: 108, video: true },
  { height: 140, video: false },
  { height: 84, video: true },
  { height: 124, video: false },
] as const;
const POST_CHROME = 100; // author row, reactions row, paddings, gaps and the space below
const LOOP_HEIGHT = POSTS.reduce<number>((sum, post) => sum + post.height + POST_CHROME, 0);
const LOOP_MS = 7000;
const GLIDE = 46;

function Post({ height, video }: { height: number; video: boolean }) {
  const { colors, radii } = useTheme();
  const bar = (width: `${number}%`) => (
    <View style={{ width, height: 8, borderRadius: 4, backgroundColor: colors.placeholder }} />
  );
  return (
    <View style={[styles.post, { backgroundColor: colors.surfaceRaised, borderRadius: radii.md }]}>
      <View style={styles.row}>
        <View style={[styles.avatar, { backgroundColor: colors.placeholder }]} />
        {bar('38%')}
      </View>
      <View
        style={[
          styles.picture,
          { height, borderRadius: radii.sm, backgroundColor: colors.placeholderMedia },
        ]}
      >
        {video ? (
          <Svg width={34} height={34} viewBox="0 0 24 24">
            <Circle cx="12" cy="12" r="11" fill={colors.text} fillOpacity={0.16} />
            <Path d="M10 8l6 4-6 4z" fill={colors.text} fillOpacity={0.75} />
          </Svg>
        ) : null}
      </View>
      <View style={styles.row}>
        <Svg width={18} height={18} viewBox="0 0 24 24">
          <Path
            d="M12 20s-7-4.6-9-9c-1.3-3 .6-6 3.7-6 2 0 3.6 1.1 5.3 3 1.7-1.9 3.3-3 5.3-3 3.1 0 5 3 3.7 6-2 4.4-9 9-9 9z"
            fill={colors.danger}
          />
        </Svg>
        {bar('22%')}
        {bar('30%')}
      </View>
    </View>
  );
}

/** An endless, anonymous feed. When `stopped`, it glides to a halt. Purely visual. */
export function FeedLoop({ stopped = false }: { stopped?: boolean }) {
  const { colors } = useTheme();
  const offset = useSharedValue(0);

  useEffect(() => {
    if (stopped) {
      const from = offset.get();
      cancelAnimation(offset);
      offset.set(withTiming(from - GLIDE, { duration: 700, easing: Easing.out(Easing.cubic) }));
      return;
    }
    offset.set(
      withRepeat(withTiming(-LOOP_HEIGHT, { duration: LOOP_MS, easing: Easing.linear }), -1, false),
    );
    return () => cancelAnimation(offset);
  }, [stopped, offset]);

  const style = useAnimatedStyle(() => ({ transform: [{ translateY: offset.get() }] }));

  return (
    <View
      style={styles.window}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View style={style}>
        {/* Three copies, so gliding to a stop near the end of the loop never runs out of feed. */}
        {[...POSTS, ...POSTS, ...POSTS].map((post, index) => (
          <Post key={index} height={post.height} video={post.video} />
        ))}
      </Animated.View>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <LinearGradient id="feed-fade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.bg} stopOpacity={0.85} />
            <Stop offset="0.22" stopColor={colors.bg} stopOpacity={0} />
            <Stop offset="0.62" stopColor={colors.bg} stopOpacity={0} />
            <Stop offset="1" stopColor={colors.bg} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#feed-fade)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  window: { flex: 1, overflow: 'hidden' },
  // The gap below is a fixed height so one loop is exactly LOOP_HEIGHT and the repeat is seamless.
  post: { padding: 12, gap: 10, marginBottom: 14 },
  picture: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 21 },
  avatar: { width: 21, height: 21, borderRadius: 11 },
});
