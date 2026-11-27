import { useState, type ReactNode } from 'react';
import { ScrollView, Switch, View } from 'react-native';

import { track } from '@/core/analytics';
import { useEntitlement } from '@/core/entitlement';
import { fillTemplate } from '@/core/config';
import { haptics } from '@/core/haptics';
import { useTheme } from '@/core/theme';
import { Button, Screen, Text, TimeStepper } from '@/core/ui';
import { brand } from '@/product/config/brand';
import { REMINDER_RANGES, REMINDER_STEP_MINUTES } from '@/product/config/reminders';
import { settingsCopy } from '@/product/config/settingsCopy';
import { useAppData } from '@/product/data/context';
import { describeSubscription } from '@/product/domain/subscription';
import { uses24HourClock } from '@/product/reminders/clock';
import { useReminders } from '@/product/reminders/context';
import { useUsageAccess } from '@/product/usage/context';

export type RestoreResult = 'restored' | 'nothing' | 'failed';

export type SettingsScreenProps = {
  version: string;
  /** Whether usage and crash data may be collected. */
  analyticsEnabled: boolean;
  onAnalyticsChange: (enabled: boolean) => void;
  onOpenLegal: (kind: 'terms' | 'privacy') => void;
  /** Opens the mail app; resolves false when the phone has none. */
  onContact: () => Promise<boolean> | void;
  onManageSubscription: () => void;
  onRestore: () => Promise<RestoreResult>;
  /** Wipes everything and returns to onboarding. The screen unmounts when it succeeds. */
  onDeleteAll: () => Promise<void>;
};

const copy = settingsCopy;

export function SettingsScreen({
  version,
  analyticsEnabled,
  onAnalyticsChange,
  onOpenLegal,
  onContact,
  onManageSubscription,
  onRestore,
  onDeleteAll,
}: SettingsScreenProps) {
  const { spacing } = useTheme();
  const data = useAppData();
  const entitlement = useEntitlement();
  const reminders = useReminders();
  const usage = useUsageAccess();

  const [restore, setRestore] = useState<'idle' | 'busy' | RestoreResult>('idle');
  const [confirm, setConfirm] = useState<'reset' | 'delete' | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [contactFailed, setContactFailed] = useState(false);
  const use24Hour = uses24HourClock();

  const doRestore = async () => {
    setRestore('busy');
    try {
      setRestore(await onRestore());
    } catch {
      setRestore('failed');
    }
  };

  const doContact = async () => {
    setContactFailed((await onContact()) === false);
  };

  const doReset = () => {
    haptics.light();
    track('plan_reset', {});
    data.resetPlan();
    setConfirm(null);
  };

  const doDelete = async () => {
    setDeleting(true);
    try {
      await onDeleteAll();
    } catch {
      setDeleting(false); // on success this screen is gone, so there is nothing to update
    }
  };

  const restoreMessage =
    restore === 'restored'
      ? copy.subscription.restored
      : restore === 'nothing'
        ? copy.subscription.nothing
        : restore === 'failed'
          ? copy.subscription.failed
          : null;

  return (
    <Screen>
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: spacing.lg,
          paddingBottom: spacing.xxl,
          gap: spacing.lg,
        }}
        testID="settings-screen"
      >
        <Text variant="title" accessibilityRole="header">
          {copy.title}
        </Text>

        {reminders.state.supported ? (
          <Card heading={copy.reminders.heading}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <View style={{ flex: 1 }}>
                <Text variant="bodyStrong">{copy.reminders.toggle}</Text>
                <Text variant="caption" color="textMuted">
                  {copy.reminders.toggleHint}
                </Text>
              </View>
              <Switch
                value={reminders.on}
                onValueChange={(next) => {
                  haptics.select();
                  void reminders.setEnabled(next);
                }}
                accessibilityLabel={copy.reminders.toggle}
                testID="reminders-switch"
              />
            </View>
            {reminders.blocked ? (
              <View style={{ gap: spacing.sm }} testID="reminders-blocked">
                <Text variant="caption" color="warning">
                  {copy.reminders.blocked}
                </Text>
                <Button
                  variant="secondary"
                  label={copy.reminders.openSettings}
                  onPress={reminders.openSystemSettings}
                  testID="reminders-open-settings"
                />
              </View>
            ) : null}
            {reminders.on ? (
              <View style={{ gap: spacing.sm }}>
                {(['morning', 'evening'] as const).map((which) => (
                  <TimeStepper
                    key={which}
                    testID={`reminder-${which}`}
                    label={copy.reminders[which]}
                    value={reminders.state.prefs[which]}
                    min={REMINDER_RANGES[which].min}
                    max={REMINDER_RANGES[which].max}
                    stepMinutes={REMINDER_STEP_MINUTES}
                    use24Hour={use24Hour}
                    onChange={(time) => reminders.setTime(which, time)}
                    earlierLabel={copy.reminders.earlier}
                    laterLabel={copy.reminders.later}
                  />
                ))}
              </View>
            ) : null}
            <Text variant="caption" color="textMuted">
              {copy.reminders.trialNote}
            </Text>
          </Card>
        ) : null}

        {usage.state.status !== 'unsupported' ? (
          <Card heading={copy.screenTime.heading}>
            <Text testID="screen-time-status">
              {usage.state.status === 'granted' ? copy.screenTime.on : copy.screenTime.off}
            </Text>
            {usage.state.status === 'granted' ? (
              <>
                <Text variant="caption" color="textMuted">
                  {copy.screenTime.turnOffHint}
                </Text>
                <Button
                  variant="secondary"
                  label={copy.screenTime.openAndroid}
                  onPress={() => usage.openAndroidSettings()}
                  testID="screen-time-open-android"
                />
              </>
            ) : (
              <Button
                variant="secondary"
                label={copy.screenTime.turnOn}
                onPress={() => void usage.request('settings')}
                testID="screen-time-turn-on"
              />
            )}
          </Card>
        ) : null}

        <Card heading={copy.subscription.heading}>
          <Text testID="subscription-status">{describeSubscription(entitlement)}</Text>
          <Button
            variant="secondary"
            label={copy.subscription.manage}
            onPress={() => {
              track('manage_subscription_tapped', {});
              onManageSubscription();
            }}
            testID="manage-subscription"
          />
          <Button
            variant="ghost"
            label={restore === 'busy' ? copy.subscription.restoring : copy.subscription.restore}
            onPress={() => void doRestore()}
            disabled={restore === 'busy'}
            testID="restore-purchases"
          />
          {restoreMessage ? (
            <Text variant="caption" color="textMuted" testID="restore-message">
              {restoreMessage}
            </Text>
          ) : null}
        </Card>

        <Card heading={copy.plan.heading}>
          {confirm === 'reset' ? (
            <Confirm
              title={copy.plan.resetTitle}
              body={copy.plan.resetBody}
              confirmLabel={copy.plan.resetConfirm}
              cancelLabel={copy.plan.cancel}
              onConfirm={doReset}
              onCancel={() => setConfirm(null)}
              testID="reset"
            />
          ) : (
            <>
              <Text color="textMuted">{copy.plan.body}</Text>
              <Button
                variant="secondary"
                label={copy.plan.reset}
                onPress={() => setConfirm('reset')}
                testID="reset-plan"
              />
            </>
          )}
        </Card>

        <Card heading={copy.privacy.heading}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">{copy.privacy.analytics}</Text>
              <Text variant="caption" color="textMuted">
                {copy.privacy.analyticsHint}
              </Text>
            </View>
            <Switch
              value={analyticsEnabled}
              onValueChange={(next) => {
                haptics.select();
                onAnalyticsChange(next);
              }}
              accessibilityLabel={copy.privacy.analytics}
              testID="analytics-switch"
            />
          </View>
        </Card>

        <Card heading={copy.about.heading}>
          <Button
            variant="ghost"
            label={copy.about.privacy}
            onPress={() => onOpenLegal('privacy')}
            testID="open-privacy"
          />
          <Button
            variant="ghost"
            label={copy.about.terms}
            onPress={() => onOpenLegal('terms')}
            testID="open-terms"
          />
          <Button
            variant="ghost"
            label={copy.about.contact}
            onPress={() => void doContact()}
            testID="contact-us"
          />
          {contactFailed ? (
            <Text variant="caption" color="warning" testID="contact-failed">
              {fillTemplate(copy.about.contactFailed, { email: brand.supportEmail })}
            </Text>
          ) : null}
          <Text variant="caption" color="textMuted" testID="app-version">
            {fillTemplate(copy.about.version, { version })}
          </Text>
        </Card>

        <Card heading={copy.data.heading}>
          {confirm === 'delete' ? (
            <Confirm
              title={copy.data.deleteTitle}
              body={copy.data.deleteBody}
              confirmLabel={deleting ? copy.data.deleting : copy.data.deleteConfirm}
              cancelLabel={copy.data.cancel}
              onConfirm={() => void doDelete()}
              onCancel={() => setConfirm(null)}
              busy={deleting}
              testID="delete"
            />
          ) : (
            <>
              <Text color="textMuted">{copy.data.body}</Text>
              <Button
                variant="secondary"
                label={copy.data.delete}
                onPress={() => setConfirm('delete')}
                testID="delete-data"
              />
            </>
          )}
        </Card>
      </ScrollView>
    </Screen>
  );
}

function Card({ heading, children }: { heading: string; children: ReactNode }) {
  const { colors, radii, spacing } = useTheme();
  return (
    <View
      style={{
        padding: spacing.lg,
        borderRadius: radii.lg,
        backgroundColor: colors.surface,
        gap: spacing.md,
      }}
    >
      <Text variant="caption" color="accent" accessibilityRole="header">
        {heading}
      </Text>
      {children}
    </View>
  );
}

function Confirm({
  title,
  body,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  busy = false,
  testID,
}: {
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
  testID: string;
}) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.md }} testID={`${testID}-confirm`}>
      <Text variant="bodyStrong">{title}</Text>
      <Text color="textMuted">{body}</Text>
      <Button
        label={confirmLabel}
        onPress={onConfirm}
        disabled={busy}
        testID={`${testID}-confirm-yes`}
      />
      <Button
        variant="ghost"
        label={cancelLabel}
        onPress={onCancel}
        disabled={busy}
        testID={`${testID}-confirm-no`}
      />
    </View>
  );
}
