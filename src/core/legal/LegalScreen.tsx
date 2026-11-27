import { View } from 'react-native';

import { openUrl } from '../linking/openUrl';

import { useTheme } from '../theme/theme';
import { Button } from '../ui/Button';
import { Screen } from '../ui/Screen';
import { Text } from '../ui/Text';
import type { LegalBlock, LegalDocument, LegalInline } from './markdown';

export type { LegalBlock, LegalDocument, LegalInline, LegalSection } from './markdown';

const BODY = { fontSize: 15, lineHeight: 22 } as const;

function Inline({ content }: { content: LegalInline[] }) {
  return (
    <>
      {content.map((span, index) => {
        if (span.href) {
          const href = span.href;
          return (
            <Text
              key={index}
              color="accent"
              accessibilityRole="link"
              style={{ ...BODY, textDecorationLine: 'underline' }}
              onPress={() => void openUrl(href)}
            >
              {span.text}
            </Text>
          );
        }
        return span.bold ? (
          <Text key={index} variant="bodyStrong" style={BODY}>
            {span.text}
          </Text>
        ) : (
          span.text
        );
      })}
    </>
  );
}

function Block({ block }: { block: LegalBlock }) {
  const { spacing } = useTheme();
  if (block.type === 'p') {
    return (
      <Text color="textMuted" style={BODY}>
        <Inline content={block.content} />
      </Text>
    );
  }
  return (
    <View style={{ gap: spacing.xs }}>
      {block.items.map((item, index) => (
        <View key={index} style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Text color="textMuted" style={BODY} accessibilityElementsHidden>
            •
          </Text>
          <Text color="textMuted" style={[BODY, { flex: 1 }]}>
            <Inline content={item} />
          </Text>
        </View>
      ))}
    </View>
  );
}

/** Scrollable legal text with a close button. Content comes from the product (generated from Markdown). */
export function LegalScreen({
  document,
  updatedLabel,
  closeLabel,
  onClose,
}: {
  document: LegalDocument;
  /** For example "Last updated: 27 November 2026". */
  updatedLabel: string;
  closeLabel: string;
  onClose: () => void;
}) {
  const { spacing } = useTheme();
  return (
    <Screen scroll>
      <View style={{ gap: spacing.lg, paddingVertical: spacing.lg }}>
        <View style={{ gap: spacing.xs }}>
          <Text variant="title" accessibilityRole="header">
            {document.title}
          </Text>
          <Text variant="caption" color="textMuted" testID="legal-updated">
            {updatedLabel}
          </Text>
        </View>
        {document.sections.map((section, index) => (
          <View key={index} style={{ gap: spacing.sm }}>
            {section.heading ? (
              <Text variant="bodyStrong" accessibilityRole="header">
                {section.heading}
              </Text>
            ) : null}
            {section.blocks.map((block, blockIndex) => (
              <Block key={blockIndex} block={block} />
            ))}
          </View>
        ))}
        <Button variant="secondary" label={closeLabel} onPress={onClose} testID="legal-close" />
      </View>
    </Screen>
  );
}
