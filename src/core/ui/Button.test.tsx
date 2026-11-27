import { fireEvent, render, screen } from '@testing-library/react-native';

import { ThemeProvider } from '../theme/theme';
import { Button } from './Button';

describe('Button', () => {
  it('calls onPress and exposes a button role with a label', async () => {
    const onPress = jest.fn();
    await render(
      <ThemeProvider>
        <Button label="Start" onPress={onPress} />
      </ThemeProvider>,
    );

    const button = screen.getByRole('button', { name: 'Start' });
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not fire when disabled', async () => {
    const onPress = jest.fn();
    await render(
      <ThemeProvider>
        <Button label="Start" onPress={onPress} disabled />
      </ThemeProvider>,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Start' }));
    expect(onPress).not.toHaveBeenCalled();
  });
});
