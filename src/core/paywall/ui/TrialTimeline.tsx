import { View } from 'react-native';

import { fillTemplate } from '../../config/template';
import { useTheme } from '../../theme/theme';
import { Text } from '../../ui/Text';
import type { PaywallCopy } from '../copy';

export type TimelineStep = { key: string; label: string; body: string };

/** Today → reminder → trial ends, from the real trial length. A one-day trial has no reminder step. */
export function buildTimeline(trialDays: number, copy: PaywallCopy['timeline']): TimelineStep[] {
  const day = (n: number) => fillTemplate(copy.dayLabel, { day: n });
  const steps: TimelineStep[] = [{ key: 'today', label: copy.today, body: copy.todayBody }];
  if (trialDays >= 2) {
    steps.push({ key: 'reminder', label: day(trialDays - 1), body: copy.reminderBody });
  }
  steps.push({ key: 'end', label: day(trialDays), body: copy.endBody });
  return steps;
}

export function TrialTimeline({
  trialDays,
  copy,
}: {
  trialDays: number;
  copy: PaywallCopy['timeline'];
}) {
  const { colors, spacing } = useTheme();
  const steps = buildTimeline(trialDays, copy);
  return (
    <View
      testID="trial-timeline"
      accessible
      accessibilityLabel={steps.map((s) => `${s.label}: ${s.body}`).join('. ')}
      style={{ flexDirection: 'row', gap: spacing.sm }}
    >
      {steps.map((step, index) => (
        <View key={step.key} style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
            <View
              style={{
                width: 10,
                height: 10,
                borderRadius: 5,
                backgroundColor: index === 0 ? colors.accent : colors.border,
              }}
            />
            {index < steps.length - 1 ? (
              <View style={{ flex: 1, height: 2, marginLeft: 4, backgroundColor: colors.border }} />
            ) : null}
          </View>
          <Text
            variant="caption"
            color={index === 0 ? 'accent' : 'text'}
            style={{ fontWeight: '600' }}
          >
            {step.label}
          </Text>
          <Text
            variant="caption"
            color="textMuted"
            numberOfLines={1}
            style={{ fontSize: 12, lineHeight: 16 }}
          >
            {step.body}
          </Text>
        </View>
      ))}
    </View>
  );
}
