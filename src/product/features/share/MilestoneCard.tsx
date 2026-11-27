import { View } from 'react-native';

import { fillTemplate } from '@/core/config';
import {
  CardText,
  ShareCardFrame,
  useCardFormat,
  useCardUnit,
  type CardFormat,
} from '@/core/share';
import { useTheme } from '@/core/theme';
import type { MilestoneDay } from '@/product/config/calc';
import { brand } from '@/product/config/brand';
import { shareCopy } from '@/product/config/shareCopy';
import { formatDecimal } from '@/product/domain/calc';

import { shareFooter } from './footer';

export type MilestoneCardProps = {
  width: number;
  format: CardFormat;
  milestone: MilestoneDay;
  hoursWon: number;
  streakDays?: number;
};

/** Day 7 / 14 / 30 card: "I won back 21 hours this month". */
export function MilestoneCard({
  width,
  format,
  milestone,
  hoursWon,
  streakDays,
}: MilestoneCardProps) {
  const copy = shareCopy.milestone;
  const footer = shareFooter(copy.cta, brand.storeUrl);
  return (
    <ShareCardFrame width={width} format={format} brandName={brand.name} footer={footer}>
      <MilestoneBody milestone={milestone} hoursWon={hoursWon} streakDays={streakDays} />
    </ShareCardFrame>
  );
}

function MilestoneBody({
  milestone,
  hoursWon,
  streakDays,
}: Pick<MilestoneCardProps, 'milestone' | 'hoursWon' | 'streakDays'>) {
  const copy = shareCopy.milestone;
  const { colors } = useTheme();
  const u = useCardUnit();
  const story = useCardFormat() === 'story';
  const text = formatDecimal(hoursWon);
  const unit = text === '1' ? copy.unitOne : copy.unitMany;

  return (
    <View style={{ gap: (story ? 6 : 2) * u }}>
      <View
        style={{
          alignSelf: 'flex-start',
          paddingVertical: 6 * u,
          paddingHorizontal: 12 * u,
          borderRadius: 999,
          backgroundColor: colors.accentMuted,
          marginBottom: (story ? 14 : 6) * u,
        }}
      >
        <CardText variant="caption" color="accent" size={13} style={{ letterSpacing: 0.8 * u }}>
          {fillTemplate(copy.eyebrow, { day: milestone }).toUpperCase()}
        </CardText>
      </View>
      <CardText variant="heading" color="textMuted" size={story ? 21 : 17}>
        {copy.lead}
      </CardText>
      <CardText
        variant="display"
        color="accent"
        leading={0.95}
        size={story ? 132 : 88}
        style={{ marginLeft: -4 * u }}
      >
        {text}
      </CardText>
      <CardText variant="title" size={story ? 44 : 30}>
        {unit}
      </CardText>
      <CardText variant="heading" size={story ? 24 : 18}>
        {copy.tails[milestone]}
      </CardText>
      {streakDays && streakDays > 0 ? (
        <CardText
          variant="bodyStrong"
          color="textMuted"
          size={story ? 16 : 14}
          style={{ marginTop: (story ? 20 : 10) * u }}
        >
          {fillTemplate(copy.streak, { days: streakDays })}
        </CardText>
      ) : null}
    </View>
  );
}
