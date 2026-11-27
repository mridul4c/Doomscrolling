import { View } from 'react-native';

import { useTheme } from '../theme/theme';
import { Button } from '../ui/Button';
import { Screen } from '../ui/Screen';
import { Text } from '../ui/Text';

export type LegalSection = { heading?: string; body: string };
export type LegalDocument = { title: string; sections: LegalSection[] };

/** Plain, scrollable legal text with a close button. Content comes from the product. */
export function LegalScreen({
  document,
  closeLabel,
  onClose,
}: {
  document: LegalDocument;
  closeLabel: string;
  onClose: () => void;
}) {
  const { spacing } = useTheme();
  return (
    <Screen scroll>
      <View style={{ gap: spacing.lg, paddingVertical: spacing.lg }}>
        <Text variant="title" accessibilityRole="header">
          {document.title}
        </Text>
        {document.sections.map((section, index) => (
          <View key={index} style={{ gap: spacing.xs }}>
            {section.heading ? <Text variant="bodyStrong">{section.heading}</Text> : null}
            <Text color="textMuted">{section.body}</Text>
          </View>
        ))}
        <Button variant="secondary" label={closeLabel} onPress={onClose} testID="legal-close" />
      </View>
    </Screen>
  );
}
