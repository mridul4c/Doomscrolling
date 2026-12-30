import { useEffect, useMemo, type ReactNode } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { track } from '@/core/analytics';
import { fillTemplate } from '@/core/config';
import { useEntitlement } from '@/core/entitlement';
import { haptics } from '@/core/haptics';
import { useOnboardingState } from '@/core/onboarding';
import { formatTrialDate } from '@/core/paywall';
import { useTheme } from '@/core/theme';
import { Button, Glow, Reveal, Screen, Text } from '@/core/ui';
import { welcomeCopy } from '@/product/config/welcomeCopy';
import { useAppData, useAppSnapshot } from '@/product/data/context';
import { parseQuizProfile } from '@/product/domain/answers';
import { buildPlan } from '@/product/domain/plan';
import { useReminders } from '@/product/reminders/context';

/**
 * Shown once, over the app, right after the first purchase or trial start: confirms what was
 * bought and points at the one thing to do now. Many trials are cancelled on the first day, so
 * the first minute should end in a first win, not an empty dashboard.
 */
export function WelcomeScreen() {
  const { colors, spacing } = useTheme();
  const data = useAppData();
  const snapshot = useAppSnapshot();
  const { answers } = useOnboardingState();
  const entitlement = useEntitlement();
  const reminders = useReminders();
  const visible = !snapshot.welcomed;

  const task = useMemo(
    () => snapshot.plan?.days[0] ?? buildPlan(parseQuizProfile(answers))[0],
    [snapshot.plan, answers],
  );

  useEffect(() => {
    if (!visible) return;
    haptics.success();
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      data.markWelcomed();
      return true;
    });
    return () => subscription.remove();
  }, [visible, data]);

  if (!visible) return null;

  const onTrial = entitlement.status === 'trial' && entitlement.expiresAt !== null;
  const reminderOn = reminders.state.permission?.status === 'granted';

  return (
    <View
      testID="welcome-screen"
      accessibilityViewIsModal
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }]}
    >
      <Screen background={<Glow strength={0.24} />}>
        <View style={{ flex: 1, justifyContent: 'center', gap: spacing.xl }}>
          <Animated.View
            entering={ZoomIn.duration(360)}
            accessibilityElementsHidden
            style={{
              width: 72,
              height: 72,
              borderRadius: 36,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.accent,
            }}
          >
            <Text color="textOnAccent" style={{ fontSize: 36, lineHeight: 44 }}>
              ✓
            </Text>
          </Animated.View>
          <Text variant="title" accessibilityRole="header">
            {welcomeCopy.title}
          </Text>
          <View style={{ gap: spacing.sm }}>
            <Row index={1} testID="welcome-plan">
              <Text variant="bodyStrong">
                {onTrial
                  ? fillTemplate(welcomeCopy.trial.title, {
                      date: formatTrialDate(entitlement.expiresAt!),
                    })
                  : welcomeCopy.active.title}
              </Text>
              <Text variant="caption" color="textMuted">
                {onTrial
                  ? reminderOn
                    ? welcomeCopy.trial.on
                    : welcomeCopy.trial.off
                  : welcomeCopy.active.body}
              </Text>
            </Row>
            <Row index={3} testID="welcome-task">
              <Text variant="caption" color="accent">
                {welcomeCopy.task.title}
              </Text>
              <Text variant="bodyStrong">{task.title}</Text>
            </Row>
            <Row index={5}>
              <Text variant="bodyStrong">{welcomeCopy.urge.title}</Text>
              <Text variant="caption" color="textMuted">
                {welcomeCopy.urge.body}
              </Text>
            </Row>
          </View>
        </View>
        <View style={{ paddingBottom: spacing.lg }}>
          <Button
            label={welcomeCopy.cta}
            onPress={() => {
              track('welcome_continued', {});
              data.markWelcomed();
            }}
            testID="welcome-cta"
          />
        </View>
      </Screen>
    </View>
  );
}

function Row({ index, children, testID }: { index: number; children: ReactNode; testID?: string }) {
  const { colors, radii, spacing } = useTheme();
  return (
    <Reveal
      index={index}
      testID={testID}
      style={{
        gap: 2,
        padding: spacing.lg,
        borderRadius: radii.md,
        backgroundColor: colors.surface,
      }}
    >
      {children}
    </Reveal>
  );
}
