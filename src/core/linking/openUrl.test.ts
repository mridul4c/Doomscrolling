import { Linking } from 'react-native';

import { openAppSettings, openUrl } from './openUrl';

describe('openUrl', () => {
  it('opens the link and says so', async () => {
    const spy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    try {
      expect(await openUrl('https://example.com')).toBe(true);
      expect(spy).toHaveBeenCalledWith('https://example.com');
    } finally {
      spy.mockRestore();
    }
  });

  it('never throws when nothing can open it', async () => {
    const spy = jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('No app found'));
    try {
      await expect(openUrl('mailto:a@b.co')).resolves.toBe(false);
    } finally {
      spy.mockRestore();
    }
  });

  it('survives a link call that throws at once', async () => {
    const spy = jest.spyOn(Linking, 'openURL').mockImplementation(() => {
      throw new Error('sync');
    });
    try {
      await expect(openUrl('https://x.y')).resolves.toBe(false);
    } finally {
      spy.mockRestore();
    }
  });

  it('opens the app settings, or reports that it could not', async () => {
    const spy = jest.spyOn(Linking, 'openSettings').mockResolvedValueOnce(undefined);
    try {
      expect(await openAppSettings()).toBe(true);
      spy.mockRejectedValueOnce(new Error('x'));
      expect(await openAppSettings()).toBe(false);
    } finally {
      spy.mockRestore();
    }
  });
});
