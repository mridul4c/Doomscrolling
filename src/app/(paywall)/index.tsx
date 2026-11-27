import { Button, Screen, Text } from '@/core/ui';
import { copy } from '@/product/config/copy';
import { entitlementSource } from '@/product/entitlement';

// Placeholder: M4 replaces this with the RevenueCat-driven paywall.
export default function PaywallPlaceholder() {
  const { title, body } = copy.placeholders.paywall;
  return (
    <Screen style={{ justifyContent: 'center', gap: 16 }}>
      <Text variant="title">{title}</Text>
      <Text color="textMuted">{body}</Text>
      {__DEV__ ? (
        <Button label="Unlock (dev only)" onPress={entitlementSource.grant} testID="dev-unlock" />
      ) : null}
    </Screen>
  );
}
