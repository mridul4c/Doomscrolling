import { View } from 'react-native';

import { useTheme } from '../theme/theme';
import { Button } from './Button';
import { Screen } from './Screen';
import { Text } from './Text';

/** A calm full-screen message for when something unexpected breaks. Works without any provider. */
export function ErrorScreen({
  title,
  body,
  retryLabel,
  onRetry,
}: {
  title: string;
  body: string;
  retryLabel: string;
  onRetry: () => void;
}) {
  const { spacing } = useTheme();
  return (
    <Screen>
      <View
        accessibilityRole="alert"
        style={{ flex: 1, justifyContent: 'center', gap: spacing.md }}
        testID="error-screen"
      >
        <Text variant="title" accessibilityRole="header">
          {title}
        </Text>
        <Text color="textMuted">{body}</Text>
      </View>
      <View style={{ paddingBottom: spacing.lg }}>
        <Button label={retryLabel} onPress={onRetry} testID="error-retry" />
      </View>
    </Screen>
  );
}
