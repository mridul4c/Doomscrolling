import { Platform } from 'react-native';

import { OnboardingFlow } from '@/core/onboarding';
import { quizConfig } from '@/product/config/quiz';
import { copy } from '@/product/config/copy';
import { customSteps } from '@/product/features/onboarding/customSteps';
import { experiments } from '@/product/storage';

export default function Onboarding() {
  return (
    <OnboardingFlow
      config={quizConfig}
      platform={Platform.OS === 'ios' ? 'ios' : 'android'}
      experiments={experiments}
      customSteps={customSteps}
      labels={copy.onboarding}
    />
  );
}
