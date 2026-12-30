import { Platform } from 'react-native';

import { OnboardingFlow } from '@/core/onboarding';
import { quizConfig } from '@/product/config/quiz';
import { copy } from '@/product/config/copy';
import { customSteps } from '@/product/features/onboarding/customSteps';
import { onboardingVisuals } from '@/product/features/onboarding/visuals';
import { experiments } from '@/product/storage';
import { measureScreenTime } from '@/product/usage';

export default function Onboarding() {
  return (
    <OnboardingFlow
      config={quizConfig}
      platform={Platform.OS === 'ios' ? 'ios' : 'android'}
      experiments={experiments}
      customSteps={customSteps}
      visuals={onboardingVisuals}
      labels={copy.onboarding}
      onMeasureScreenTime={measureScreenTime}
    />
  );
}
