import * as Sharing from 'expo-sharing';
import { PixelRatio } from 'react-native';
import { captureRef, releaseCapture } from 'react-native-view-shot';

type CaptureModule = typeof import('./capture');

// capture.ts remembers the last file at module level, so each test gets a fresh copy.
function load(): CaptureModule {
  let mod!: CaptureModule;
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mod = require('./capture') as CaptureModule;
  });
  return mod;
}

const target = { current: {} } as Parameters<CaptureModule['captureCardImage']>[0];

describe('capture', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    (captureRef as jest.Mock).mockResolvedValue('file:///cache/card-1.png');
  });
  afterEach(() => jest.useRealTimers());

  it('captures a PNG at exactly the target pixel size, in logical pixels', async () => {
    const { captureCardImage } = load();
    const uri = await captureCardImage(target, 'story', 'quitscroll-result-story');

    expect(uri).toBe('file:///cache/card-1.png');
    expect(captureRef).toHaveBeenCalledWith(target, {
      format: 'png',
      quality: 1,
      result: 'tmpfile',
      fileName: 'quitscroll-result-story',
      width: 1080 / PixelRatio.get(),
      height: 1920 / PixelRatio.get(),
    });
  });

  it('uses a 1:1 capture for the square format', async () => {
    const { captureCardImage } = load();
    await captureCardImage(target, 'square', 'quitscroll-result-square');
    const options = (captureRef as jest.Mock).mock.calls[0][1];
    expect(options.width).toBe(options.height);
  });

  it('deletes the previous capture before taking a new one', async () => {
    const { captureCardImage } = load();
    await captureCardImage(target, 'story', 'a-story');
    expect(releaseCapture).not.toHaveBeenCalled();

    (captureRef as jest.Mock).mockResolvedValue('file:///cache/card-2.png');
    await captureCardImage(target, 'story', 'a-story');
    expect(releaseCapture).toHaveBeenCalledWith('file:///cache/card-1.png');
  });

  it('opens the share sheet as an image and cleans the file up later, not immediately', async () => {
    const { shareCardImage, RELEASE_DELAY_MS } = load();
    const outcome = await shareCardImage('file:///cache/card-1.png', 'Share your result');

    expect(outcome).toBe('opened');
    expect(Sharing.shareAsync).toHaveBeenCalledWith('file:///cache/card-1.png', {
      mimeType: 'image/png',
      dialogTitle: 'Share your result',
    });
    expect(releaseCapture).not.toHaveBeenCalled();
    jest.advanceTimersByTime(RELEASE_DELAY_MS + 1);
    expect(releaseCapture).toHaveBeenCalledWith('file:///cache/card-1.png');
  });

  it('reports when sharing is unavailable without opening anything', async () => {
    (Sharing.isAvailableAsync as jest.Mock).mockResolvedValueOnce(false);
    const { shareCardImage } = load();
    expect(await shareCardImage('file:///x.png', 'Title')).toBe('unavailable');
    expect(Sharing.shareAsync).not.toHaveBeenCalled();
  });

  it('never throws if deleting a temp file fails', () => {
    (releaseCapture as jest.Mock).mockImplementationOnce(() => {
      throw new Error('gone');
    });
    const { releaseCardImage } = load();
    expect(() => releaseCardImage('file:///x.png')).not.toThrow();
  });
});
