import { useState } from 'react';
import { View } from 'react-native';

import { useTheme } from '@/core/theme';
import { Button, Screen, Text } from '@/core/ui';
import { verifyCopy } from '@/product/config/paywallCopy';
import { purchases } from '@/product/purchases';

/** Shown when the subscription cannot be checked (offline with nothing cached). */
export function VerifyRoute() {
  const { spacing } = useTheme();
  const [busy, setBusy] = useState<'retry' | 'restore' | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const retry = async () => {
    setBusy('retry');
    setNote(null);
    try {
      await purchases.source.retry();
    } finally {
      setBusy(null);
    }
  };

  const restore = async () => {
    setBusy('restore');
    setNote(null);
    try {
      const outcome = await purchases.client.restore();
      if (outcome.kind === 'restored') purchases.source.apply(outcome.entitlement);
      else setNote(verifyCopy.restoreNothing);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Screen>
      <View style={{ flex: 1, justifyContent: 'center', gap: spacing.lg }} testID="verify-screen">
        <Text variant="title" accessibilityRole="header">
          {verifyCopy.title}
        </Text>
        <Text color="textMuted">{verifyCopy.body}</Text>
        {note ? (
          <Text variant="caption" color="accent" accessibilityRole="alert">
            {note}
          </Text>
        ) : null}
      </View>
      <View style={{ gap: spacing.sm, paddingBottom: spacing.lg }}>
        <Button
          label={verifyCopy.retry}
          loading={busy === 'retry'}
          disabled={busy !== null}
          onPress={retry}
          testID="verify-retry"
        />
        <Button
          variant="ghost"
          label={verifyCopy.restore}
          loading={busy === 'restore'}
          disabled={busy !== null}
          onPress={restore}
          testID="verify-restore"
        />
      </View>
    </Screen>
  );
}
