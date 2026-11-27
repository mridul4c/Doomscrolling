import { View } from 'react-native';

import { useTheme } from '../../../theme/theme';
import { Button } from '../../../ui/Button';
import { Text } from '../../../ui/Text';
import { StepLayout } from '../StepLayout';

/** Terminal message for options flagged `endsFlow` (e.g. the age gate). */
export function EndStepView({
  title,
  body,
  backLabel,
  onBack,
}: {
  title: string;
  body: string;
  backLabel: string;
  onBack: () => void;
}) {
  const { spacing } = useTheme();
  return (
    <StepLayout
      footer={<Button variant="secondary" label={backLabel} onPress={onBack} testID="end-back" />}
    >
      <View style={{ flex: 1, justifyContent: 'center', gap: spacing.lg }}>
        <Text variant="title" accessibilityRole="header">
          {title}
        </Text>
        <Text color="textMuted">{body}</Text>
      </View>
    </StepLayout>
  );
}
