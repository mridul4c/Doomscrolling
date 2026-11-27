import * as Haptics from 'expo-haptics';

import { haptics } from './haptics';

describe('haptics', () => {
  afterEach(() => jest.clearAllMocks());

  it('calls the matching feedback', () => {
    haptics.select();
    haptics.light();
    haptics.success();
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
    expect(Haptics.impactAsync).toHaveBeenCalledWith('light');
    expect(Haptics.notificationAsync).toHaveBeenCalledWith('success');
  });

  it('never throws, even if the native call throws, rejects or returns nothing', () => {
    (Haptics.selectionAsync as jest.Mock).mockImplementationOnce(() => {
      throw new Error('native crash');
    });
    (Haptics.impactAsync as jest.Mock).mockImplementationOnce(() =>
      Promise.reject(new Error('no')),
    );
    (Haptics.notificationAsync as jest.Mock).mockImplementationOnce(() => undefined);
    expect(() => {
      haptics.select();
      haptics.light();
      haptics.success();
    }).not.toThrow();
  });
});
