import { View } from 'react-native';

import { track } from '@/core/analytics';
import { ShareCardPanel } from '@/core/share';
import { useTheme } from '@/core/theme';
import { Button, Screen, Text } from '@/core/ui';
import { shareCopy } from '@/product/config/shareCopy';

import { MilestoneCard } from './MilestoneCard';
import type { MilestoneParams } from './milestone';

/** Share screen for the day 7 / 14 / 30 cards. Today (M5) supplies the real numbers. */
export function MilestoneShareScreen({
  params,
  onClose,
  onShared,
}: {
  params: MilestoneParams;
  onClose: () => void;
  /** Called when the share sheet was opened. */
  onShared?: () => void;
}) {
  const copy = shareCopy.screen;
  const { spacing } = useTheme();
  return (
    <Screen>
      <View style={{ paddingVertical: spacing.md }}>
        <Text variant="heading" accessibilityRole="header">
          {copy.milestoneTitle}
        </Text>
      </View>
      <ShareCardPanel
        fileName={`quitscroll-day${params.milestone}`}
        labels={{
          share: copy.share,
          story: copy.story,
          square: copy.square,
          error: copy.error,
          unavailable: copy.unavailable,
          dialogTitle: copy.milestoneDialogTitle,
          preview: copy.milestonePreview,
        }}
        renderCard={({ format, width }) => (
          <MilestoneCard
            width={width}
            format={format}
            milestone={params.milestone}
            hoursWon={params.hoursWon}
            streakDays={params.streakDays}
          />
        )}
        onShared={(format) => {
          track('milestone_shared', { milestone: params.milestone, format });
          onShared?.();
        }}
      >
        <Button variant="ghost" label={copy.close} onPress={onClose} testID="milestone-close" />
      </ShareCardPanel>
    </Screen>
  );
}
