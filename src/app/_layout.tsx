import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { EntitlementProvider } from '@/core/entitlement';
import { useGateRoute } from '@/core/gate';
import { colors, ThemeProvider } from '@/core/theme';
import { LoadingScreen } from '@/core/ui';
import { bootstrapAnalytics } from '@/product/analytics/bootstrap';
import { brand } from '@/product/config/brand';
import { fontSources } from '@/product/config/fonts';
import { appData } from '@/product/data';
import { AppDataProvider } from '@/product/data/context';
import { QaBadge } from '@/product/features/qa/QaBadge';
import { UsageAccessExplainer } from '@/product/features/usage/UsageAccessExplainer';
import { purchases } from '@/product/purchases';
import { isQaBuild } from '@/product/qa';
import { reminderService } from '@/product/reminders';
import { RemindersProvider } from '@/product/reminders/context';
import { usageAccess, usageClient } from '@/product/usage';
import { UsageProvider } from '@/product/usage/context';
import { bootstrapStorage } from '@/product/storage';

// Shown by Expo Router if rendering throws anywhere in the app.
export { RootErrorBoundary as ErrorBoundary } from '@/product/features/errors/RootErrorBoundary';

void SplashScreen.preventAutoHideAsync();
bootstrapStorage();
bootstrapAnalytics();

function GatedStack() {
  const route = useGateRoute();

  useEffect(() => {
    if (route !== 'loading') SplashScreen.hide();
  }, [route]);

  // The splash stays up until the first route is known; after that, show a plain spinner.
  if (route === 'loading') return <LoadingScreen />;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Protected guard={route === 'onboarding'}>
        <Stack.Screen name="(onboarding)" />
      </Stack.Protected>
      <Stack.Protected guard={route === 'verify'}>
        <Stack.Screen name="(verify)" />
      </Stack.Protected>
      <Stack.Protected guard={route === 'paywall'}>
        <Stack.Screen name="(paywall)" />
      </Stack.Protected>
      <Stack.Protected guard={route === 'app'}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      {/* Not gated: the paywall links to the terms and privacy pages. */}
      <Stack.Screen name="legal/[kind]" options={{ presentation: 'modal' }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontSources);
  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaProvider>
        <ThemeProvider overrides={brand.theme}>
          <EntitlementProvider source={purchases.source}>
            <AppDataProvider data={appData}>
              <UsageProvider access={usageAccess} client={usageClient}>
                <RemindersProvider service={reminderService}>
                  <StatusBar style="light" />
                  <GatedStack />
                  <UsageAccessExplainer />
                  <QaBadge enabled={isQaBuild} />
                </RemindersProvider>
              </UsageProvider>
            </AppDataProvider>
          </EntitlementProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
