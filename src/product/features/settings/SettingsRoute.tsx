import Constants from 'expo-constants';
import { useRouter } from 'expo-router';

import { resetAnalytics, track, useAnalyticsConsent } from '@/core/analytics';
import { useEntitlement } from '@/core/entitlement';
import { openUrl } from '@/core/linking/openUrl';
import { resetOnboarding } from '@/core/onboarding';
import { analyticsConsent } from '@/product/analytics/consent';
import { brand } from '@/product/config/brand';
import { qaCopy } from '@/product/config/qaCopy';
import { appData } from '@/product/data';
import { deleteAllData } from '@/product/data/deleteAll';
import { manageSubscriptionUrl } from '@/product/features/paywall/PaywallRoute';
import { purchases } from '@/product/purchases';
import { isQaBuild } from '@/product/qa';
import { reminderService } from '@/product/reminders';
import { usageAccess } from '@/product/usage';

import { SettingsScreen, type RestoreResult } from './SettingsScreen';

async function restore(apply: (entitlement: Parameters<typeof purchases.source.apply>[0]) => void) {
  const outcome = await purchases.client.restore();
  if (outcome.kind === 'restored') {
    apply(outcome.entitlement);
    return 'restored' satisfies RestoreResult;
  }
  return outcome.kind === 'nothing' ? 'nothing' : 'failed';
}

/** The app's Settings tab: the screen, wired to the real stores, store and system. */
export function SettingsRoute() {
  const router = useRouter();
  const entitlement = useEntitlement();
  const analyticsEnabled = useAnalyticsConsent(analyticsConsent);

  return (
    <SettingsScreen
      analyticsEnabled={analyticsEnabled}
      onAnalyticsChange={analyticsConsent.set}
      version={`${Constants.expoConfig?.version ?? ''}${isQaBuild ? ` (${qaCopy.versionSuffix})` : ''}`}
      onOpenLegal={(kind) => router.push({ pathname: '/legal/[kind]', params: { kind } })}
      onContact={() => openUrl(`mailto:${brand.supportEmail}`)}
      onManageSubscription={() => void openUrl(manageSubscriptionUrl(entitlement.managementUrl))}
      onRestore={() => restore((e) => purchases.source.apply(e))}
      onDeleteAll={() =>
        deleteAllData({
          data: appData,
          resetOnboarding,
          resetUsage: usageAccess.reset,
          resetReminders: reminderService.reset,
          resetAnalyticsConsent: analyticsConsent.reset,
          track,
          resetAnalytics,
        })
      }
    />
  );
}
