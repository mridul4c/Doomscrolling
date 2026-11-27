import { useEffect } from 'react';
import { BackHandler, View } from 'react-native';

import { useTheme } from '@/core/theme';
import { Button, Screen, Text } from '@/core/ui';
import { usageCopy } from '@/product/config/usageCopy';
import { useUsageAccess } from '@/product/usage/context';

const copy = usageCopy.explainer;

/**
 * Full-screen explanation shown before sending the user to Android's Usage access list. It says
 * what is read, that it stays on the phone, and how to switch it on (this is the prominent
 * disclosure Google Play expects before a sensitive permission).
 */
export function UsageAccessExplainer() {
  const { colors, radii, spacing } = useTheme();
  const { state, openSettings, decline } = useUsageAccess();
  const explainer = state.explainer;

  // The Android back button means "not now".
  useEffect(() => {
    if (!explainer) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      decline();
      return true;
    });
    return () => subscription.remove();
  }, [explainer, decline]);

  if (!explainer) return null;
  const { phase } = explainer;

  return (
    <View
      testID="usage-explainer"
      accessibilityViewIsModal
      style={{
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        backgroundColor: colors.bg,
      }}
    >
      <Screen>
        <View style={{ flex: 1, justifyContent: 'center', gap: spacing.lg }}>
          {phase === 'explain' ? (
            <>
              <Text variant="title" accessibilityRole="header">
                {copy.title}
              </Text>
              <Text color="textMuted">{copy.intro}</Text>
              <View
                style={{
                  gap: spacing.md,
                  padding: spacing.lg,
                  borderRadius: radii.lg,
                  backgroundColor: colors.surface,
                }}
              >
                {copy.points.map((point) => (
                  <View key={point} style={{ flexDirection: 'row', gap: spacing.md }}>
                    <Text color="accent" accessibilityElementsHidden>
                      ✓
                    </Text>
                    <Text style={{ flex: 1, fontSize: 15, lineHeight: 21 }}>{point}</Text>
                  </View>
                ))}
              </View>
            </>
          ) : null}
          {phase === 'waiting' ? (
            <>
              <Text variant="title" accessibilityRole="header">
                {copy.waitingTitle}
              </Text>
              <Text color="textMuted">{copy.waitingBody}</Text>
            </>
          ) : null}
          {phase === 'denied' ? (
            <>
              <Text variant="title" accessibilityRole="header">
                {copy.deniedTitle}
              </Text>
              <Text color="textMuted">{copy.deniedBody}</Text>
            </>
          ) : null}
        </View>

        <View style={{ gap: spacing.sm, paddingBottom: spacing.lg }}>
          {phase === 'explain' ? (
            <>
              <Button label={copy.open} onPress={openSettings} testID="usage-open-settings" />
              <Button
                variant="ghost"
                label={copy.notNow}
                onPress={decline}
                testID="usage-not-now"
              />
            </>
          ) : null}
          {phase === 'waiting' ? (
            <Button
              variant="ghost"
              label={copy.waitingCancel}
              onPress={decline}
              testID="usage-cancel"
            />
          ) : null}
          {phase === 'denied' ? (
            <>
              <Button label={copy.retry} onPress={openSettings} testID="usage-retry" />
              <Button
                variant="ghost"
                label={copy.notNow}
                onPress={decline}
                testID="usage-not-now"
              />
            </>
          ) : null}
        </View>
      </Screen>
    </View>
  );
}
