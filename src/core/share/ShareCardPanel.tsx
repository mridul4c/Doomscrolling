import { useState, type ReactNode } from 'react';
import { Pressable, View, type LayoutChangeEvent } from 'react-native';

import { useTheme } from '../theme/theme';
import { Button } from '../ui/Button';
import { Text } from '../ui/Text';
import { haptics } from '../haptics';
import { CARD_DESIGN_WIDTH, cardHeightFor, fitCard, type CardFormat } from './sizes';
import { useCardShare } from './useCardShare';

export type ShareCardPanelLabels = {
  share: string;
  story: string;
  square: string;
  error: string;
  unavailable: string;
  dialogTitle: string;
  /** Screen-reader description of the card preview. */
  preview: string;
};

export type ShareCardPanelProps = {
  /** Draws the card at `width` dp. Called for the visible preview and the off-screen capture. */
  renderCard: (args: { format: CardFormat; width: number }) => ReactNode;
  fileName: string;
  labels: ShareCardPanelLabels;
  /** Called when the share sheet was opened (the closest signal Android gives). */
  onShared: (format: CardFormat) => void;
  initialFormat?: CardFormat;
  /** Extra footer content under the share button (e.g. a Continue button). */
  children?: ReactNode;
};

/**
 * Preview + format toggle + share button. The preview is sized to the space available; the image
 * that gets shared is a separate, full-size copy rendered off-screen.
 */
export function ShareCardPanel({
  renderCard,
  fileName,
  labels,
  onShared,
  initialFormat = 'story',
  children,
}: ShareCardPanelProps) {
  const { colors, radii, spacing } = useTheme();
  const [format, setFormat] = useState<CardFormat>(initialFormat);
  const [area, setArea] = useState({ width: 0, height: 0 });
  const [message, setMessage] = useState<string | null>(null);
  const { cardRef, busy, isReady, onCardLayout, share } = useCardShare({
    fileName,
    dialogTitle: labels.dialogTitle,
  });

  const fit = fitCard(format, area.width, area.height);

  const onShare = async () => {
    haptics.light();
    setMessage(null);
    const outcome = await share(format);
    if (outcome === 'opened') onShared(format);
    else if (outcome === 'unavailable') setMessage(labels.unavailable);
    else setMessage(labels.error);
  };

  const chooseFormat = (next: CardFormat) => {
    if (next === format) return;
    haptics.select();
    setMessage(null);
    setFormat(next);
  };

  return (
    <View style={{ flex: 1 }}>
      <View
        testID="share-preview-area"
        onLayout={(event: LayoutChangeEvent) => {
          const { width, height } = event.nativeEvent.layout;
          setArea({ width, height });
        }}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
      >
        {fit.width > 0 ? (
          <View
            accessible
            accessibilityRole="image"
            accessibilityLabel={labels.preview}
            style={{ borderRadius: radii.md, overflow: 'hidden' }}
          >
            {renderCard({ format, width: fit.width })}
          </View>
        ) : null}
      </View>

      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'center',
          gap: spacing.sm,
          paddingVertical: spacing.md,
        }}
      >
        {(['story', 'square'] as const).map((option) => {
          const selected = option === format;
          return (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={labels[option]}
              onPress={() => chooseFormat(option)}
              testID={`format-${option}`}
              style={{
                minHeight: 36,
                minWidth: 80,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: spacing.lg,
                borderRadius: radii.pill,
                backgroundColor: selected ? colors.accentMuted : colors.surface,
                borderWidth: 1.5,
                borderColor: selected ? colors.accent : colors.border,
              }}
            >
              <Text variant="caption" color={selected ? 'text' : 'textMuted'}>
                {labels[option]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {message ? (
        <Text
          variant="caption"
          color="danger"
          accessibilityRole="alert"
          style={{ textAlign: 'center', paddingBottom: spacing.sm }}
          testID="share-message"
        >
          {message}
        </Text>
      ) : null}

      <View style={{ gap: spacing.sm, paddingBottom: spacing.lg }}>
        <Button
          label={labels.share}
          onPress={onShare}
          disabled={busy || !isReady(format)}
          testID="share-button"
        />
        {children}
      </View>

      {/* Full-size copy for the exported image. Off-screen, but laid out and not collapsed. */}
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ position: 'absolute', left: -10000, top: 0 }}
      >
        <View
          key={format}
          ref={cardRef}
          collapsable={false}
          testID="share-capture-card"
          onLayout={() => onCardLayout(format)}
          style={{ width: CARD_DESIGN_WIDTH, height: cardHeightFor(format, CARD_DESIGN_WIDTH) }}
        >
          {renderCard({ format, width: CARD_DESIGN_WIDTH })}
        </View>
      </View>
    </View>
  );
}
