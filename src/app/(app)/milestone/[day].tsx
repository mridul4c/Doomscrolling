import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';

import { MilestoneShareScreen } from '@/product/features/share/MilestoneShareScreen';
import { parseMilestoneParams } from '@/product/features/share/milestone';

export default function MilestoneRoute() {
  const router = useRouter();
  const raw = useLocalSearchParams<{ day: string; hours?: string; streak?: string }>();
  const params = parseMilestoneParams(raw);

  if (!params) return <Redirect href="/" />;
  return <MilestoneShareScreen params={params} onClose={() => router.back()} />;
}
