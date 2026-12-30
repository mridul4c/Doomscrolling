import { Stack } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useEntitlement } from '@/core/entitlement';
import { openUrl } from '@/core/linking/openUrl';
import { BillingIssueBanner } from '@/core/paywall';
import { useTheme } from '@/core/theme';
import { subscriptionNoticeCopy } from '@/product/config/paywallCopy';
import { manageSubscriptionUrl } from '@/product/features/paywall/PaywallRoute';
import { WelcomeScreen } from '@/product/features/welcome/WelcomeScreen';
import { useReminderSync } from '@/product/reminders/context';
import { useUsageSync } from '@/product/usage/useUsageSync';

export default function AppLayout() {
  const { status, managementUrl } = useEntitlement();
  const insets = useSafeAreaInsets();
  useUsageSync();
  useReminderSync();
  const { colors, spacing } = useTheme();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* Access continues through Google Play's grace period; nudge the user to fix their payment. */}
      {status === 'grace' ? (
        <View style={{ paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.xl }}>
          <BillingIssueBanner
            body={subscriptionNoticeCopy.graceBody}
            actionLabel={subscriptionNoticeCopy.graceAction}
            onAction={() => void openUrl(manageSubscriptionUrl(managementUrl))}
          />
        </View>
      ) : null}
      <Stack screenOptions={{ headerShown: false, animation: 'fade' }} />
      <WelcomeScreen />
    </View>
  );
}
