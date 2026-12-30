import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler } from 'react-native';

import { track } from '../analytics';
import type { EntitlementState } from '../entitlement/types';
import { hasShownExitOffer, markExitOfferShown } from './exitSession';
import { orderPlans, resolveDefaultPlan } from './pricing';
import type {
  FailureReason,
  PaywallOffering,
  Plan,
  PlanType,
  PurchaseOutcome,
  PurchasesClient,
} from './types';

export type PaywallMessageKind = 'error' | 'pending' | 'info';
export type PaywallMessage = { kind: PaywallMessageKind; text: string };

export type PaywallMessages = {
  failures: Record<FailureReason, string>;
  pending: string;
  /** After closing the Google Play sheet without buying. */
  cancelled: string;
  restoreNothing: string;
  restoreSuccess: string;
};

export type UsePaywallOptions = {
  client: PurchasesClient;
  /** Id of the RevenueCat offering holding the discounted plan; null disables the exit offer. */
  exitOfferingId: string | null;
  fallbackPlan: PlanType;
  planOrder: readonly PlanType[];
  messages: PaywallMessages;
  /**
   * Whether this screen may intercept the Android back button. Pass false while another screen
   * (e.g. the terms page) is on top, or back would open the exit offer from the wrong screen.
   */
  backEnabled?: boolean;
  /** Called with the new entitlement after a purchase or restore, so the gate can open at once. */
  onEntitlement: (state: EntitlementState) => void;
};

export type LoadStatus = 'loading' | 'error' | 'ready';

/**
 * Everything the paywall screen needs: offerings, the selected plan, purchase / restore with their
 * analytics, and the exit offer: shown once per session, the first time the user backs out of the
 * paywall or closes the store's purchase sheet.
 */
export function usePaywall(options: UsePaywallOptions) {
  const {
    client,
    exitOfferingId,
    fallbackPlan,
    planOrder,
    messages,
    onEntitlement,
    backEnabled = true,
  } = options;

  const [status, setStatus] = useState<LoadStatus>('loading');
  const [offering, setOffering] = useState<PaywallOffering | null>(null);
  const [exitOffering, setExitOffering] = useState<PaywallOffering | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [purchasing, setPurchasing] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [message, setMessage] = useState<PaywallMessage | null>(null);
  const [exitVisible, setExitVisible] = useState(false);
  const reported = useRef(false);

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const { current, byId } = await client.getOfferings();
      if (!current || current.plans.length === 0) {
        setStatus('error');
        return;
      }
      setOffering(current);
      setExitOffering(exitOfferingId && byId[exitOfferingId] ? byId[exitOfferingId] : null);
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, [client, exitOfferingId]);

  useEffect(() => {
    // Load on mount. (The promise settles after, so this is not a synchronous state update.)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const plans = useMemo(
    () => (offering ? orderPlans(offering.plans, planOrder) : []),
    [offering, planOrder],
  );
  const selectedPlan: Plan | undefined = useMemo(
    () =>
      plans.find((p) => p.id === selectedId) ??
      (offering ? resolveDefaultPlan(plans, offering.metadata, fallbackPlan) : undefined),
    [plans, selectedId, offering, fallbackPlan],
  );
  const variant = offering ? (offering.metadata.variant ?? offering.id) : null;

  // paywall_viewed: once per mount, when the offering (and so the variant) is known.
  useEffect(() => {
    if (status === 'ready' && offering && variant && !reported.current) {
      reported.current = true;
      track('paywall_viewed', { variant, offering_id: offering.id });
    }
  }, [status, offering, variant]);

  const select = useCallback(
    (planId: string) => {
      if (!offering || planId === selectedPlan?.id) return;
      setSelectedId(planId);
      setMessage(null);
      track('plan_selected', { package_id: planId, offering_id: offering.id });
    },
    [offering, selectedPlan],
  );

  const restore = useCallback(
    async (silent = false) => {
      if (restoring) return;
      setRestoring(true);
      setMessage(null);
      try {
        const outcome = await client.restore();
        if (outcome.kind === 'restored') {
          if (!silent) track('restore_tapped', { outcome: 'restored' });
          setMessage({ kind: 'info', text: messages.restoreSuccess });
          onEntitlement(outcome.entitlement);
        } else if (outcome.kind === 'nothing') {
          if (!silent) track('restore_tapped', { outcome: 'nothing_to_restore' });
          setMessage({ kind: 'info', text: messages.restoreNothing });
        } else {
          if (!silent) track('restore_tapped', { outcome: 'error' });
          setMessage({ kind: 'error', text: messages.failures[outcome.reason] });
        }
      } finally {
        setRestoring(false);
      }
    },
    [client, messages, onEntitlement, restoring],
  );

  /** Shows the exit offer if there is one and it has not been shown yet. */
  const offerExit = useCallback(
    (trigger: 'back' | 'purchase_cancelled'): boolean => {
      if (!exitOffering || hasShownExitOffer()) return false;
      markExitOfferShown();
      setExitVisible(true);
      track('exit_offer_viewed', { offering_id: exitOffering.id, trigger });
      return true;
    },
    [exitOffering],
  );

  const handleOutcome = useCallback(
    (outcome: PurchaseOutcome, offeringId: string, plan: Plan, viaExitOffer: boolean) => {
      const base = { package_id: plan.id, offering_id: offeringId };
      if (outcome.kind === 'success') {
        const isTrial = outcome.entitlement.status === 'trial';
        track('purchase_completed', { ...base, is_trial: isTrial });
        if (isTrial) track('trial_started', base);
        if (viaExitOffer) track('exit_offer_converted', base);
        setExitVisible(false);
        onEntitlement(outcome.entitlement);
      } else if (outcome.kind === 'cancelled') {
        track('purchase_failed', { reason: 'cancelled', package_id: plan.id });
        setMessage({ kind: 'info', text: messages.cancelled });
        if (!viaExitOffer) offerExit('purchase_cancelled');
      } else if (outcome.kind === 'pending') {
        setMessage({ kind: 'pending', text: messages.pending });
      } else {
        track('purchase_failed', { reason: outcome.reason, package_id: plan.id });
        setMessage({ kind: 'error', text: messages.failures[outcome.reason] });
        // Already subscribed on this Google account: recover the entitlement instead of failing.
        if (outcome.reason === 'already_owned') void restore(true);
      }
    },
    [messages, offerExit, onEntitlement, restore],
  );

  const runPurchase = useCallback(
    async (target: PaywallOffering | null, plan: Plan | undefined, viaExitOffer: boolean) => {
      if (!target || !plan || purchasing) return;
      setPurchasing(true);
      setMessage(null);
      try {
        handleOutcome(await client.purchase(target.id, plan.id), target.id, plan, viaExitOffer);
      } finally {
        setPurchasing(false);
      }
    },
    [client, handleOutcome, purchasing],
  );

  const purchase = useCallback(
    () => runPurchase(offering, selectedPlan, false),
    [runPurchase, offering, selectedPlan],
  );
  const purchaseExitOffer = useCallback(
    (planId: string) =>
      runPurchase(
        exitOffering,
        exitOffering?.plans.find((p) => p.id === planId),
        true,
      ),
    [runPurchase, exitOffering],
  );

  const dismissExitOffer = useCallback(() => setExitVisible(false), []);

  // Android back / swipe: the first time, show the exit offer instead of leaving. After that (or
  // with no offer to show) the system handles back as usual. There is no close button.
  useEffect(() => {
    if (!backEnabled) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (exitVisible) {
        setExitVisible(false);
        return true;
      }
      return status === 'ready' && !purchasing && offerExit('back');
    });
    return () => subscription.remove();
  }, [backEnabled, exitVisible, status, offerExit, purchasing]);

  return {
    status,
    reload: load,
    offering,
    plans,
    selectedPlan,
    variant,
    select,
    purchase,
    purchasing,
    restore: () => restore(false),
    restoring,
    message,
    exitOffer: {
      offering: exitOffering,
      visible: exitVisible,
      purchase: purchaseExitOffer,
      dismiss: dismissExitOffer,
    },
  };
}

export type PaywallState = ReturnType<typeof usePaywall>;
