import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { ThemeProvider } from '../theme';
import { LegalScreen } from './LegalScreen';
import { parseLegalMarkdown } from './markdown';

const doc = parseLegalMarkdown(
  [
    '---',
    'title: Sample Policy',
    'updated: 1 January 2027',
    '---',
    'Intro with **bold words** and a [link](https://example.com/x).',
    '',
    '## First section',
    '',
    '- one',
    '- two with [mail](mailto:a@b.co)',
  ].join('\n'),
);

async function setup() {
  const onClose = jest.fn();
  await render(
    <ThemeProvider>
      <LegalScreen
        document={doc}
        updatedLabel="Last updated: 1 January 2027"
        closeLabel="Close"
        onClose={onClose}
      />
    </ThemeProvider>,
  );
  return onClose;
}

describe('LegalScreen', () => {
  it('shows the title, the date and a heading for each section', async () => {
    await setup();
    expect(screen.getByText('Sample Policy')).toBeTruthy();
    expect(screen.getByTestId('legal-updated').props.children).toBe('Last updated: 1 January 2027');
    expect(screen.getByText('First section')).toBeTruthy();
  });

  it('renders paragraphs with bold text and list items with bullets', async () => {
    await setup();
    expect(screen.getByText('bold words')).toBeTruthy();
    expect(screen.getAllByText('•', { includeHiddenElements: true })).toHaveLength(2);
    expect(screen.getByText('one')).toBeTruthy();
  });

  it('opens links in the browser or mail app', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    try {
      await setup();
      await fireEvent.press(screen.getByText('link'));
      await fireEvent.press(screen.getByText('mail'));
      expect(open.mock.calls).toEqual([['https://example.com/x'], ['mailto:a@b.co']]);
    } finally {
      open.mockRestore();
    }
  });

  it('marks links for screen readers', async () => {
    await setup();
    expect(screen.getByText('link').props.accessibilityRole).toBe('link');
  });

  it('closes', async () => {
    const onClose = await setup();
    await fireEvent.press(screen.getByTestId('legal-close'));
    expect(onClose).toHaveBeenCalled();
  });
});
