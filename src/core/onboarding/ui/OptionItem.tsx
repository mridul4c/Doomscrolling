import { Pressable, StyleSheet, View } from 'react-native';

import type { Option, OptionLayout } from '../../config/onboarding';
import { useTheme } from '../../theme/theme';
import { Reveal } from '../../ui/Reveal';
import { Text } from '../../ui/Text';

export type OptionItemProps = {
  /** Position in the list, for the staggered entrance. */
  index?: number;
  option: Option;
  selected: boolean;
  layout: OptionLayout;
  role: 'radio' | 'checkbox';
  onPress: () => void;
};

export function OptionItem({
  index = 0,
  option,
  selected,
  layout,
  role,
  onPress,
}: OptionItemProps) {
  const { colors, radii, spacing } = useTheme();
  const isGrid = layout === 'grid';

  return (
    <Reveal index={index} style={isGrid ? styles.gridCell : undefined}>
      <Pressable
        accessibilityRole={role}
        accessibilityLabel={option.label}
        accessibilityState={role === 'radio' ? { selected } : { checked: selected }}
        onPress={onPress}
        testID={`option-${option.id}`}
        style={({ pressed }) => [
          styles.base,
          isGrid ? styles.grid : styles.row,
          {
            borderRadius: radii.md,
            borderColor: selected ? colors.accent : colors.border,
            backgroundColor: selected ? colors.accentMuted : colors.surface,
            opacity: pressed ? 0.9 : 1,
            transform: [{ scale: pressed ? 0.98 : 1 }],
            gap: isGrid ? spacing.xs : spacing.md,
          },
        ]}
      >
        {option.emoji ? (
          <Text style={isGrid ? styles.gridEmoji : styles.rowEmoji} accessibilityElementsHidden>
            {option.emoji}
          </Text>
        ) : null}
        <Text
          variant="bodyStrong"
          style={isGrid ? styles.gridLabel : styles.rowLabel}
          numberOfLines={2}
        >
          {option.label}
        </Text>
        {!isGrid && role === 'checkbox' ? (
          <View
            style={[
              styles.check,
              {
                borderColor: selected ? colors.accent : colors.border,
                backgroundColor: selected ? colors.accent : 'transparent',
              },
            ]}
          >
            {selected ? (
              <Text variant="caption" color="textOnAccent">
                ✓
              </Text>
            ) : null}
          </View>
        ) : null}
      </Pressable>
    </Reveal>
  );
}

const styles = StyleSheet.create({
  base: { borderWidth: 2 },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  rowEmoji: { fontSize: 24, lineHeight: 30 },
  rowLabel: { flex: 1 },
  grid: {
    minHeight: 60,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  gridCell: { flexBasis: '47%', flexGrow: 1 },
  gridEmoji: { fontSize: 24, lineHeight: 28 },
  gridLabel: { textAlign: 'center', fontSize: 15, lineHeight: 20 },
  check: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
