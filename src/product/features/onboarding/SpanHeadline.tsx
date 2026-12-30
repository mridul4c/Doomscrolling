import { View } from 'react-native';

import type { ColorToken } from '@/core/theme';
import { useTheme } from '@/core/theme';
import { Text } from '@/core/ui';
import { formatDecimal } from '@/product/domain/calc';
import type { formatSpan } from '@/product/domain/format';

/** "At this rate, you'll spend / 12.6 years / of your remaining life on your phone." */
export function SpanHeadline({
  lead,
  tail,
  span,
  shown,
  color,
  testID,
}: {
  lead: string;
  tail: string;
  span: ReturnType<typeof formatSpan>;
  /** The number while it counts up. */
  shown: number;
  color: ColorToken;
  testID: string;
}) {
  const { spacing } = useTheme();
  return (
    <View
      accessibilityRole="header"
      accessible
      accessibilityLabel={`${lead} ${span.value} ${span.unit} ${tail}`}
    >
      <Text variant="heading" color="textMuted">
        {lead}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.md }}>
        <Text variant="display" color={color} testID={testID}>
          {formatDecimal(shown, span.digits)}
        </Text>
        <Text variant="title">{span.unit}</Text>
      </View>
      <Text variant="heading">{tail}</Text>
    </View>
  );
}
