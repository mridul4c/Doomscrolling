import { useMemo } from 'react';

import { track } from '@/core/analytics';
import type { CustomStepProps } from '@/core/onboarding';
import { StepLayout } from '@/core/onboarding/ui/StepLayout';
import { ShareCardPanel } from '@/core/share';
import { Button } from '@/core/ui';
import { shareCopy } from '@/product/config/shareCopy';
import { parseQuizProfile } from '@/product/domain/answers';
import { computeShockResult } from '@/product/domain/calc';
import { ResultCard } from '@/product/features/share/ResultCard';

/** Onboarding step 13: preview the shock-result card and share it, or just continue. */
export function ShareResultStep({ answers, next }: CustomStepProps) {
  const copy = shareCopy.screen;
  const result = useMemo(() => computeShockResult(parseQuizProfile(answers)), [answers]);

  return (
    <StepLayout scroll={false} title={copy.resultTitle}>
      <ShareCardPanel
        fileName="quitscroll-result"
        labels={{
          share: copy.share,
          story: copy.story,
          square: copy.square,
          error: copy.error,
          unavailable: copy.unavailable,
          dialogTitle: copy.dialogTitle,
          preview: copy.resultPreview,
        }}
        renderCard={({ format, width }) => (
          <ResultCard
            width={width}
            format={format}
            yearsOnPhone={result.yearsOnPhone}
            daysPerYear={result.daysPerYear}
          />
        )}
        onShared={(format) => track('result_shared', { format })}
      >
        <Button variant="ghost" label={copy.continue} onPress={next} testID="step-cta" />
      </ShareCardPanel>
    </StepLayout>
  );
}
