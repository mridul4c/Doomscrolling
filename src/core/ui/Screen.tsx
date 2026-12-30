import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '../theme/theme';

export type ScreenProps = {
  children: ReactNode;
  /** Onboarding screens must fit without scrolling; leave false there. */
  scroll?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Drawn edge to edge behind the content (e.g. `<Glow />`). */
  background?: ReactNode;
};

export function Screen({ children, scroll = false, style, background }: ScreenProps) {
  const { colors, layout } = useTheme();
  const padding = { paddingHorizontal: layout.screenPaddingX };

  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: colors.bg }]}>
      {background}
      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.scrollContent, padding, style]}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.fill, padding, style]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scrollContent: { flexGrow: 1 },
});
