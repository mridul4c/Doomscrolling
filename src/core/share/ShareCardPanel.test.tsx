import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Sharing from 'expo-sharing';
import { PixelRatio, Text as RNText } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { ThemeProvider } from '../theme/theme';
import { ShareCardPanel, type ShareCardPanelLabels } from './ShareCardPanel';

const labels: ShareCardPanelLabels = {
  share: 'Share',
  story: 'Story',
  square: 'Square',
  error: 'Could not create the image',
  unavailable: 'Sharing is not available',
  dialogTitle: 'Share your result',
  preview: 'Card preview',
};

// The off-screen capture copy is hidden from screen readers on purpose.
const HIDDEN = { includeHiddenElements: true };

const layout = (width: number, height: number) => ({ nativeEvent: { layout: { width, height } } });

async function renderPanel(onShared = jest.fn()) {
  await render(
    <ThemeProvider>
      <ShareCardPanel
        fileName="test-card"
        labels={labels}
        onShared={onShared}
        renderCard={({ format, width }) => <RNText>{`card ${format} ${width}`}</RNText>}
      />
    </ThemeProvider>,
  );
  return onShared;
}

const measure = async () => {
  await fireEvent(screen.getByTestId('share-preview-area'), 'layout', layout(300, 400));
  await fireEvent(screen.getByTestId('share-capture-card', HIDDEN), 'layout', layout(360, 640));
};
const press = async (id: string) => {
  await fireEvent.press(screen.getByTestId(id));
  await act(async () => {});
};

describe('ShareCardPanel', () => {
  beforeEach(() => jest.clearAllMocks());

  it('sizes the preview to the space available and the capture copy to the design size', async () => {
    await renderPanel();
    await measure();
    // 9:16 in 300×400 → limited by height: 225×400.
    expect(screen.getByText('card story 225')).toBeTruthy();
    expect(screen.getByText('card story 360', HIDDEN)).toBeTruthy();
    expect(screen.getByLabelText('Card preview')).toBeTruthy();
  });

  it('keeps Share disabled until the off-screen card has been laid out', async () => {
    await renderPanel();
    expect(screen.getByTestId('share-button').props.accessibilityState.disabled).toBe(true);
    await measure();
    expect(screen.getByTestId('share-button').props.accessibilityState.disabled).toBe(false);
  });

  it('captures at 1080×1920, opens the share sheet and reports the format', async () => {
    const onShared = await renderPanel();
    await measure();
    await press('share-button');

    expect(captureRef).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        width: 1080 / PixelRatio.get(),
        height: 1920 / PixelRatio.get(),
        fileName: 'test-card-story',
      }),
    );
    expect(Sharing.shareAsync).toHaveBeenCalledWith(
      'file:///cache/quitscroll-test-1.png',
      expect.objectContaining({ mimeType: 'image/png', dialogTitle: 'Share your result' }),
    );
    expect(onShared).toHaveBeenCalledWith('story');
    expect(screen.queryByTestId('share-message')).toBeNull();
  });

  it('switches to square, which needs its own layout pass before sharing', async () => {
    const onShared = await renderPanel();
    await measure();
    await press('format-square');

    expect(screen.getByTestId('format-square').props.accessibilityState.selected).toBe(true);
    expect(screen.getByTestId('share-button').props.accessibilityState.disabled).toBe(true);

    await fireEvent(screen.getByTestId('share-capture-card', HIDDEN), 'layout', layout(360, 360));
    await press('share-button');
    expect(captureRef).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ width: 1080 / PixelRatio.get(), height: 1080 / PixelRatio.get() }),
    );
    expect(onShared).toHaveBeenCalledWith('square');
  });

  it('shows an error and reports nothing when the capture fails', async () => {
    (captureRef as jest.Mock).mockRejectedValueOnce(new Error('boom'));
    const onShared = await renderPanel();
    await measure();
    await press('share-button');

    expect(screen.getByTestId('share-message').props.children).toBe('Could not create the image');
    expect(onShared).not.toHaveBeenCalled();
  });

  it('tells the user when sharing is unavailable', async () => {
    (Sharing.isAvailableAsync as jest.Mock).mockResolvedValueOnce(false);
    const onShared = await renderPanel();
    await measure();
    await press('share-button');

    expect(screen.getByTestId('share-message').props.children).toBe('Sharing is not available');
    expect(onShared).not.toHaveBeenCalled();
  });
});
