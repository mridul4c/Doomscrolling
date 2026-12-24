import { StyleSheet, View } from 'react-native';

import { Text } from '@/core/ui';
import { qaCopy } from '@/product/config/qaCopy';

/**
 * A thin label across the top of every screen in the QA build, so nobody mistakes simulated
 * purchases for the real app. Shows nothing in any other build.
 */
export function QaBadge({ enabled }: { enabled: boolean }) {
  if (!enabled) return null;
  return (
    <View pointerEvents="none" style={styles.wrap} testID="qa-badge" accessibilityElementsHidden>
      <Text variant="caption" color="warning" style={styles.text}>
        {qaCopy.badge}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center', zIndex: 1000 },
  text: { fontSize: 10, lineHeight: 12, letterSpacing: 0.4 },
});
