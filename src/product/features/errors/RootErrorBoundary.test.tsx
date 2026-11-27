import { fireEvent, render, screen } from '@testing-library/react-native';

import { createAnalytics, initAnalytics } from '@/core/analytics';
import { errorCopy } from '@/product/config/errorCopy';

import { RootErrorBoundary } from './RootErrorBoundary';

const recordError = jest.fn();
beforeEach(() => {
  recordError.mockClear();
  initAnalytics(
    createAnalytics(
      [],
      [{ name: 'test', recordError, log: jest.fn(), setCollectionEnabled: jest.fn() }],
    ),
  );
});

describe('RootErrorBoundary', () => {
  it('shows a calm message and no technical detail', async () => {
    const error = new Error('TypeError: x is not a function at Foo.bar (index.bundle:1234)');
    await render(<RootErrorBoundary error={error} retry={async () => {}} />);
    expect(screen.getByText(errorCopy.title)).toBeTruthy();
    expect(screen.getByText(errorCopy.body)).toBeTruthy();
    expect(screen.queryByText(/TypeError|bundle/)).toBeNull();
  });

  it('reports the error once, with where it happened', async () => {
    const error = new Error('boom');
    const view = await render(<RootErrorBoundary error={error} retry={async () => {}} />);
    expect(recordError).toHaveBeenCalledTimes(1);
    expect(recordError).toHaveBeenCalledWith(error, 'ErrorBoundary');
    await view.rerender(<RootErrorBoundary error={error} retry={async () => {}} />);
    expect(recordError).toHaveBeenCalledTimes(1);
  });

  it('retries on the button', async () => {
    const retry = jest.fn(async () => {});
    await render(<RootErrorBoundary error={new Error('x')} retry={retry} />);
    await fireEvent.press(screen.getByTestId('error-retry'));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('is announced to screen readers as an alert', async () => {
    await render(<RootErrorBoundary error={new Error('x')} retry={async () => {}} />);
    expect(screen.getByTestId('error-screen').props.accessibilityRole).toBe('alert');
  });
});
