import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import { useTheme } from '../../theme/theme';
import { Text } from '../../ui/Text';

/**
 * Title, optional subtitle, content, and a pinned footer. The scroll view is a safety net for
 * large font sizes and tiny screens; on a 5.5" phone at default scale nothing should scroll.
 */
export function StepLayout({
  title,
  subtitle,
  children,
  footer,
  scroll = true,
}: {
  title?: string;
  subtitle?: string;
  children?: ReactNode;
  footer?: ReactNode;
  /** Turn off for steps that size themselves to the space available (e.g. share-card previews). */
  scroll?: boolean;
}) {
  const { spacing } = useTheme();
  if (!scroll) {
    return (
      <View style={{ flex: 1 }}>
        {title ? (
          <Text variant="question" accessibilityRole="header">
            {title}
          </Text>
        ) : null}
        {subtitle ? (
          <Text color="textMuted" style={{ marginTop: spacing.sm }}>
            {subtitle}
          </Text>
        ) : null}
        <View style={{ flex: 1, marginTop: title ? spacing.lg : 0 }}>{children}</View>
        {footer ? (
          <View style={{ paddingTop: spacing.sm, paddingBottom: spacing.lg }}>{footer}</View>
        ) : null}
      </View>
    );
  }
  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: spacing.md }}
        bounces={false}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {title ? (
          <Text variant="question" accessibilityRole="header">
            {title}
          </Text>
        ) : null}
        {subtitle ? (
          <Text color="textMuted" style={{ marginTop: spacing.sm }}>
            {subtitle}
          </Text>
        ) : null}
        <View style={{ flexGrow: 1, marginTop: title ? spacing.lg : 0 }}>{children}</View>
      </ScrollView>
      {footer ? (
        <View style={{ paddingTop: spacing.sm, paddingBottom: spacing.lg }}>{footer}</View>
      ) : null}
    </View>
  );
}
