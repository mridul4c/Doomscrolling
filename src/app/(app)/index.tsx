import { Button, Screen, Text } from '@/core/ui';
import { copy } from '@/product/config/copy';
import { entitlementSource } from '@/product/entitlement';

// Placeholder: M5 replaces this with the Today screen.
export default function TodayPlaceholder() {
  const { title, body } = copy.placeholders.app;
  return (
    <Screen style={{ justifyContent: 'center', gap: 16 }}>
      <Text variant="title">{title}</Text>
      <Text color="textMuted">{body}</Text>
      {__DEV__ ? (
        <Button
          label="Lock again (dev only)"
          variant="secondary"
          onPress={entitlementSource.revoke}
          testID="dev-lock"
        />
      ) : null}
    </Screen>
  );
}
