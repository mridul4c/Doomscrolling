import { useEffect, useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import type { PledgeStep } from '../../../config/onboarding';
import { haptics } from '../../../haptics';
import { useTheme } from '../../../theme/theme';
import { Button } from '../../../ui/Button';
import { HoldButton } from '../../../ui/HoldButton';
import { Reveal } from '../../../ui/Reveal';
import { Text } from '../../../ui/Text';
import { StepLayout } from '../StepLayout';

/** How long the finished state stays on screen before moving on. */
const CELEBRATE_MS = 800;
/** Below this window height the ring shrinks, so the step never scrolls under a held finger. */
const SHORT_SCREEN = 620;

/** A promise to yourself. Holding makes it deliberate; tapping the text link works just as well. */
export function PledgeStepView({
  step,
  title,
  pledge,
  onDone,
}: {
  step: PledgeStep;
  title: string;
  pledge: string;
  onDone: (method: 'hold' | 'tap') => void;
}) {
  const { colors, radii, spacing } = useTheme();
  const { height } = useWindowDimensions();
  const [done, setDone] = useState<null | 'hold' | 'tap'>(null);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  });

  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => onDoneRef.current(done), CELEBRATE_MS);
    return () => clearTimeout(timer);
  }, [done]);

  return (
    <StepLayout
      title={title}
      footer={
        <Button
          variant="ghost"
          label={step.tapLabel}
          disabled={done !== null}
          onPress={() => {
            haptics.success();
            setDone('tap');
          }}
          testID="pledge-tap"
        />
      }
    >
      <View style={{ flex: 1, justifyContent: 'space-evenly', gap: spacing.lg }}>
        <Reveal
          index={1}
          style={{
            padding: spacing.xl,
            borderRadius: radii.lg,
            borderLeftWidth: 4,
            borderLeftColor: colors.accent,
            backgroundColor: colors.surface,
          }}
        >
          <Text variant="heading" testID="pledge-text">
            {pledge}
          </Text>
        </Reveal>
        <Reveal index={3} style={{ alignItems: 'center' }}>
          <HoldButton
            label={step.holdLabel}
            holdingLabel={step.holdingLabel}
            doneLabel={step.doneLabel}
            holdMs={step.holdMs}
            done={done !== null}
            size={height < SHORT_SCREEN ? 120 : undefined}
            onComplete={() => setDone('hold')}
            testID="pledge-hold"
          />
        </Reveal>
      </View>
    </StepLayout>
  );
}
