import { View } from 'react-native';

import type { MultiSelectStep, SingleSelectStep } from '../../../config/onboarding';
import { useTheme } from '../../../theme/theme';
import { Button } from '../../../ui/Button';
import { canContinue, resolveLayout, toggleSelection } from '../../engine';
import { OptionItem } from '../OptionItem';
import { StepLayout } from '../StepLayout';

export function SingleSelectView({
  step,
  value,
  onSelect,
}: {
  step: SingleSelectStep;
  value: string | undefined;
  onSelect: (optionId: string) => void;
}) {
  const { spacing } = useTheme();
  const layout = resolveLayout(step);
  return (
    <StepLayout title={step.title} subtitle={step.subtitle}>
      <View
        style={{
          flexDirection: layout === 'grid' ? 'row' : 'column',
          flexWrap: 'wrap',
          gap: spacing.sm,
        }}
      >
        {step.options.map((option, index) => (
          <OptionItem
            key={option.id}
            index={index}
            option={option}
            selected={value === option.id}
            layout={layout}
            role="radio"
            onPress={() => onSelect(option.id)}
          />
        ))}
      </View>
    </StepLayout>
  );
}

export function MultiSelectView({
  step,
  value,
  onChange,
  onContinue,
  continueLabel,
}: {
  step: MultiSelectStep;
  value: string[];
  onChange: (next: string[]) => void;
  onContinue: () => void;
  continueLabel: string;
}) {
  const { spacing } = useTheme();
  const layout = resolveLayout(step);
  return (
    <StepLayout
      title={step.title}
      subtitle={step.subtitle}
      footer={
        <Button
          label={continueLabel}
          onPress={onContinue}
          disabled={!canContinue(step, value)}
          testID="step-cta"
        />
      }
    >
      <View
        style={{
          flexDirection: layout === 'grid' ? 'row' : 'column',
          flexWrap: 'wrap',
          gap: spacing.sm,
        }}
      >
        {step.options.map((option, index) => (
          <OptionItem
            key={option.id}
            index={index}
            option={option}
            selected={value.includes(option.id)}
            layout={layout}
            role="checkbox"
            onPress={() => onChange(toggleSelection(value, option.id, step.maxSelect))}
          />
        ))}
      </View>
    </StepLayout>
  );
}
