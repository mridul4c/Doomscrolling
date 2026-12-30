import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { haptics } from '@/core/haptics';
import type { CustomStepProps } from '@/core/onboarding';
import { StepLayout } from '@/core/onboarding/ui/StepLayout';
import { useTheme } from '@/core/theme';
import { Button, Reveal, Text } from '@/core/ui';
import { hookCopy } from '@/product/config/onboardingCopy';

import { FeedLoop } from './visuals/FeedLoop';

/** Long enough to see the feed stop and read four words; short enough not to feel like waiting. */
const STOPPED_MS = 1100;

/** The first screen: a feed that never ends, until the user stops it. */
export function HookStep({ next }: CustomStepProps) {
  const { colors, radii, spacing } = useTheme();
  const [stopped, setStopped] = useState(false);
  const nextRef = useRef(next);
  useEffect(() => {
    nextRef.current = next;
  });

  useEffect(() => {
    if (!stopped) return;
    const timer = setTimeout(() => nextRef.current(), STOPPED_MS);
    return () => clearTimeout(timer);
  }, [stopped]);

  return (
    <StepLayout
      scroll={false}
      footer={
        <Button
          label={hookCopy.cta}
          disabled={stopped}
          onPress={() => {
            haptics.success();
            setStopped(true);
          }}
          testID="step-cta"
        />
      }
    >
      <View style={{ flex: 1, gap: spacing.lg }}>
        <View style={{ flex: 1 }}>
          <FeedLoop stopped={stopped} />
          {stopped ? (
            <View
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 0,
                bottom: 0,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Animated.View
                entering={ZoomIn.duration(260)}
                accessibilityLiveRegion="polite"
                testID="hook-stopped"
                style={{
                  paddingVertical: spacing.md,
                  paddingHorizontal: spacing.xl,
                  borderRadius: radii.pill,
                  backgroundColor: colors.accent,
                }}
              >
                <Text variant="bodyStrong" color="textOnAccent">
                  {hookCopy.stopped}
                </Text>
              </Animated.View>
            </View>
          ) : null}
        </View>
        <Reveal index={1} style={{ gap: spacing.md }}>
          <Text
            variant="display"
            accessibilityRole="header"
            style={{ fontSize: 38, lineHeight: 43, letterSpacing: -1 }}
          >
            {hookCopy.title}
          </Text>
          <Text color="textMuted">{hookCopy.body}</Text>
        </Reveal>
      </View>
    </StepLayout>
  );
}
