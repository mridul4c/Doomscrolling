import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ThemeProvider } from '../theme/theme';
import { HoldButton } from './HoldButton';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const tick = (ms: number) => act(async () => void jest.advanceTimersByTime(ms));

async function setup(done = false) {
  const onComplete = jest.fn();
  await render(
    <ThemeProvider>
      <HoldButton
        label="Hold"
        holdingLabel="Keep holding"
        doneLabel="Done"
        holdMs={1000}
        done={done}
        onComplete={onComplete}
        testID="hold"
      />
    </ThemeProvider>,
  );
  return onComplete;
}

describe('HoldButton', () => {
  it('completes once after being held long enough', async () => {
    const onComplete = await setup();
    await fireEvent(screen.getByTestId('hold'), 'pressIn');
    expect(screen.getByText('Keep holding')).toBeTruthy();
    await tick(999);
    expect(onComplete).not.toHaveBeenCalled();
    await tick(1);
    expect(onComplete).toHaveBeenCalledTimes(1);
    await fireEvent(screen.getByTestId('hold'), 'pressOut');
    await tick(5000);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('starts over when released early', async () => {
    const onComplete = await setup();
    await fireEvent(screen.getByTestId('hold'), 'pressIn');
    await tick(600);
    await fireEvent(screen.getByTestId('hold'), 'pressOut');
    expect(screen.getByText('Hold')).toBeTruthy();
    await tick(5000);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('completes with a normal activation from a screen reader', async () => {
    const onComplete = await setup();
    await fireEvent(screen.getByTestId('hold'), 'accessibilityAction', {
      nativeEvent: { actionName: 'activate' },
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('is inert once done', async () => {
    const onComplete = await setup(true);
    expect(screen.getByText('Done')).toBeTruthy();
    await fireEvent(screen.getByTestId('hold'), 'pressIn');
    await tick(2000);
    expect(onComplete).not.toHaveBeenCalled();
  });
});
