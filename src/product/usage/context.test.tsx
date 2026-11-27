import { act, render, renderHook } from '@testing-library/react-native';
import { Text } from 'react-native';

import { useUsageAccess } from './context';
import { captureAppState, createTestUsage } from './testing';

describe('UsageProvider', () => {
  it('without a provider, tracking is unsupported and requests resolve false', async () => {
    const { result } = await renderHook(() => useUsageAccess());
    expect(result.current.state.status).toBe('unsupported');
    expect(await result.current.request('settings')).toBe(false);
    expect(() => result.current.decline()).not.toThrow();
    expect(() => result.current.openSettings()).not.toThrow();
  });

  it('re-checks the permission whenever the app returns to the foreground', async () => {
    const appState = captureAppState();
    try {
      const t = createTestUsage({ granted: false });
      function Probe() {
        return <Text testID="status">{useUsageAccess().state.status}</Text>;
      }
      const view = await render(t.wrap(<Probe />));
      expect(view.getByTestId('status').props.children).toBe('not_granted');

      t.phone.state.granted = true; // switched on in Android's settings
      await act(async () => appState.emit('background'));
      expect(view.getByTestId('status').props.children).toBe('not_granted');
      await act(async () => appState.emit('active'));
      expect(view.getByTestId('status').props.children).toBe('granted');
      expect(t.events).toEqual([{ name: 'usage_access_granted', props: { source: 'settings' } }]);

      await view.unmount();
      expect(appState.count()).toBe(0);
    } finally {
      appState.restore();
    }
  });
});
