import { useRouter } from 'expo-router';

import { recordError } from '@/core/analytics';

import { advanceDevDays, resetDevClock } from '@/product/clock';
import { devToolsEnabled } from '@/product/qa';
import { TodayScreen } from '@/product/features/today/TodayScreen';
import { purchases } from '@/product/purchases';

export default function Today() {
  const router = useRouter();
  return (
    <TodayScreen
      onUrge={() => router.push('/urge')}
      onCheckin={(date) => router.push({ pathname: '/checkin', params: date ? { date } : {} })}
      onMilestone={({ day, hours, streak }) =>
        router.push({
          pathname: '/milestone/[day]',
          params: { day: String(day), hours: hours.toFixed(1), streak: String(streak) },
        })
      }
      devTools={
        devToolsEnabled
          ? {
              nextDay: () => advanceDevDays(1),
              resetClock: resetDevClock,
              lock: purchases.devControls?.revoke,
              testError: () =>
                recordError(new Error('QuitScroll test error (handled)'), 'dev-test'),
              testCrash: () => {
                // Thrown outside React so it is a real unhandled error, reported as a fatal crash.
                setTimeout(() => {
                  throw new Error('QuitScroll test crash (unhandled)');
                }, 100);
              },
              milestone: (day) =>
                router.push({
                  pathname: '/milestone/[day]',
                  params: { day: String(day), hours: String(day * 0.7), streak: String(day) },
                }),
            }
          : undefined
      }
    />
  );
}
