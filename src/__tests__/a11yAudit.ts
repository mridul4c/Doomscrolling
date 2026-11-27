import type { screen as Screen } from '@testing-library/react-native';
import type { ReactTestInstance } from 'react-test-renderer';

type Rendered = typeof Screen;

const INTERACTIVE_ROLES = [
  'button',
  'link',
  'switch',
  'checkbox',
  'radio',
  'tab',
  'adjustable',
] as const;

/** Text a screen reader would read for a node: its label, or the words inside it. */
function nameOf(node: ReactTestInstance): string {
  const label = node.props.accessibilityLabel ?? node.props['aria-label'];
  if (typeof label === 'string' && label.trim() !== '') return label.trim();
  const words: string[] = [];
  const walk = (item: ReactTestInstance | string) => {
    if (typeof item === 'string') {
      if (item.trim() !== '') words.push(item.trim());
      return;
    }
    const children = item.children as (ReactTestInstance | string)[];
    children.forEach(walk);
  };
  walk(node);
  return words.join(' ');
}

/**
 * The interactive elements with no accessible name, and how many headings the screen has.
 * Hidden elements (`accessibilityElementsHidden`) are skipped: screen readers skip them too.
 */
export function collectUnnamed(screen: Rendered): { unnamed: string[]; headings: number } {
  const unnamed: string[] = [];
  for (const role of INTERACTIVE_ROLES) {
    for (const node of screen.queryAllByRole(role)) {
      if (nameOf(node as unknown as ReactTestInstance) === '') {
        unnamed.push(`${role}${node.props.testID ? `#${node.props.testID}` : ''}`);
      }
    }
  }
  return { unnamed, headings: screen.queryAllByRole('header').length };
}
