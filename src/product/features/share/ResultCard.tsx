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
import { brand } from '@/product/config/brand';
import { shareCopy } from '@/product/config/shareCopy';
import { formatDecimal } from '@/product/domain/calc';

import { shareFooter } from './footer';

export type ResultCardProps = {
  width: number;
  format: CardFormat;
  yearsOnPhone: number;
  daysPerYear: number;
};

/** The shock-result card: the app's main growth loop. */
export function ResultCard({ width, format, yearsOnPhone, daysPerYear }: ResultCardProps) {
  const copy = shareCopy.result;
  const footer = shareFooter(copy.cta, brand.storeUrl);
  return (
    <ShareCardFrame width={width} format={format} brandName={brand.name} footer={footer}>
      <ResultBody yearsOnPhone={yearsOnPhone} daysPerYear={daysPerYear} />
    </ShareCardFrame>
  );
}

function ResultBody({
  yearsOnPhone,
  daysPerYear,
}: Pick<ResultCardProps, 'yearsOnPhone' | 'daysPerYear'>) {
  const copy = shareCopy.result;
  const { colors } = useTheme();
  const u = useCardUnit();
  const story = useCardFormat() === 'story';
  const text = formatDecimal(yearsOnPhone);
  const unit = text === '1' ? copy.unitOne : copy.unitMany;

  return (
    <View style={{ gap: (story ? 6 : 2) * u }}>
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
        {copy.tail}
      </CardText>
      <View
        style={{
          alignSelf: 'flex-start',
          marginTop: (story ? 22 : 12) * u,
          paddingVertical: 9 * u,
          paddingHorizontal: 14 * u,
          borderRadius: 999,
          backgroundColor: colors.accentMuted,
          borderWidth: 1.5 * u,
          borderColor: colors.accent,
        }}
      >
        <CardText variant="bodyStrong" size={story ? 16 : 14}>
          {fillTemplate(copy.perYear, { days: Math.round(daysPerYear) })}
        </CardText>
      </View>
      <CardText variant="caption" color="textMuted" size={11} style={{ marginTop: 6 * u }}>
        {copy.finePrint}
      </CardText>
    </View>
  );
}
