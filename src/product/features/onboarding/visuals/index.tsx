import { useMemo, type ComponentType } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { fillTemplate } from '@/core/config';
import type { VisualProps } from '@/core/onboarding';
import { useTheme } from '@/core/theme';
import { formatClock } from '@/core/time';
import { Reveal, Text } from '@/core/ui';
import { methodCopy, reminderPreviewCopy } from '@/product/config/onboardingCopy';
import { reminderCopy } from '@/product/config/reminderCopy';
import { REMINDER_DEFAULTS } from '@/product/config/reminders';
import { parseQuizProfile } from '@/product/domain/answers';
import { buildPlan } from '@/product/domain/plan';
import { uses24HourClock } from '@/product/reminders/clock';

import { FeedLoop } from './FeedLoop';

/** The feed again, small and framed, still going. */
function EndlessFeedVisual() {
  const { colors, radii } = useTheme();
  return (
    <View
      style={{
        height: 210,
        width: 170,
        alignSelf: 'center',
        borderRadius: radii.lg,
        borderWidth: 2,
        borderColor: colors.border,
        padding: 8,
        overflow: 'hidden',
      }}
    >
      <FeedLoop />
    </View>
  );
}

function MethodIcon({ name }: { name: (typeof methodCopy)[number]['icon'] }) {
  const { colors } = useTheme();
  const line = {
    stroke: colors.accent,
    strokeWidth: 2.2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };
  return (
    <Svg width={26} height={26} viewBox="0 0 24 24" accessibilityElementsHidden>
      {name === 'task' ? (
        <>
          <Circle cx="12" cy="12" r="9" {...line} />
          <Path d="M8 12.5l2.8 2.8L16 9.5" {...line} />
        </>
      ) : null}
      {name === 'pause' ? (
        <>
          <Circle cx="12" cy="12" r="9" {...line} />
          <Line x1="10" y1="9" x2="10" y2="15" {...line} />
          <Line x1="14" y1="9" x2="14" y2="15" {...line} />
        </>
      ) : null}
      {name === 'chart' ? (
        <>
          <Rect x="4" y="13" width="3.5" height="7" rx="1" {...line} />
          <Rect x="10.2" y="9" width="3.5" height="11" rx="1" {...line} />
          <Rect x="16.5" y="4" width="3.5" height="16" rx="1" {...line} />
        </>
      ) : null}
    </Svg>
  );
}

/** What the plan is made of. */
function MethodVisual() {
  const { colors, radii, spacing } = useTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      {methodCopy.map((item, index) => (
        <Reveal
          key={item.icon}
          index={index * 2}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.lg,
            padding: spacing.lg,
            borderRadius: radii.md,
            backgroundColor: colors.surface,
          }}
        >
          <MethodIcon name={item.icon} />
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong">{item.title}</Text>
            <Text variant="caption" color="textMuted">
              {item.body}
            </Text>
          </View>
        </Reveal>
      ))}
    </View>
  );
}

/** The real first reminder, with the user's own Day 1 task, before Android asks for permission. */
function ReminderPreviewVisual({ answers }: VisualProps) {
  const { colors, radii, spacing } = useTheme();
  const firstTask = useMemo(() => buildPlan(parseQuizProfile(answers))[0], [answers]);
  const title = fillTemplate(reminderCopy.morning.title, { day: 1, task: firstTask.title });
  return (
    <Reveal
      index={1}
      style={{
        flexDirection: 'row',
        gap: spacing.md,
        padding: spacing.lg,
        borderRadius: radii.lg,
        backgroundColor: colors.surfaceRaised,
      }}
    >
      <View
        accessible
        accessibilityLabel={fillTemplate(reminderPreviewCopy.a11y, { title })}
        style={{ flex: 1, flexDirection: 'row', gap: spacing.md }}
        testID="reminder-preview"
      >
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            borderWidth: 5,
            borderColor: colors.accent,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: colors.accent }} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="caption" color="textMuted">
            {`${reminderPreviewCopy.app} · ${formatClock(REMINDER_DEFAULTS.morning, uses24HourClock())}`}
          </Text>
          <Text variant="bodyStrong" style={{ fontSize: 15, lineHeight: 20 }}>
            {title}
          </Text>
          <Text variant="caption" color="textMuted">
            {reminderCopy.morning.body}
          </Text>
        </View>
      </View>
    </Reveal>
  );
}

/** Keys match `visual` in the quiz config. */
export const onboardingVisuals: Record<string, ComponentType<VisualProps>> = {
  endless_feed: EndlessFeedVisual,
  method: MethodVisual,
  reminder_preview: ReminderPreviewVisual,
};
