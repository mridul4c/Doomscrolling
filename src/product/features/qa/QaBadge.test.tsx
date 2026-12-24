import { render, screen } from '@testing-library/react-native';

import { ThemeProvider } from '@/core/theme';
import { qaCopy } from '@/product/config/qaCopy';

import { QaBadge } from './QaBadge';

describe('QaBadge', () => {
  it('labels the QA build and says purchases are simulated', async () => {
    await render(
      <ThemeProvider>
        <QaBadge enabled />
      </ThemeProvider>,
    );
    expect(screen.getByText(qaCopy.badge, { includeHiddenElements: true })).toBeTruthy();
    expect(qaCopy.badge).toMatch(/simulated/i);
  });

  it('is absent in every other build', async () => {
    await render(
      <ThemeProvider>
        <QaBadge enabled={false} />
      </ThemeProvider>,
    );
    expect(screen.queryByTestId('qa-badge')).toBeNull();
  });

  it('never blocks touches on what is underneath', async () => {
    await render(
      <ThemeProvider>
        <QaBadge enabled />
      </ThemeProvider>,
    );
    expect(
      screen.getByTestId('qa-badge', { includeHiddenElements: true }).props.pointerEvents,
    ).toBe('none');
  });
});
