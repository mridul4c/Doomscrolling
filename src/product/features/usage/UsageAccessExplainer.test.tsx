import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { BackHandler } from 'react-native';

import { ThemeProvider } from '@/core/theme';
import { usageCopy } from '@/product/config/usageCopy';
import { createTestUsage } from '@/product/usage/testing';

import { UsageAccessExplainer } from './UsageAccessExplainer';

async function setup() {
  const t = createTestUsage({ granted: false });
  await render(<ThemeProvider>{t.wrap(<UsageAccessExplainer />)}</ThemeProvider>);
  return t;
}

describe('UsageAccessExplainer', () => {
  it('renders nothing until access is requested', async () => {
    await setup();
    expect(screen.queryByTestId('usage-explainer')).toBeNull();
  });

  it('says what is read and that it stays on the phone, before asking', async () => {
    const t = await setup();
    await act(async () => void t.access.request('onboarding'));
    expect(screen.getByTestId('usage-explainer')).toBeTruthy();
    expect(screen.getByText(usageCopy.explainer.title)).toBeTruthy();
    for (const point of usageCopy.explainer.points) expect(screen.getByText(point)).toBeTruthy();
    expect(usageCopy.explainer.points.join(' ')).toMatch(/stays on your phone/i);
  });

  it('open settings → waiting screen → closes itself once access is on', async () => {
    const t = await setup();
    let result!: Promise<boolean>;
    await act(async () => void (result = t.access.request('onboarding')));

    await fireEvent.press(screen.getByTestId('usage-open-settings'));
    expect(t.phone.openedSettings).toHaveBeenCalledTimes(1);
    expect(screen.getByText(usageCopy.explainer.waitingTitle)).toBeTruthy();

    t.phone.state.granted = true;
    await act(async () => t.access.refresh());
    expect(await result).toBe(true);
    expect(screen.queryByTestId('usage-explainer')).toBeNull();
  });

  it('offers another try when the user comes back without turning it on', async () => {
    const t = await setup();
    await act(async () => void t.access.request('settings'));
    await fireEvent.press(screen.getByTestId('usage-open-settings'));
    await act(async () => t.access.refresh());

    expect(screen.getByText(usageCopy.explainer.deniedTitle)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('usage-retry'));
    expect(t.phone.openedSettings).toHaveBeenCalledTimes(2);
  });

  it('"Not now" closes it and resolves false', async () => {
    const t = await setup();
    let result!: Promise<boolean>;
    await act(async () => void (result = t.access.request('onboarding')));
    await fireEvent.press(screen.getByTestId('usage-not-now'));
    expect(await result).toBe(false);
    expect(screen.queryByTestId('usage-explainer')).toBeNull();
  });

  it('the Android back button means "not now"', async () => {
    let handler: (() => boolean) | undefined;
    const spy = jest.spyOn(BackHandler, 'addEventListener').mockImplementation(((
      _event: string,
      cb: () => boolean,
    ) => {
      handler = cb;
      return { remove: jest.fn() };
    }) as never);
    try {
      const t = await setup();
      let result!: Promise<boolean>;
      await act(async () => void (result = t.access.request('onboarding')));
      expect(handler).toBeDefined();
      await act(async () => void expect(handler!()).toBe(true));
      expect(await result).toBe(false);
    } finally {
      spy.mockRestore();
    }
  });
});
