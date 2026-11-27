import { Pressable, View } from 'react-native';

import type { ScaleStep } from '../../../config/onboarding';
import { useTheme } from '../../../theme/theme';
import { Text } from '../../../ui/Text';
import { StepLayout } from '../StepLayout';

export function ScaleStepView({
  step,
  value,
  onSelect,
}: {
  step: ScaleStep;
  value: string | undefined;
  onSelect: (pointId: string) => void;
}) {
  const { colors, radii, spacing } = useTheme();
  return (
    <StepLayout title={step.title} subtitle={step.subtitle}>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        {step.points.map((point) => {
          const selected = value === point.id;
          return (
            <Pressable
              key={point.id}
              accessibilityRole="radio"
              accessibilityLabel={point.label}
              accessibilityState={{ selected }}
              onPress={() => onSelect(point.id)}
              testID={`option-${point.id}`}
              style={({ pressed }) => ({
                flex: 1,
                minHeight: 96,
                alignItems: 'center',
                justifyContent: 'center',
                gap: spacing.xs,
                paddingVertical: spacing.sm,
                borderRadius: radii.md,
                borderWidth: 2,
                borderColor: selected ? colors.accent : colors.border,
                backgroundColor: selected ? colors.accentMuted : colors.surface,
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <Text style={{ fontSize: 30, lineHeight: 36 }} accessibilityElementsHidden>
                {point.emoji}
              </Text>
              <Text
                variant="caption"
                color={selected ? 'text' : 'textMuted'}
                style={{ textAlign: 'center' }}
              >
                {point.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </StepLayout>
  );
}
