import { useLocalSearchParams, useRouter } from 'expo-router';

import { CheckinScreen } from '@/product/features/checkin/CheckinScreen';

export default function Checkin() {
  const router = useRouter();
  const { date } = useLocalSearchParams<{ date?: string }>();
  return (
    <CheckinScreen
      initialDate={date}
      onClose={() => (router.canGoBack() ? router.back() : router.replace('/'))}
    />
  );
}
