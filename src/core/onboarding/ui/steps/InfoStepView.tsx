import { View } from 'react-native';

import type { InfoStep } from '../../../config/onboarding';
import { useTheme } from '../../../theme/theme';
import { Button } from '../../../ui/Button';
import { Text } from '../../../ui/Text';
import { StepLayout } from '../StepLayout';

export function InfoStepView({ step, onContinue }: { step: InfoStep; onContinue: () => void }) {
  const { spacing } = useTheme();
  return (
    <StepLayout footer={<Button label={step.cta} onPress={onContinue} testID="step-cta" />}>
      <View style={{ flex: 1, justifyContent: 'center', gap: spacing.lg }}>
        <Text
          variant="display"
          accessibilityRole="header"
          style={{ fontSize: 44, lineHeight: 50, letterSpacing: -1.2 }}
        >
          {step.title}
        </Text>
        {step.body ? <Text color="textMuted">{step.body}</Text> : null}
      </View>
    </StepLayout>
  );
}
