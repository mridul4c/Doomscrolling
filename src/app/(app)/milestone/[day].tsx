import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';

import { useAppData } from '@/product/data/context';
import { MilestoneShareScreen } from '@/product/features/share/MilestoneShareScreen';
import { parseMilestoneParams } from '@/product/features/share/milestone';

export default function MilestoneRoute() {
  const router = useRouter();
  const data = useAppData();
  const raw = useLocalSearchParams<{ day: string; hours?: string; streak?: string }>();
  const params = parseMilestoneParams(raw);

  if (!params) return <Redirect href="/" />;
  return (
    <MilestoneShareScreen
      params={params}
      // Once shared, the Today card for this milestone goes away.
      onShared={() => data.markMilestoneHandled(params.milestone)}
      onClose={() => router.back()}
    />
  );
}
