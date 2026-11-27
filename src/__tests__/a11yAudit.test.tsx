import { render, screen } from '@testing-library/react-native';
import { Pressable, Switch, Text, View } from 'react-native';

import { collectUnnamed } from './a11yAudit';

describe('collectUnnamed (the audit itself)', () => {
  it('flags a button with no label and no text', async () => {
    await render(<Pressable accessibilityRole="button" testID="icon-only" />);
    expect(collectUnnamed(screen).unnamed).toEqual(['button#icon-only']);
  });

  it('accepts a label, or text inside', async () => {
    await render(
      <View>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" />
        <Pressable accessibilityRole="button">
          <Text>Continue</Text>
        </Pressable>
        <Pressable accessibilityRole="link">
          <View>
            <Text>Privacy</Text>
          </View>
        </Pressable>
      </View>,
    );
    expect(collectUnnamed(screen).unnamed).toEqual([]);
  });

  it('flags an unnamed switch and link, but not hidden elements', async () => {
    await render(
      <View>
        <Switch accessibilityRole="switch" testID="sw" accessible />
        <Pressable accessibilityRole="link" testID="lnk" />
        <Pressable accessibilityRole="button" accessibilityElementsHidden testID="hidden" />
      </View>,
    );
    expect(collectUnnamed(screen).unnamed.sort()).toEqual(['link#lnk', 'switch#sw']);
  });

  it('counts headings', async () => {
    await render(
      <View>
        <Text accessibilityRole="header">One</Text>
        <Text accessibilityRole="header">Two</Text>
      </View>,
    );
    expect(collectUnnamed(screen).headings).toBe(2);
  });
});
