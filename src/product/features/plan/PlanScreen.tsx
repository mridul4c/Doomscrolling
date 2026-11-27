import { useMemo } from 'react';
import { View } from 'react-native';

import { fillTemplate } from '@/core/config';
import { useTheme } from '@/core/theme';
import { Screen, Text } from '@/core/ui';
import { appCopy } from '@/product/config/appCopy';
import { useAppToday } from '@/product/clock';
import { useAppSnapshot } from '@/product/data/context';
import { dayStatuses, planPosition, type DayStatus } from '@/product/domain/planState';

const copy = appCopy.plan;

const STATUS_LABEL: Record<DayStatus, string> = {
  done: copy.statusDone,
  today: copy.statusToday,
  missed: copy.statusMissed,
  locked: copy.statusLocked,
};

/** All 30 days: what is done, what is today, what was missed, what is still locked. */
export function PlanScreen() {
  const { colors, radii, spacing } = useTheme();
  const snapshot = useAppSnapshot();
  const today = useAppToday();
  const plan = snapshot.plan;

  const statuses = useMemo(() => {
    if (!plan) return [];
    const done = new Set(snapshot.completions.map((c) => c.planDay));
    return dayStatuses(planPosition(plan.startDate, today), done);
  }, [plan, snapshot.completions, today]);

  if (!plan) return <Screen>{null}</Screen>;
  const doneCount = statuses.filter((s) => s.status === 'done').length;

  return (
    <Screen scroll>
      <View
        style={{ paddingTop: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md }}
        testID="plan-screen"
      >
        <View style={{ gap: 2 }}>
          <Text variant="title" accessibilityRole="header">
            {copy.title}
          </Text>
          <Text color="textMuted" testID="plan-summary">
            {fillTemplate(copy.summary, { done: doneCount })}
          </Text>
        </View>

        {statuses.map(({ day, status }) => {
          const task = plan.days[day - 1];
          const isToday = status === 'today';
          const dim = status === 'locked' || status === 'missed';
          return (
            <View
              key={day}
              testID={`plan-row-${day}`}
              accessible
              accessibilityLabel={fillTemplate(copy.rowA11y, {
                day,
                status: STATUS_LABEL[status],
                title: task.title,
              })}
              style={{
                flexDirection: 'row',
                gap: spacing.md,
                padding: spacing.md,
                borderRadius: radii.md,
                backgroundColor: colors.surface,
                borderWidth: isToday ? 2 : 0,
                borderColor: colors.accent,
                opacity: dim ? 0.6 : 1,
              }}
            >
              <View style={{ width: 48 }}>
                <Text variant="caption" color={isToday ? 'accent' : 'textMuted'}>
                  {fillTemplate(copy.day, { day })}
                </Text>
                <Text
                  variant="caption"
                  color={status === 'done' ? 'accent' : 'textMuted'}
                  style={{ fontSize: 11, lineHeight: 14 }}
                  testID={`plan-status-${day}`}
                >
                  {status === 'done' ? '✓ ' : ''}
                  {STATUS_LABEL[status]}
                </Text>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="bodyStrong" style={{ fontSize: 15, lineHeight: 20 }}>
                  {task.title}
                </Text>
                {isToday ? (
                  <Text variant="caption" color="textMuted">
                    {task.detail}
                  </Text>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>
    </Screen>
  );
}
