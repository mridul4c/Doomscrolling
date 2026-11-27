import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useOnboardingState } from '@/core/onboarding';

import { TODAY_REFRESH_MS } from '../config/usage';
import { useAppData, useAppSnapshot } from '../data/context';
import { parseQuizProfile } from '../domain/answers';
import { useUsageAccess, useUsageContext } from './context';
import { syncUsage } from './sync';

// Not `!== 'active'`: the state can be briefly unknown at launch, and reading then is fine.
const isBackground = () =>
  AppState.currentState === 'background' || AppState.currentState === 'inactive';

/**
 * Keeps the local database in step with the phone's screen time while access is granted: a full
 * read on launch and on returning to the app, and a cheap read of today every minute.
 */
export function useUsageSync(): void {
  const { access, client } = useUsageContext();
  const data = useAppData();
  const hasPlan = useAppSnapshot().plan !== null;
  const { answers } = useOnboardingState();
  const { state } = useUsageAccess();
  const status = state.status;

  useEffect(() => {
    if (!access || !client || status !== 'granted' || !hasPlan) return;
    const apps = parseQuizProfile(answers).apps;
    let running = false;

    const run = async (scope: 'today' | 'range') => {
      if (running || isBackground()) return;
      running = true;
      try {
        const ok = await syncUsage({ client, data, apps }, scope);
        if (!ok) access.refresh(); // access may have been switched off in Settings
      } finally {
        running = false;
      }
    };

    void run('range');
    const timer = setInterval(() => void run('today'), TODAY_REFRESH_MS);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void run('range');
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [access, client, status, hasPlan, answers, data]);
}
