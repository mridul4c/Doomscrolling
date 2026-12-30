import type { ComponentType } from 'react';
import { View } from 'react-native';

import { useTheme } from '../../../theme/theme';
import { Button } from '../../../ui/Button';
import { Reveal } from '../../../ui/Reveal';
import { Text } from '../../../ui/Text';
import type { Answers } from '../../engine';
import { StepLayout } from '../StepLayout';

/** What a picture from the flow's `visuals` registry receives. */
export type VisualProps = { answers: Answers };

/** A breather between questions: one picture, one idea, one button. */
export function StoryStepView({
  title,
  body,
  cta,
  Visual,
  answers,
  onContinue,
}: {
  title: string;
  body: string;
  cta: string;
  Visual?: ComponentType<VisualProps>;
  answers: Answers;
  onContinue: () => void;
}) {
  const { spacing } = useTheme();
  return (
    <StepLayout footer={<Button label={cta} onPress={onContinue} testID="step-cta" />}>
      <View style={{ flex: 1, justifyContent: 'center', gap: spacing.xl }}>
        {Visual ? (
          <Reveal>
            <Visual answers={answers} />
          </Reveal>
        ) : null}
        <Reveal index={2} style={{ gap: spacing.md }}>
          <Text variant="title" accessibilityRole="header" testID="story-title">
            {title}
          </Text>
          <Text color="textMuted" testID="story-body">
            {body}
          </Text>
        </Reveal>
      </View>
    </StepLayout>
  );
}
