import { useMemo } from 'react';

import { track } from '@/core/analytics';
import type { Answers } from '@/core/onboarding';
import { StepLayout } from '@/core/onboarding/ui/StepLayout';
import { ShareCardPanel } from '@/core/share';
import { Button } from '@/core/ui';
import { shareCopy } from '@/product/config/shareCopy';
import { parseQuizProfile } from '@/product/domain/answers';
import { computeShockResult } from '@/product/domain/calc';
import { ResultCard } from '@/product/features/share/ResultCard';

/** Preview of the result card, opened from the result screen. Sharing is optional and off the main path. */
export function ShareResult({ answers, onClose }: { answers: Answers; onClose: () => void }) {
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
        <Button variant="ghost" label={copy.close} onPress={onClose} testID="share-close" />
      </ShareCardPanel>
    </StepLayout>
  );
}
