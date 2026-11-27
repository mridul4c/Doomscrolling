import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { track } from '@/core/analytics';
import { fillTemplate } from '@/core/config';
import { haptics } from '@/core/haptics';
import { useTheme } from '@/core/theme';
import { Button, Screen, Text, useReduceMotion } from '@/core/ui';
import { appCopy } from '@/product/config/appCopy';
import { BREATH, URGE_EXERCISE_SECONDS } from '@/product/config/calc';
import { useAppData } from '@/product/data/context';
import { breathPhase } from '@/product/domain/breath';

const copy = appCopy.urge;
const TOTAL_MS = URGE_EXERCISE_SECONDS * 1000;
const CIRCLE = 200;

/**
 * "I want to scroll": a 60-second paced-breathing pause with a nudge toward something else to do.
 * Finishing it logs an urge resisted; stopping early logs one that was not.
 */
export function UrgeScreen({
  redirectStep,
  onClose,
}: {
  redirectStep: string;
  onClose: () => void;
}) {
  const { colors, spacing } = useTheme();
  const data = useAppData();
  const reducedMotion = useReduceMotion();
  const [startedAt] = useState(() => Date.now());
  const [elapsed, setElapsed] = useState(0);
  const [resistedCount, setResistedCount] = useState<number | null>(null);
  const finished = useRef(false);

  const finish = useCallback(
    (resisted: boolean) => {
      if (finished.current) return;
      finished.current = true;
      const durationS = Math.min(
        URGE_EXERCISE_SECONDS,
        Math.round((Date.now() - startedAt) / 1000),
      );
      data.logUrge({ resisted, durationS });
      track('urge_logged', { resisted, duration_s: durationS });
      if (resisted) {
        haptics.success();
        setResistedCount(data.store.get().urges.filter((u) => u.resisted).length);
      } else {
        onClose();
      }
    },
    [data, startedAt, onClose],
  );

  // Clock: based on real time, so backgrounding the app does not stretch the exercise.
  useEffect(() => {
    if (resistedCount !== null) return;
    const id = setInterval(() => {
      const e = Date.now() - startedAt;
      setElapsed(e);
      if (e >= TOTAL_MS) finish(true);
    }, 250);
    return () => clearInterval(id);
  }, [resistedCount, startedAt, finish]);

  // Android back while breathing counts as stopping early.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (resistedCount !== null) return false;
      finish(false);
      return true;
    });
    return () => subscription.remove();
  }, [resistedCount, finish]);

  // The breathing circle grows on the way in, holds, and shrinks on the way out.
  const scale = useSharedValue(0.6);
  useEffect(() => {
    if (reducedMotion || resistedCount !== null) {
      cancelAnimation(scale);
      scale.set(0.8);
      return;
    }
    scale.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: BREATH.inhaleMs, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: BREATH.holdMs }),
          withTiming(0.6, { duration: BREATH.exhaleMs, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
      ),
    );
    return () => cancelAnimation(scale);
  }, [reducedMotion, resistedCount, scale]);
  const circleStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  if (resistedCount !== null) {
    return (
      <Screen>
        <View style={{ flex: 1, justifyContent: 'center', gap: spacing.lg }} testID="urge-done">
          <Text variant="title" accessibilityRole="header">
            {copy.doneTitle}
          </Text>
          <Text color="textMuted" testID="urge-count">
            {fillTemplate(resistedCount === 1 ? copy.doneBody : copy.doneBodyMany, {
              count: resistedCount,
            })}
          </Text>
          <Text variant="bodyStrong" color="accent">
            {fillTemplate(copy.doneRedirect, { step: redirectStep })}
          </Text>
        </View>
        <View style={{ paddingBottom: spacing.lg }}>
          <Button label={copy.back} onPress={onClose} testID="urge-back" />
        </View>
      </Screen>
    );
  }

  const phase = breathPhase(elapsed).phase;
  const secondsLeft = Math.max(0, Math.ceil((TOTAL_MS - elapsed) / 1000));

  return (
    <Screen>
      <View
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xxl }}
        testID="urge-screen"
      >
        <Text variant="question" accessibilityRole="header">
          {copy.title}
        </Text>

        <View
          style={{ width: CIRCLE, height: CIRCLE, alignItems: 'center', justifyContent: 'center' }}
        >
          <Animated.View
            style={[
              {
                position: 'absolute',
                width: CIRCLE,
                height: CIRCLE,
                borderRadius: CIRCLE / 2,
                backgroundColor: colors.accentMuted,
                borderWidth: 3,
                borderColor: colors.accent,
              },
              circleStyle,
            ]}
          />
          <Text variant="heading" testID="urge-phase" accessibilityLiveRegion="polite">
            {copy[phase]}
          </Text>
        </View>

        <View style={{ alignItems: 'center', gap: spacing.sm }}>
          <Text variant="numeral" testID="urge-remaining" accessibilityElementsHidden>
            {fillTemplate(copy.remaining, { seconds: secondsLeft })}
          </Text>
          <Text color="textMuted" style={{ textAlign: 'center' }}>
            {copy.redirectLead} {redirectStep}
          </Text>
        </View>
      </View>
      <View style={{ paddingBottom: spacing.lg }}>
        <Button
          variant="ghost"
          label={copy.stop}
          onPress={() => finish(false)}
          testID="urge-stop"
        />
      </View>
    </Screen>
  );
}
