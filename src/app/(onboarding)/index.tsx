import { completeOnboarding } from '@/core/onboarding/progress';
import { Button, Screen, Text } from '@/core/ui';
import { copy } from '@/product/config/copy';

// Placeholder: M2 replaces this with the config-driven quiz.
export default function OnboardingPlaceholder() {
  const { title, cta } = copy.placeholders.onboarding;
  return (
    <Screen style={{ justifyContent: 'center', gap: 24 }}>
      <Text variant="title">{title}</Text>
      <Button label={cta} onPress={completeOnboarding} testID="onboarding-start" />
    </Screen>
  );
}
