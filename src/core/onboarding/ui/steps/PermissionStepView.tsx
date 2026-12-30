import { useState, type ComponentType } from 'react';
import { View } from 'react-native';

import type { PermissionStep } from '../../../config/onboarding';
import { useTheme } from '../../../theme/theme';
import { Button } from '../../../ui/Button';
import { Text } from '../../../ui/Text';
import type { Answers } from '../../engine';
import { StepLayout } from '../StepLayout';
import type { VisualProps } from './StoryStepView';

/** Explainer shown before the system prompt. Moves on whether or not permission is granted. */
export function PermissionStepView({
  step,
  Visual,
  answers,
  onAllow,
  onSkip,
}: {
  step: PermissionStep;
  /** Shown instead of the bell, e.g. a preview of the real notification. */
  Visual?: ComponentType<VisualProps>;
  answers: Answers;
  onAllow: () => Promise<void>;
  onSkip: () => void;
}) {
  const { spacing } = useTheme();
  const [busy, setBusy] = useState(false);

  const allow = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onAllow();
    } finally {
      setBusy(false);
    }
  };

  return (
    <StepLayout
      footer={
        <View style={{ gap: spacing.sm }}>
          <Button
            label={step.allowLabel}
            onPress={allow}
            disabled={busy}
            testID="permission-allow"
          />
          <Button
            variant="ghost"
            label={step.skipLabel}
            onPress={onSkip}
            disabled={busy}
            testID="permission-skip"
          />
        </View>
      }
    >
      <View style={{ flex: 1, justifyContent: 'center', gap: spacing.lg }}>
        {Visual ? (
          <Visual answers={answers} />
        ) : (
          <Text style={{ fontSize: 56, lineHeight: 64 }} accessibilityElementsHidden>
            🔔
          </Text>
        )}
        <Text variant="title" accessibilityRole="header">
          {step.title}
        </Text>
        <Text color="textMuted">{step.body}</Text>
      </View>
    </StepLayout>
  );
}
