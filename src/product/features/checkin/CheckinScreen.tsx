import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { fillTemplate } from '@/core/config';
import { haptics } from '@/core/haptics';
import { useTheme } from '@/core/theme';
import { addDays, isLocalDate, weekdayIndex, type LocalDate } from '@/core/time';
import { Button, Screen, Slider, Text } from '@/core/ui';
import { appCopy } from '@/product/config/appCopy';
import { useAppToday } from '@/product/clock';
import { useAppData, useAppSnapshot } from '@/product/data/context';
import { dailyHoursByDate } from '@/product/domain/progress';

const copy = appCopy.checkin;
export const CHECKIN_SLIDER = { min: 0, max: 16, step: 0.5, maxLabel: '16+' } as const;

/**
 * Manual screen-time check-in: the fallback when the phone can't measure usage. Saves the day's
 * total in hours; saving again replaces it.
 */
export function CheckinScreen({
  initialDate,
  onClose,
}: {
  initialDate?: string;
  onClose: () => void;
}) {
  const { colors, radii, spacing } = useTheme();
  const data = useAppData();
  const snapshot = useAppSnapshot();
  const today = useAppToday();
  const yesterday = addDays(today, -1);
  const plan = snapshot.plan;

  const canPickYesterday = !!plan && yesterday >= plan.startDate;
  const requested = isLocalDate(initialDate) ? initialDate : today;
  const [date, setDate] = useState<LocalDate>(
    requested === yesterday && canPickYesterday ? yesterday : today,
  );

  const known = dailyHoursByDate(snapshot.usage);
  const fallback = plan ? Math.round(plan.baselineHours * 2) / 2 : 5;
  const [edits, setEdits] = useState<Record<string, number>>({});
  const value = edits[date] ?? known.get(date) ?? Math.min(CHECKIN_SLIDER.max, fallback);

  const save = () => {
    haptics.success();
    data.saveCheckin(date, value);
    onClose();
  };

  const chip = (target: LocalDate, label: string) => {
    const selected = date === target;
    return (
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ selected }}
        accessibilityLabel={label}
        onPress={() => {
          haptics.select();
          setDate(target);
        }}
        testID={target === today ? 'checkin-day-today' : 'checkin-day-yesterday'}
        style={{
          minHeight: 36,
          minWidth: 96,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: spacing.lg,
          borderRadius: radii.pill,
          backgroundColor: selected ? colors.accentMuted : colors.surface,
          borderWidth: 1.5,
          borderColor: selected ? colors.accent : colors.border,
        }}
      >
        <Text variant="caption" color={selected ? 'text' : 'textMuted'}>
          {label}
        </Text>
      </Pressable>
    );
  };

  const subtitle =
    date === today
      ? copy.subtitleToday
      : fillTemplate(copy.subtitleDay, { day: appCopy.weekdays[weekdayIndex(date)] });

  return (
    <Screen>
      <View style={{ flex: 1, paddingTop: spacing.xl, gap: spacing.lg }} testID="checkin-screen">
        <View style={{ gap: spacing.sm }}>
          <Text variant="question" accessibilityRole="header">
            {copy.title}
          </Text>
          <Text color="textMuted">{subtitle}</Text>
        </View>

        {canPickYesterday ? (
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            {chip(today, copy.today)}
            {chip(yesterday, copy.yesterday)}
          </View>
        ) : null}

        <View style={{ flex: 1, justifyContent: 'center' }}>
          <Slider
            {...CHECKIN_SLIDER}
            unit={copy.unit}
            value={value}
            onChange={(next) => setEdits((prev) => ({ ...prev, [date]: next }))}
            accessibilityLabel={copy.a11y}
          />
        </View>
      </View>
      <View style={{ gap: spacing.sm, paddingBottom: spacing.lg }}>
        <Button label={copy.save} onPress={save} testID="checkin-save" />
        <Button variant="ghost" label={copy.cancel} onPress={onClose} testID="checkin-cancel" />
      </View>
    </Screen>
  );
}
