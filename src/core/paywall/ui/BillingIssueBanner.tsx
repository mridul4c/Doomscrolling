import { View } from 'react-native';

import { useTheme } from '../../theme/theme';
import { Button } from '../../ui/Button';
import { Text } from '../../ui/Text';

/** Payment problem notice with a way to fix it in Google Play. */
export function BillingIssueBanner({
  body,
  actionLabel,
  onAction,
}: {
  body: string;
  actionLabel: string;
  onAction: () => void;
}) {
  const { colors, radii, spacing } = useTheme();
  return (
    <View
      accessibilityRole="alert"
      testID="billing-issue-banner"
      style={{
        gap: spacing.sm,
        padding: spacing.md,
        borderRadius: radii.md,
        borderWidth: 1.5,
        borderColor: colors.warning,
        backgroundColor: colors.surface,
      }}
    >
      <Text variant="caption">{body}</Text>
      <Button
        variant="secondary"
        label={actionLabel}
        onPress={onAction}
        testID="billing-issue-action"
      />
    </View>
  );
}
