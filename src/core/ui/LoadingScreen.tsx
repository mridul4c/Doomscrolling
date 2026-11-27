import { ActivityIndicator, View } from 'react-native';

import { useTheme } from '../theme/theme';

/** Shown while the app decides where to send the user (after the splash screen has gone). */
export function LoadingScreen() {
  const { colors } = useTheme();
  return (
    <View
      accessibilityRole="progressbar"
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.bg,
      }}
    >
      <ActivityIndicator color={colors.accent} />
    </View>
  );
}
