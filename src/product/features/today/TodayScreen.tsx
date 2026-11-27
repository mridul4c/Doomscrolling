import { useEffect, useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';

import { track } from '@/core/analytics';
import { fillTemplate } from '@/core/config';
import { useEntitlement } from '@/core/entitlement';
import { haptics } from '@/core/haptics';
import { useOnboardingState } from '@/core/onboarding';
import { useTheme } from '@/core/theme';
import { Button, LoadingScreen, Screen, ScoreRing, Text, useReduceMotion } from '@/core/ui';
import { addDays } from '@/core/time';
import { appCopy } from '@/product/config/appCopy';
import { reminderCopy } from '@/product/config/reminderCopy';
import { usageCopy } from '@/product/config/usageCopy';
import { useReminders } from '@/product/reminders/context';
import { useUsageAccess } from '@/product/usage/context';
import { useAppData, useAppSnapshot } from '@/product/data/context';
import { useAppToday } from '@/product/clock';
import { formatDecimal } from '@/product/domain/calc';
import { formatHoursShort, formatMinutesCompact } from '@/product/domain/format';
import { buildTodayModel } from '@/product/domain/today';

export type MilestoneRequest = { day: number; hours: number; streak: number };

export type TodayScreenProps = {
  onUrge: () => void;
  /** Opens the screen-time check-in, for today or (with a date) another day. */
  onCheckin: (date?: string) => void;
  onMilestone: (request: MilestoneRequest) => void;
  /** Dev builds only. */
  devTools?: {
    nextDay: () => void;
    resetClock: () => void;
    lock?: () => void;
    milestone?: (day: 7 | 14 | 30) => void;
    /** Sends a handled error to crash reporting, to check Crashlytics is connected. */
    testError?: () => void;
    /** Throws an unhandled error after a moment, to check fatal crash reporting. */
    testCrash?: () => void;
  };
};

const copy = appCopy.today;

function hoursLabel(hours: number): string {
  const text = formatDecimal(hours);
  return `${text} ${text === '1' ? copy.hoursUnitOne : copy.hoursUnitMany}`;
}

export function TodayScreen({ onUrge, onCheckin, onMilestone, devTools }: TodayScreenProps) {
  const { colors, motion, radii, spacing } = useTheme();
  const data = useAppData();
  const snapshot = useAppSnapshot();
  const today = useAppToday();
  const { answers } = useOnboardingState();
  const usage = useUsageAccess();
  const entitlement = useEntitlement();
  const reminders = useReminders();
  const reduceMotion = useReduceMotion();

  // The plan starts the first time the user lands here after the paywall: today is day 1.
  useEffect(() => {
    if (!snapshot.plan) data.ensurePlan(answers);
  }, [snapshot.plan, data, answers]);

  const model = useMemo(() => buildTodayModel(snapshot, today), [snapshot, today]);
  if (!model) return <LoadingScreen />;

  const completeTask = () => {
    if (!model.task || model.taskDone) return;
    haptics.success();
    data.completeTask(model.task.day);
    track('task_completed', { day: model.task.day, task_id: model.task.taskId });
  };

  const card = {
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    gap: spacing.sm,
  } as const;

  // Cards slide in one after another; with reduced motion they simply appear.
  const enter = (index: number) =>
    reduceMotion ? undefined : FadeInDown.delay(index * 60).duration(motion.base);

  // The paywall promises a reminder before a free trial ends, which needs notifications.
  const showTrialPrompt =
    entitlement.status === 'trial' &&
    entitlement.willRenew !== false &&
    reminders.state.supported &&
    reminders.state.permission !== null &&
    reminders.state.permission.status !== 'granted' &&
    !reminders.state.trialPromptDismissed;

  const askForTrialReminder = async () => {
    const result = await reminders.requestPermission();
    if (result === 'blocked') reminders.openSystemSettings();
  };

  const streakText =
    model.streak.current > 0
      ? fillTemplate(copy.streakDays, { days: model.streak.current })
      : copy.savedEmpty;

  return (
    <Screen>
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: spacing.lg,
          paddingBottom: spacing.lg,
          gap: spacing.lg,
        }}
        testID="today-screen"
      >
        <Text variant="caption" color="textMuted" accessibilityRole="header" testID="today-day">
          {fillTemplate(copy.dayOf, { day: model.planDay })}
        </Text>

        {/* Phone score */}
        <Animated.View
          entering={enter(0)}
          style={{ ...card, flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}
        >
          <ScoreRing
            size={116}
            score={model.score}
            label={copy.scoreLabel}
            accessibilityLabel={
              model.score === null
                ? copy.scoreA11yEmpty
                : fillTemplate(copy.scoreA11y, { score: model.score })
            }
          />
          <View style={{ flex: 1, gap: spacing.xs }}>
            <Text variant="bodyStrong" testID="score-hint">
              {model.usedHours === null
                ? copy.scoreEmpty
                : fillTemplate(copy.scoreHint, {
                    used: formatHoursShort(model.usedHours),
                    target: formatHoursShort(model.targetHours),
                  })}
            </Text>
            {model.usedSource === 'tracked' ? (
              <Text variant="caption" color="textMuted" testID="tracked-note">
                {usageCopy.todayCard.trackedNote}
              </Text>
            ) : null}
          </View>
        </Animated.View>

        {/* Task */}
        {model.planComplete ? (
          <Animated.View entering={enter(1)} style={card} testID="plan-complete">
            <Text variant="heading">{copy.completeTitle}</Text>
            <Text color="textMuted">
              {fillTemplate(copy.completeBody, { hours: hoursLabel(model.hoursWon) })}
            </Text>
          </Animated.View>
        ) : model.task ? (
          <Animated.View entering={enter(1)} style={card} testID="task-card">
            <Text variant="caption" color="accent">
              {copy.taskHeading}
            </Text>
            <Text variant="heading" testID="task-title">
              {model.task.title}
            </Text>
            <Text color="textMuted">{model.task.detail}</Text>
            {model.task.minutes ? (
              <Text variant="caption" color="textMuted">
                {fillTemplate(copy.taskMinutes, { minutes: model.task.minutes })}
              </Text>
            ) : null}
            {model.taskDone ? (
              <Animated.View
                entering={reduceMotion ? undefined : ZoomIn.duration(motion.base)}
                style={{ gap: 2, marginTop: spacing.xs }}
                testID="task-done-note"
              >
                <Text variant="bodyStrong" color="accent">
                  ✓ {copy.taskDone}
                </Text>
                <Text variant="caption" color="textMuted">
                  {copy.taskDoneHint}
                </Text>
              </Animated.View>
            ) : (
              <Button
                label={copy.markDone}
                onPress={completeTask}
                testID="task-done"
                style={{ marginTop: spacing.xs }}
              />
            )}
          </Animated.View>
        ) : null}

        {/* Stats */}
        <Animated.View entering={enter(2)} style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Stat
            label={copy.streakLabel}
            value={streakText}
            sub={
              model.streak.longest > 0
                ? fillTemplate(copy.streakLongest, { days: model.streak.longest })
                : undefined
            }
            testID="streak-value"
          />
          <Stat
            label={copy.savedLabel}
            value={
              model.minutesSavedToday === null
                ? copy.savedEmpty
                : formatMinutesCompact(model.minutesSavedToday)
            }
            testID="saved-value"
          />
          <Stat
            label={copy.wonLabel}
            value={formatHoursShort(model.hoursWon)}
            testID="hours-won-value"
          />
        </Animated.View>

        {/* Free trial: offer the reminder the paywall promised, if notifications are off */}
        {showTrialPrompt ? (
          <Animated.View entering={enter(3)} style={card} testID="trial-prompt">
            <Text variant="bodyStrong">{reminderCopy.trialPrompt.title}</Text>
            <Text color="textMuted">{reminderCopy.trialPrompt.body}</Text>
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Button
                label={reminderCopy.trialPrompt.action}
                onPress={() => void askForTrialReminder()}
                testID="trial-prompt-allow"
                style={{ flex: 1 }}
              />
              <Button
                variant="secondary"
                label={reminderCopy.trialPrompt.dismiss}
                onPress={reminders.dismissTrialPrompt}
                testID="trial-prompt-dismiss"
                style={{ flex: 1 }}
              />
            </View>
          </Animated.View>
        ) : null}

        {/* Automatic tracking: offered until the user turns it on or says not now */}
        {usage.state.status === 'not_granted' && !usage.state.declined ? (
          <View style={card} testID="usage-card">
            <Text variant="bodyStrong">{usageCopy.todayCard.title}</Text>
            <Text color="textMuted">{usageCopy.todayCard.body}</Text>
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Button
                label={usageCopy.todayCard.turnOn}
                onPress={() => void usage.request('settings')}
                testID="usage-turn-on"
                style={{ flex: 1 }}
              />
              <Button
                variant="secondary"
                label={usageCopy.todayCard.later}
                onPress={usage.decline}
                testID="usage-later"
                style={{ flex: 1 }}
              />
            </View>
          </View>
        ) : null}

        {/* Milestone */}
        {model.milestone ? (
          <View
            testID="milestone-card"
            style={{
              ...card,
              borderWidth: 2,
              borderColor: colors.accent,
              backgroundColor: colors.accentMuted,
            }}
          >
            <Text variant="heading">
              {fillTemplate(copy.milestoneTitle, { day: model.milestone })}
            </Text>
            <Text color="textMuted">
              {fillTemplate(copy.milestoneBody, { hours: hoursLabel(model.hoursWon) })}
            </Text>
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Button
                label={copy.milestoneShare}
                onPress={() =>
                  onMilestone({
                    day: model.milestone!,
                    hours: model.hoursWon,
                    streak: model.streak.longest,
                  })
                }
                testID="milestone-share"
                style={{ flex: 1 }}
              />
              <Button
                variant="secondary"
                label={copy.milestoneLater}
                onPress={() => data.markMilestoneHandled(model.milestone!)}
                testID="milestone-dismiss"
                style={{ flex: 1 }}
              />
            </View>
          </View>
        ) : null}

        {/* Actions: manual check-ins are the fallback, so they step aside when the phone is tracked */}
        <View style={{ gap: spacing.sm }}>
          {model.usedSource !== 'tracked' ? (
            <Button
              variant="secondary"
              label={model.usedHours === null ? copy.checkin : copy.checkinEdit}
              onPress={() => onCheckin()}
              testID="checkin-button"
            />
          ) : null}
          {model.canLogYesterday ? (
            <Button
              variant="ghost"
              label={copy.checkinYesterday}
              onPress={() => onCheckin(addDays(today, -1))}
              testID="checkin-yesterday"
            />
          ) : null}
        </View>

        {devTools ? (
          <View style={{ gap: spacing.sm, paddingTop: spacing.lg }} testID="dev-tools">
            <Text variant="caption" color="textMuted">
              {copy.devHeading}
            </Text>
            <Button
              variant="secondary"
              label={copy.devNextDay}
              onPress={devTools.nextDay}
              testID="dev-next-day"
            />
            <Button
              variant="ghost"
              label={copy.devResetClock}
              onPress={devTools.resetClock}
              testID="dev-reset-clock"
            />
            {([7, 14, 30] as const).map((day) => (
              <Button
                key={day}
                variant="ghost"
                label={fillTemplate(copy.devMilestone, { day })}
                onPress={() => devTools.milestone?.(day)}
                testID={`dev-milestone-${day}`}
              />
            ))}
            {devTools.testError ? (
              <Button
                variant="ghost"
                label={copy.devTestError}
                onPress={devTools.testError}
                testID="dev-test-error"
              />
            ) : null}
            {devTools.testCrash ? (
              <Button
                variant="ghost"
                label={copy.devTestCrash}
                onPress={devTools.testCrash}
                testID="dev-test-crash"
              />
            ) : null}
            {devTools.lock ? (
              <Button
                variant="ghost"
                label={copy.devLock}
                onPress={devTools.lock}
                testID="dev-lock"
              />
            ) : null}
          </View>
        ) : null}
      </ScrollView>

      {/* Always in reach: this is the button for the moment the urge hits. */}
      <View style={{ paddingTop: spacing.sm, paddingBottom: spacing.md }}>
        <Button label={copy.urgeButton} onPress={onUrge} testID="urge-button" />
      </View>
    </Screen>
  );
}

function Stat({
  label,
  value,
  sub,
  testID,
}: {
  label: string;
  value: string;
  sub?: string;
  testID: string;
}) {
  const { colors, radii, spacing } = useTheme();
  return (
    <View
      style={{
        flex: 1,
        padding: spacing.md,
        borderRadius: radii.md,
        backgroundColor: colors.surface,
        gap: 2,
      }}
    >
      <Text variant="caption" color="textMuted" style={{ fontSize: 12, lineHeight: 16 }}>
        {label}
      </Text>
      <Text
        variant="heading"
        testID={testID}
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{ fontSize: 20, lineHeight: 26 }}
      >
        {value}
      </Text>
      {sub ? (
        <Text variant="caption" color="textMuted" style={{ fontSize: 11, lineHeight: 14 }}>
          {sub}
        </Text>
      ) : null}
    </View>
  );
}
