import { Pressable, View } from 'react-native';

import { fillTemplate } from '../../config/template';
import { useTheme } from '../../theme/theme';
import { Text } from '../../ui/Text';
import type { PaywallCopy } from '../copy';
import { formatTrialDate, trialDates } from '../trialDates';

export type TimelineStep = {
  key: 'today' | 'reminder' | 'end';
  label: string;
  date?: string;
  body: string;
};

/** Whether the trial reminder can really be sent. Left out where notifications are not supported. */
export type ReminderControl = { on: boolean; onEnable: () => void };

/**
 * Today → reminder → first charge, with real dates from the store's trial length. The reminder row
 * appears only if the app can send one, and never promises it while notifications are off.
 */
export function buildTimeline(
  trialDays: number,
  copy: PaywallCopy['timeline'],
  options: { now: Date; price: string; period: string; reminder?: { on: boolean } },
): TimelineStep[] {
  const { now, price, period, reminder } = options;
  const dates = trialDates(trialDays, now);
  const label = (days: number) =>
    days === 1 ? copy.tomorrow : fillTemplate(copy.inDays, { days });

  const steps: TimelineStep[] = [{ key: 'today', label: copy.today, body: copy.todayBody }];
  if (reminder && dates.reminderInDays !== null && dates.reminderAt) {
    steps.push({
      key: 'reminder',
      label: label(dates.reminderInDays),
      date: formatTrialDate(dates.reminderAt),
      body: reminder.on ? copy.reminderOn : copy.reminderOff,
    });
  }
  steps.push({
    key: 'end',
    label: label(dates.endsInDays),
    date: formatTrialDate(dates.endsAt),
    body: fillTemplate(copy.endBody, { price, period }),
  });
  return steps;
}

/** How the free trial works, as a vertical list the eye can follow. */
export function TrialTimeline({
  steps,
  copy,
  reminder,
}: {
  steps: TimelineStep[];
  copy: PaywallCopy['timeline'];
  reminder?: ReminderControl;
}) {
  const { colors, radii, spacing } = useTheme();
  return (
    <View
      testID="trial-timeline"
      style={{
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.lg,
        borderRadius: radii.lg,
        backgroundColor: colors.surface,
      }}
    >
      {steps.map((step, index) => {
        const last = index === steps.length - 1;
        const first = index === 0;
        const canEnable = step.key === 'reminder' && reminder && !reminder.on;
        return (
          <View key={step.key} style={{ flexDirection: 'row', gap: spacing.md }}>
            <View style={{ alignItems: 'center', width: 14 }}>
              <View
                style={{
                  width: 14,
                  height: 14,
                  marginTop: 3,
                  borderRadius: 7,
                  borderWidth: 2,
                  borderColor: colors.accent,
                  backgroundColor: first ? colors.accent : colors.surface,
                }}
              />
              {last ? null : (
                <View style={{ flex: 1, width: 2, backgroundColor: colors.accentMuted }} />
              )}
            </View>
            <View
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.sm,
                paddingBottom: last ? 0 : 10,
              }}
            >
              <View
                accessible
                accessibilityLabel={[step.label, step.date, step.body].filter(Boolean).join(', ')}
                style={{ flex: 1 }}
                testID={`timeline-${step.key}`}
              >
                <Text style={{ fontSize: 14, lineHeight: 19 }} variant="bodyStrong">
                  {step.date ? `${step.label} · ${step.date}` : step.label}
                </Text>
                <Text variant="caption" color="textMuted">
                  {step.body}
                </Text>
              </View>
              {canEnable ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={copy.remindMe}
                  onPress={reminder.onEnable}
                  hitSlop={10}
                  testID="timeline-remind-me"
                  style={({ pressed }) => ({
                    paddingVertical: 6,
                    paddingHorizontal: spacing.md,
                    borderRadius: radii.pill,
                    borderWidth: 1.5,
                    borderColor: colors.accent,
                    opacity: pressed ? 0.8 : 1,
                  })}
                >
                  <Text variant="caption" color="accent">
                    {copy.remindMe}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}
