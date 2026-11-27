import { useMemo } from 'react';
import { View } from 'react-native';

import { BarChart } from '@/core/charts';
import { fillTemplate } from '@/core/config';
import { useTheme } from '@/core/theme';
import { Screen, Text } from '@/core/ui';
import { appCopy } from '@/product/config/appCopy';
import { useAppToday } from '@/product/clock';
import { useAppSnapshot } from '@/product/data/context';
import { dailyHoursByDate, weekBars } from '@/product/domain/progress';
import { formatDecimal } from '@/product/domain/calc';
import { formatHoursShort } from '@/product/domain/format';
import { lastDates, weekdayIndex } from '@/core/time';
import { useOnboardingState } from '@/core/onboarding';
import { APP_NAMES } from '@/product/config/planTasks';
import { APP_PACKAGES } from '@/product/config/usage';
import { usageCopy } from '@/product/config/usageCopy';
import { parseQuizProfile } from '@/product/domain/answers';
import { appUsageTotals } from '@/product/domain/usage';
import { useUsageAccess } from '@/product/usage/context';
import { buildTodayModel } from '@/product/domain/today';

const copy = appCopy.progress;

/** Hours won, streaks, urges resisted, and the last 7 days against the baseline. */
export function ProgressScreen() {
  const { colors, radii, spacing } = useTheme();
  const snapshot = useAppSnapshot();
  const today = useAppToday();
  const { answers } = useOnboardingState();
  const usage = useUsageAccess();
  const model = useMemo(() => buildTodayModel(snapshot, today), [snapshot, today]);
  const hoursByDate = useMemo(() => dailyHoursByDate(snapshot.usage), [snapshot.usage]);
  const bars = useMemo(() => weekBars(today, hoursByDate), [today, hoursByDate]);

  const pickedApps = useMemo(() => parseQuizProfile(answers).apps, [answers]);
  const appTotals = useMemo(
    () => appUsageTotals(snapshot.appUsage, pickedApps, lastDates(today, 7)),
    [snapshot.appUsage, pickedApps, today],
  );

  if (!model) return <Screen>{null}</Screen>;
  const untracked = pickedApps.some((app) => !APP_PACKAGES[app]);

  const hasWeekData = bars.some((b) => b.hours !== null);
  const yMax = Math.max(model.baselineHours * 1.25, ...bars.map((b) => b.hours ?? 0), 1);
  const doneTasks = snapshot.completions.length;
  const days = (n: number) => (n === 1 ? copy.dayUnit : fillTemplate(copy.daysUnit, { days: n }));

  const tile = (label: string, value: string, testID: string) => (
    <View
      style={{
        flex: 1,
        minWidth: '45%',
        padding: spacing.md,
        borderRadius: radii.md,
        backgroundColor: colors.surface,
        gap: 2,
      }}
    >
      <Text variant="caption" color="textMuted">
        {label}
      </Text>
      <Text variant="heading" testID={testID}>
        {value}
      </Text>
    </View>
  );

  return (
    <Screen scroll>
      <View
        style={{ paddingTop: spacing.lg, paddingBottom: spacing.xl, gap: spacing.lg }}
        testID="progress-screen"
      >
        <Text variant="title" accessibilityRole="header">
          {copy.title}
        </Text>

        <View
          style={{
            padding: spacing.lg,
            borderRadius: radii.lg,
            backgroundColor: colors.surface,
            gap: spacing.xs,
          }}
        >
          <Text variant="caption" color="textMuted">
            {copy.wonLabel}
          </Text>
          <Text variant="display" color="accent" testID="progress-hours-won">
            {formatDecimal(model.hoursWon)}
          </Text>
          {model.hoursWon === 0 ? (
            <Text variant="caption" color="textMuted">
              {copy.wonEmpty}
            </Text>
          ) : null}
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {tile(copy.streakLabel, days(model.streak.current), 'progress-streak')}
          {tile(copy.longestLabel, days(model.streak.longest), 'progress-longest')}
          {tile(copy.urgesLabel, String(model.urgesResistedTotal), 'progress-urges')}
          {tile(copy.tasksLabel, `${doneTasks} / 30`, 'progress-tasks')}
        </View>

        <View
          style={{
            padding: spacing.lg,
            borderRadius: radii.lg,
            backgroundColor: colors.surface,
            gap: spacing.md,
          }}
        >
          <Text variant="bodyStrong">{copy.weekHeading}</Text>
          <BarChart
            bars={bars.map((b) => ({
              label: appCopy.weekdays[weekdayIndex(b.date)],
              value: b.hours,
              highlight: b.isToday,
            }))}
            yMax={yMax}
            references={[
              { value: model.baselineHours, color: 'warning' },
              { value: model.targetHours, color: 'accent' },
            ]}
            accessibilityLabel={copy.chartA11y}
          />
          {!hasWeekData ? (
            <Text variant="caption" color="textMuted" testID="progress-chart-empty">
              {copy.chartEmpty}
            </Text>
          ) : null}
          <View style={{ gap: 4 }}>
            <Legend
              color={colors.warning}
              text={fillTemplate(copy.legendBaseline, {
                hours: formatHoursShort(model.baselineHours),
              })}
            />
            <Legend
              color={colors.accent}
              text={fillTemplate(copy.legendTarget, { hours: formatHoursShort(model.targetHours) })}
            />
          </View>
        </View>

        {appTotals.length > 0 || usage.state.status === 'not_granted' ? (
          <View
            testID="progress-apps"
            style={{
              padding: spacing.lg,
              borderRadius: radii.lg,
              backgroundColor: colors.surface,
              gap: spacing.md,
            }}
          >
            <Text variant="bodyStrong">{usageCopy.apps.heading}</Text>
            {appTotals.length === 0 ? (
              <Text variant="caption" color="textMuted">
                {usageCopy.apps.empty}
              </Text>
            ) : (
              appTotals.map((row) => (
                <View key={row.app} style={{ gap: 4 }} testID={`progress-app-${row.app}`}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text>{APP_NAMES[row.app]}</Text>
                    <Text color="textMuted">
                      {fillTemplate(usageCopy.apps.perDay, {
                        hours: formatHoursShort(row.averageHours),
                      })}
                    </Text>
                  </View>
                  <View
                    style={{ height: 6, borderRadius: 3, backgroundColor: colors.surfaceRaised }}
                  >
                    <View
                      style={{
                        height: 6,
                        borderRadius: 3,
                        backgroundColor: colors.accent,
                        width: `${Math.max(4, Math.round((row.hours / appTotals[0].hours) * 100))}%`,
                      }}
                    />
                  </View>
                </View>
              ))
            )}
            {untracked ? (
              <Text variant="caption" color="textMuted">
                {usageCopy.apps.note}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>
    </Screen>
  );
}

function Legend({ color, text }: { color: string; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ width: 14, height: 3, borderRadius: 2, backgroundColor: color }} />
      <Text variant="caption" color="textMuted">
        {text}
      </Text>
    </View>
  );
}
