import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import type { AnalyzingStep } from '../../../config/onboarding';
import { haptics } from '../../../haptics';
import { useTheme } from '../../../theme/theme';
import { Text } from '../../../ui/Text';
import { ProgressBar } from '../ProgressBar';
import { StepLayout } from '../StepLayout';

/** Ticks through the checklist over `durationMs`, then calls `onDone` once. */
export function AnalyzingStepView({ step, onDone }: { step: AnalyzingStep; onDone: () => void }) {
  const { colors, spacing } = useTheme();
  const [ticked, setTicked] = useState(0);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onDoneRef.current = onDone;
  });

  useEffect(() => {
    const count = step.checklist.length;
    const slice = step.durationMs / count;
    const timers: ReturnType<typeof setTimeout>[] = [];
    for (let i = 0; i < count; i++) {
      timers.push(
        setTimeout(
          () => {
            setTicked(i + 1);
            haptics.select();
          },
          slice * (i + 1) - slice * 0.3,
        ),
      );
    }
    timers.push(setTimeout(() => onDoneRef.current(), step.durationMs));
    return () => timers.forEach(clearTimeout);
  }, [step]);

  return (
    <StepLayout title={step.title}>
      <View style={{ gap: spacing.xl }}>
        <ProgressBar progress={ticked / step.checklist.length} />
        <View style={{ gap: spacing.lg }} accessibilityLiveRegion="polite">
          {step.checklist.map((item, index) => {
            const done = index < ticked;
            const active = index === ticked;
            return (
              <View
                key={item}
                style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}
              >
                <View style={{ width: 24, alignItems: 'center' }}>
                  {done ? (
                    <Text color="accent" accessibilityLabel="done">
                      ✓
                    </Text>
                  ) : active ? (
                    <ActivityIndicator size="small" color={colors.accent} />
                  ) : null}
                </View>
                <Text color={done ? 'text' : 'textMuted'}>{item}</Text>
              </View>
            );
          })}
        </View>
      </View>
    </StepLayout>
  );
}
