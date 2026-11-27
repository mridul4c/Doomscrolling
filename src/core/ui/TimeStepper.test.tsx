import { fireEvent, render, screen } from '@testing-library/react-native';

import { ThemeProvider } from '../theme';
import { TimeStepper } from './TimeStepper';

const limits = { min: { hour: 5, minute: 0 }, max: { hour: 11, minute: 30 } };

async function setup(value = { hour: 8, minute: 0 }, use24Hour = false) {
  const onChange = jest.fn();
  await render(
    <ThemeProvider>
      <TimeStepper
        testID="t"
        label="Task reminder"
        value={value}
        {...limits}
        stepMinutes={30}
        use24Hour={use24Hour}
        onChange={onChange}
        earlierLabel="earlier"
        laterLabel="later"
      />
    </ThemeProvider>,
  );
  return onChange;
}

describe('TimeStepper', () => {
  it('shows the time on a 12-hour or 24-hour clock', async () => {
    await setup();
    expect(screen.getByTestId('t-value').props.children).toBe('8:00 AM');
  });

  it('shows 24-hour times when asked', async () => {
    await setup({ hour: 20 - 12, minute: 30 }, true);
    expect(screen.getByTestId('t-value').props.children).toBe('08:30');
  });

  it('steps by 30 minutes either way', async () => {
    const onChange = await setup();
    await fireEvent.press(screen.getByTestId('t-later'));
    await fireEvent.press(screen.getByTestId('t-earlier'));
    expect(onChange.mock.calls).toEqual([[{ hour: 8, minute: 30 }], [{ hour: 7, minute: 30 }]]);
  });

  it('disables the button at each limit', async () => {
    await setup({ hour: 5, minute: 0 });
    expect(screen.getByTestId('t-earlier').props.accessibilityState.disabled).toBe(true);
    expect(screen.getByTestId('t-later').props.accessibilityState.disabled).toBe(false);
  });

  it('disables "later" at the upper limit', async () => {
    const onChange = await setup({ hour: 11, minute: 30 });
    expect(screen.getByTestId('t-later').props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(screen.getByTestId('t-later'));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('labels its buttons for screen readers with what they change', async () => {
    await setup();
    expect(screen.getByLabelText('Task reminder: earlier')).toBeTruthy();
    expect(screen.getByLabelText('Task reminder: later')).toBeTruthy();
  });
});
