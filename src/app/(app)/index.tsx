import { useRouter } from 'expo-router';

import { Button, Screen, Text } from '@/core/ui';
import { copy } from '@/product/config/copy';
import { purchases } from '@/product/purchases';

// Placeholder: M5 replaces this with the Today screen.
export default function TodayPlaceholder() {
  const router = useRouter();
  const { title, body } = copy.placeholders.app;
  return (
    <Screen style={{ justifyContent: 'center', gap: 16 }}>
      <Text variant="title">{title}</Text>
      <Text color="textMuted">{body}</Text>
      {__DEV__ ? (
        <>
          {/* Dev-only: preview the milestone share cards with sample numbers. */}
          {([7, 14, 30] as const).map((day) => (
            <Button
              key={day}
              variant="secondary"
              label={`Milestone card, day ${day} (dev only)`}
              onPress={() =>
                router.push({
                  pathname: '/milestone/[day]',
                  params: { day: String(day), hours: String(day * 0.7), streak: String(day) },
                })
              }
              testID={`dev-milestone-${day}`}
            />
          ))}
          {purchases.devControls ? (
            <Button
              label="Lock again (dev only)"
              variant="ghost"
              onPress={purchases.devControls.revoke}
              testID="dev-lock"
            />
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}
