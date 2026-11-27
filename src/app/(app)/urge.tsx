import { useRouter } from 'expo-router';

import { useAppSnapshot } from '@/product/data/context';
import { UrgeScreen } from '@/product/features/urge/UrgeScreen';
import { FALLBACK_TIME_BACK_STEP } from '@/product/config/planTasks';

export default function Urge() {
  const router = useRouter();
  const { plan } = useAppSnapshot();
  return (
    <UrgeScreen
      redirectStep={plan?.redirectStep ?? FALLBACK_TIME_BACK_STEP}
      onClose={() => (router.canGoBack() ? router.back() : router.replace('/'))}
    />
  );
}
