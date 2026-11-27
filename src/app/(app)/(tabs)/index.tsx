import { useRouter } from 'expo-router';

import { advanceDevDays, resetDevClock } from '@/product/clock';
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
        __DEV__
          ? {
              nextDay: () => advanceDevDays(1),
              resetClock: resetDevClock,
              lock: purchases.devControls?.revoke,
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
